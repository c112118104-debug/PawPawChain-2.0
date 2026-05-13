import { donations, rewards, saveRuntimeState, users } from "../data/store.js";
import { fileURLToPath } from "url";
import { getNftBadgeConfig } from "../config/nftBadges.js";
import { pinJsonToIpfs, pinLocalFileToIpfs } from "./pinata.service.js";
import { mintDonationNft, sendPawpawToken } from "./xrpl.service.js";

export function calculateTokenAmount(totalWeightKg, amount) {
  return Math.max(1, Math.round(totalWeightKg * 10));
}

export function resolveBadgeName(totalDonationWeightKg) {
  if (totalDonationWeightKg >= 50) return "PawPawChain 公益大使徽章";
  if (totalDonationWeightKg >= 10) return "飼料補給英雄徽章";
  if (totalDonationWeightKg >= 5) return "浪浪守護者徽章";
  return "初心愛心徽章";
}

export async function issueRewards({ user, donation, feedItem, shelter, userTotalWeightKg }) {
  const tokenAmount = calculateTokenAmount(donation.totalWeightKg, donation.amount);
  let tokenResult = null;
  let tokenError = null;

  try {
    tokenResult = await sendPawpawToken({
      destination: user.walletAddress,
      amount: tokenAmount
    });
  } catch (error) {
    tokenError = error.response?.data?.message ?? error.message ?? "Token 發送失敗";
  }

  const badgeName = resolveBadgeName(userTotalWeightKg);
  const badgeConfig = getNftBadgeConfig(badgeName);
  const badgeImagePath = fileURLToPath(new URL(`../../assets/nft-badges/${badgeConfig.imageFile}`, import.meta.url));
  const pinnedBadgeImage = await pinLocalFileToIpfs(badgeImagePath, badgeConfig.imageFile);
  const nftMetadata = {
    name: `PawPawChain Donation Badge - ${badgeName} #${donation.donationNo}`,
    description: "感謝您捐贈飼料給流浪動物，這張 NFT 是您的公益參與證明。",
    image: pinnedBadgeImage.uri,
    attributes: [
      { trait_type: "Badge Level", value: badgeName },
      { trait_type: "Donation ID", value: donation.donationNo },
      { trait_type: "Donation Type", value: feedItem.category },
      { trait_type: "Quantity", value: `${donation.totalWeightKg}kg` },
      { trait_type: "Shelter", value: shelter?.name ?? "平台分配" },
      { trait_type: "Donation Date", value: donation.createdAt.slice(0, 10) }
    ]
  };
  const pinnedNft = await pinJsonToIpfs(nftMetadata, `nft-${donation.donationNo}`);
  let nftResult = null;
  let nftError = null;

  try {
    nftResult = await mintDonationNft({
      destination: user.walletAddress,
      metadataUri: pinnedNft.uri
    });
  } catch (error) {
    nftError = error.response?.data?.message ?? error.message ?? "NFT 鑄造失敗";
  }

  const tokenReward = {
    id: `reward-token-${Date.now()}`,
    userId: user.id,
    donationId: donation.id,
    type: "TOKEN",
    amount: tokenAmount,
    nftName: null,
    tokenTxHash: tokenResult?.hash ?? null,
    nftTxHash: null,
    metadataCid: null,
    status: tokenResult ? "SENT" : "PENDING",
    errorMessage: tokenError,
    createdAt: new Date().toISOString()
  };

  const nftReward = {
    id: `reward-nft-${Date.now()}`,
    userId: user.id,
    donationId: donation.id,
    type: "NFT",
    amount: null,
    nftName: badgeName,
    tokenTxHash: null,
    nftTxHash: nftResult?.hash ?? null,
    metadataCid: pinnedNft.cid,
    imageCid: pinnedBadgeImage.cid,
    imageUri: pinnedBadgeImage.uri,
    imageGatewayUrl: pinnedBadgeImage.gatewayUrl,
    localPreviewUrl: badgeConfig.localPreviewUrl,
    status: nftResult ? "SENT" : "PENDING",
    errorMessage: nftError,
    createdAt: new Date().toISOString()
  };

  rewards.push(tokenReward, nftReward);
  saveRuntimeState();
  return { tokenReward, nftReward };
}

export async function retryReward(rewardId) {
  const reward = rewards.find((item) => item.id === rewardId);
  if (!reward) {
    const error = new Error("找不到回饋紀錄。");
    error.status = 404;
    throw error;
  }

  const donation = donations.find((item) => item.id === reward.donationId);
  const user = users.find((item) => item.id === reward.userId);

  if (!donation || !user) {
    const error = new Error("找不到回饋對應的捐贈或使用者。");
    error.status = 404;
    throw error;
  }

  try {
    if (reward.type === "TOKEN") {
      const tokenResult = await sendPawpawToken({
        destination: user.walletAddress,
        amount: reward.amount
      });
      reward.tokenTxHash = tokenResult.hash;
    }

    if (reward.type === "NFT") {
      const metadataUri = reward.metadataCid ? `ipfs://${reward.metadataCid}` : reward.metadataUri;
      if (!metadataUri) {
        throw new Error("NFT 回饋缺少 Metadata URI。");
      }

      const nftResult = await mintDonationNft({
        destination: user.walletAddress,
        metadataUri
      });
      reward.nftTxHash = nftResult.hash;
      reward.tokenId = nftResult.tokenId;
    }

    reward.status = "SENT";
    reward.errorMessage = null;
    reward.retriedAt = new Date().toISOString();
    saveRuntimeState();
    return reward;
  } catch (error) {
    reward.status = "PENDING";
    reward.errorMessage = error.response?.data?.message ?? error.message ?? "重試回饋失敗";
    reward.retriedAt = new Date().toISOString();
    saveRuntimeState();
    throw error;
  }
}
