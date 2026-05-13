import { Router } from "express";
import { donations, expandDonation, rewards } from "../data/store.js";
import { requireAuth } from "../middleware/auth.js";
import { retryReward } from "../services/reward.service.js";

export const rewardsRouter = Router();

rewardsRouter.get("/me", requireAuth, (req, res) => {
  const userDonations = donations.filter((donation) => donation.userId === req.user.id);
  const userDonationIds = new Set(userDonations.map((donation) => donation.id));
  const userRewards = rewards
    .filter((reward) => reward.userId === req.user.id || userDonationIds.has(reward.donationId))
    .map((reward) => {
      const donation = userDonations.find((item) => item.id === reward.donationId);
      return {
        ...reward,
        donation: donation ? expandDonation(donation) : null
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return res.json({
    rewards: userRewards,
    nfts: userRewards.filter((reward) => reward.type === "NFT"),
    tokens: userRewards.filter((reward) => reward.type === "TOKEN")
  });
});

rewardsRouter.post("/:id/retry", requireAuth, async (req, res, next) => {
  try {
    const reward = rewards.find((item) => item.id === req.params.id);
    if (!reward) {
      return res.status(404).json({ message: "找不到回饋紀錄。" });
    }

    const isOwner = reward.userId === req.user.id;
    if (!isOwner && req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "權限不足。" });
    }

    const updatedReward = await retryReward(req.params.id);
    return res.json({ reward: updatedReward });
  } catch (error) {
    return next(error);
  }
});
