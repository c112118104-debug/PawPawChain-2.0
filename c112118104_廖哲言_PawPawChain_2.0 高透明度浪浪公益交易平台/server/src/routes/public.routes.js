import { Router } from "express";
import { donations, expandDonation, shelters, users } from "../data/store.js";

export const publicRouter = Router();

publicRouter.get("/stats", (_req, res) => {
  const totalWeightKg = donations.reduce((sum, donation) => sum + donation.totalWeightKg, 0);
  const donorCount = new Set(donations.map((donation) => donation.userId)).size;

  return res.json({
    stats: {
      totalWeightKg,
      donorCount,
      shelterCount: shelters.length,
      memberCount: users.length,
      donationCount: donations.length
    },
    latestDonations: donations
      .map(expandDonation)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
  });
});

publicRouter.get("/transparency", (_req, res) => {
  const expanded = donations
    .map(expandDonation)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const totalWeightKg = donations.reduce((sum, donation) => sum + donation.totalWeightKg, 0);
  const deliveredCount = donations.filter((donation) => ["DELIVERED", "REWARDED"].includes(donation.status)).length;
  const onChainCount = donations.filter((donation) => donation.xrplHash || donation.paymentTxHash).length;
  const photoCount = donations.filter((donation) => donation.receiptPhotoUrl).length;

  return res.json({
    stats: {
      totalWeightKg,
      donationCount: donations.length,
      donorCount: new Set(donations.map((donation) => donation.userId)).size,
      shelterCount: shelters.length,
      deliveredCount,
      onChainCount,
      photoCount
    },
    donations: expanded
  });
});

publicRouter.get("/donations/:id", (req, res) => {
  const donation = donations.find((item) => item.id === req.params.id || item.donationNo === req.params.id);
  if (!donation) {
    return res.status(404).json({ message: "找不到捐贈紀錄" });
  }

  return res.json({ donation: expandDonation(donation) });
});
