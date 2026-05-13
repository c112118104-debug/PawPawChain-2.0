import { Router } from "express";
import { donations, expandDonation, feedItems, rewards, saveRuntimeState, shelters, users } from "../data/store.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("ADMIN"));

adminRouter.get("/overview", (_req, res) => {
  const expanded = donations.map(expandDonation);
  const totalWeightKg = donations.reduce((sum, donation) => sum + donation.totalWeightKg, 0);
  const totalAmount = donations.reduce((sum, donation) => sum + donation.amount, 0);
  const donorCount = new Set(donations.map((donation) => donation.userId)).size;
  const byShelter = shelters.map((shelter) => ({
    name: shelter.name,
    weightKg: donations
      .filter((donation) => donation.shelterId === shelter.id)
      .reduce((sum, donation) => sum + donation.totalWeightKg, 0)
  }));
  const byStatus = Object.entries(
    donations.reduce((acc, donation) => {
      acc[donation.status] = (acc[donation.status] ?? 0) + 1;
      return acc;
    }, {})
  ).map(([status, count]) => ({ status, count }));

  return res.json({
    stats: {
      totalWeightKg,
      totalAmount,
      donorCount,
      shelterCount: shelters.length,
      donationCount: donations.length,
      tokenSent: rewards.filter((reward) => reward.type === "TOKEN").reduce((sum, reward) => sum + (reward.amount ?? 0), 0),
      nftSent: rewards.filter((reward) => reward.type === "NFT").length
    },
    charts: {
      byShelter,
      byStatus
    },
    users: users.map(({ passwordHash: _passwordHash, ...user }) => user),
    shelters,
    feedItems,
    donations: expanded.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    rewards
  });
});

adminRouter.patch("/feed-items/:id", (req, res) => {
  const item = feedItems.find((feedItem) => feedItem.id === req.params.id);
  if (!item) return res.status(404).json({ message: "找不到飼料品項。" });

  Object.assign(item, req.body);
  saveRuntimeState();
  return res.json({ feedItem: item });
});

adminRouter.patch("/shelters/:id", (req, res) => {
  const shelter = shelters.find((item) => item.id === req.params.id);
  if (!shelter) return res.status(404).json({ message: "找不到收容所。" });

  Object.assign(shelter, req.body);
  saveRuntimeState();
  return res.json({ shelter });
});
