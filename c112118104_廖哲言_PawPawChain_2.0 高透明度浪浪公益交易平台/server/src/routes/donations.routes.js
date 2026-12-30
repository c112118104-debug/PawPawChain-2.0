import { Router } from "express";
import { nanoid } from "nanoid";
import {
  createRecordHash,
  donations,
  expandDonation,
  feedItems,
  nextDonationNo,
  saveRuntimeState,
  shelters,
  users
} from "../data/store.js";
import { requireAuth } from "../middleware/auth.js";
import { pinJsonToIpfs } from "../services/pinata.service.js";
import { issueRewards } from "../services/reward.service.js";
import { writeDonationRecord } from "../services/xrpl.service.js";

export const donationsRouter = Router();

donationsRouter.get("/", requireAuth, (req, res) => {
  const visible = req.user.role === "ADMIN" ? donations : donations.filter((item) => item.userId === req.user.id);
  return res.json({ donations: visible.map(expandDonation).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
});

donationsRouter.get("/public/latest", (_req, res) => {
  const latest = donations
    .map(expandDonation)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);
  return res.json({ donations: latest });
});

donationsRouter.get("/summary/me", requireAuth, (req, res) => {
  const userDonations = donations.filter((item) => item.userId === req.user.id);
  const totalWeightKg = userDonations.reduce((sum, item) => sum + item.totalWeightKg, 0);
  const totalAmount = userDonations.reduce((sum, item) => sum + item.amount, 0);
  const tokenBalance = userDonations.flatMap((donation) => expandDonation(donation).rewards)
    .filter((reward) => reward.type === "TOKEN")
    .reduce((sum, reward) => sum + (reward.amount ?? 0), 0);
  const nftCount = userDonations.flatMap((donation) => expandDonation(donation).rewards)
    .filter((reward) => reward.type === "NFT").length;

  return res.json({
    summary: {
      totalWeightKg,
      totalAmount,
      donationCount: userDonations.length,
      tokenBalance,
      nftCount,
      donorName: users.find((item) => item.id === req.user.id)?.name
    }
  });
});

donationsRouter.get("/:id", requireAuth, (req, res) => {
  const donation = donations.find((item) => item.id === req.params.id || item.donationNo === req.params.id);

  if (!donation) {
    return res.status(404).json({ message: "找不到捐贈紀錄。" });
  }

  const isOwner = donation.userId === req.user.id;
  if (!isOwner && req.user.role !== "ADMIN" && req.user.role !== "SHELTER_ADMIN") {
    return res.status(403).json({ message: "沒有權限查看這筆捐贈。" });
  }

  return res.json({ donation: expandDonation(donation) });
});

donationsRouter.post("/", requireAuth, async (req, res, next) => {
  try {
    const {
      feedItemId,
      quantity = 1,
      shelterId,
      customAmount,
      paymentMethod,
      paymentId,
      paymentTxHash,
      skipXrplRecord = false
    } = req.body;
    const feedItem = feedItems.find((item) => item.id === feedItemId && item.isActive !== false);

    if (!feedItem) {
      return res.status(400).json({ message: "請選擇有效的捐贈品項。" });
    }

    const selectedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
    const selectedCustomAmount = Math.max(100, Number(customAmount) || 100);
    const amount = feedItem.id === "feed-custom" ? selectedCustomAmount : feedItem.unitPrice * selectedQuantity;
    const totalWeightKg = feedItem.id === "feed-custom" ? Math.round((amount / 100) * 10) / 10 : feedItem.weightKg * selectedQuantity;
    const shelter = shelterId ? shelters.find((item) => item.id === shelterId) : shelters[donations.length % shelters.length];

    if (shelterId && !shelter) {
      return res.status(400).json({ message: "指定的收容所不存在。" });
    }

    const donation = {
      id: `donation-${nanoid()}`,
      donationNo: nextDonationNo(),
      userId: req.user.id,
      feedItemId: feedItem.id,
      shelterId: shelter?.id ?? null,
      quantity: selectedQuantity,
      totalWeightKg,
      amount,
      status: "DONATED",
      metadataCid: null,
      metadataUri: null,
      xrplHash: null,
      paymentMethod: paymentMethod ?? null,
      paymentId: paymentId ?? null,
      paymentTxHash: paymentTxHash ?? null,
      paymentAsset: req.body.paymentAsset ?? null,
      paymentNetwork: req.body.paymentNetwork ?? null,
      recordHash: null,
      receiptPhotoUrl: null,
      shelterNote: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const publicSummary = {
      donation_id: donation.donationNo,
      donation_type: feedItem.category,
      quantity: `${donation.totalWeightKg}kg`,
      shelter_id: shelter?.code ?? "AUTO_ASSIGN",
      created_at: donation.createdAt.slice(0, 10)
    };
    donation.recordHash = createRecordHash(publicSummary);

    const metadata = {
      ...publicSummary,
      metadata_version: "1.0",
      feed_item: feedItem.name,
      shelter_name: shelter?.name ?? "自動分配",
      record_hash: donation.recordHash
    };
    let pinned = null;
    try {
      pinned = await pinJsonToIpfs(metadata, `receipt-${donation.donationNo}`);
      donation.metadataCid = pinned.cid;
      donation.metadataUri = pinned.uri;
    } catch (error) {
      donation.metadataError = error.response?.data?.message ?? error.message ?? "IPFS metadata pin failed.";
      console.warn(`[donations] ${donation.donationNo} metadata pin failed: ${donation.metadataError}`);
    }

    if (skipXrplRecord) {
      donation.status = "DONATED";
      donation.chainSkipped = true;
      donation.chainSkippedReason = "Wallet payment verified; XRPL donation record skipped.";
    } else {
      try {
        const xrplResult = await writeDonationRecord({
          ...publicSummary,
          metadata_uri: pinned?.uri ?? null,
          record_hash: donation.recordHash
        });
        donation.xrplHash = xrplResult.hash;
        donation.status = "ON_CHAIN";
      } catch (error) {
        donation.chainError = error.response?.data?.message ?? error.message ?? "XRPL donation record failed.";
        donation.status = "PROCESSING";
        console.warn(`[donations] ${donation.donationNo} XRPL write failed: ${donation.chainError}`);
      }
    }

    donations.push(donation);

    const userDonations = donations.filter((item) => item.userId === req.user.id);
    const totalWeight = userDonations.reduce((sum, item) => sum + item.totalWeightKg, 0);
    try {
      await issueRewards({
        user: req.user,
        donation,
        feedItem,
        shelter,
        userTotalWeightKg: totalWeight
      });
    } catch (error) {
      donation.rewardError = error.response?.data?.message ?? error.message ?? "Reward issuance failed.";
      console.warn(`[donations] ${donation.donationNo} reward issuance failed: ${donation.rewardError}`);
    }

    if (donation.xrplHash) donation.status = "ON_CHAIN";
    donation.updatedAt = new Date().toISOString();
    saveRuntimeState();

    return res.status(201).json({ donation: expandDonation(donation) });
  } catch (error) {
    return next(error);
  }
});
