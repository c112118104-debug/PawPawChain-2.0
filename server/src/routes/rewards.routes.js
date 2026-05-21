import { Router } from "express";
import { donations, expandDonation, rewards } from "../data/store.js";
import { requireAuth } from "../middleware/auth.js";
import { createNftClaimRequest, retryReward, verifyNftClaimRequest } from "../services/reward.service.js";

export const rewardsRouter = Router();

function expandRewardForUser(reward, userDonations) {
  const donation = userDonations.find((item) => item.id === reward.donationId);
  return {
    ...reward,
    donation: donation ? expandDonation(donation) : null
  };
}

rewardsRouter.get("/me", requireAuth, (req, res) => {
  const userDonations = donations.filter((donation) => donation.userId === req.user.id);
  const userDonationIds = new Set(userDonations.map((donation) => donation.id));
  const userRewards = rewards
    .filter((reward) => reward.userId === req.user.id || userDonationIds.has(reward.donationId))
    .map((reward) => expandRewardForUser(reward, userDonations))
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
      return res.status(404).json({ message: "找不到獎勵紀錄。" });
    }

    const isOwner = reward.userId === req.user.id;
    if (!isOwner && req.user.role !== "ADMIN") {
      return res.status(403).json({ message: "沒有權限重試這筆獎勵。" });
    }

    const updatedReward = await retryReward(req.params.id);
    return res.json({ reward: updatedReward });
  } catch (error) {
    return next(error);
  }
});

rewardsRouter.post("/:id/nft-claim/request", requireAuth, async (req, res, next) => {
  try {
    const result = await createNftClaimRequest({
      rewardId: req.params.id,
      user: req.user
    });

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

rewardsRouter.post("/:id/nft-claim/verify", requireAuth, async (req, res, next) => {
  try {
    const result = await verifyNftClaimRequest({
      rewardId: req.params.id,
      user: req.user,
      uuid: req.body.uuid
    });

    if (result.signed === false) {
      return res.status(202).json(result);
    }

    return res.json(result);
  } catch (error) {
    return next(error);
  }
});
