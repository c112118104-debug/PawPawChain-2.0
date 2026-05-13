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
