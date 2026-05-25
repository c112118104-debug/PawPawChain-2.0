import { donations, feedItems, rewards, saveRuntimeState, shelters, users } from "../data/store.js";
import { fileURLToPath } from "url";
import { getNftBadgeConfig } from "../config/nftBadges.js";
import { pinJsonToIpfs, pinLocalFileToIpfs } from "./pinata.service.js";
import { createNftSellOffer, mintDonationNft, resolveMintedNftTokenId, sendPawpawToken } from "./xrpl.service.js";
import { createNftAcceptOfferPayload, resolveXamanPayload } from "./xaman.service.js";

const NFT_METADATA_RETRY_MESSAGE = "IPFS 暫時無法使用，NFT metadata 將保留待重試。";
const nftMilestones = [
  { minWeightKg: 0, badgeName: "初心愛心徽章", firstDonationOnly: true },
  { minWeightKg: 10, badgeName: "浪浪守護者徽章" },
  { minWeightKg: 50, badgeName: "飼料補給英雄徽章" },
  { minWeightKg: 100, badgeName: "PawPawChain 公益大使徽章" }
];

export function calculateTokenAmount(totalWeightKg, _amount) {
  return Math.max(1, Math.round(totalWeightKg * 10));
}

export function resolveBadgeName(totalDonationWeightKg) {
  if (totalDonationWeightKg >= 100) return "PawPawChain 公益大使徽章";
  if (totalDonationWeightKg >= 50) return "飼料補給英雄徽章";
  if (totalDonationWeightKg >= 10) return "浪浪守護者徽章";
  return "初心愛心徽章";
}

function resolveNewBadgeMilestones({ user, donation, userTotalWeightKg }) {
  const previousTotalWeightKg = Math.max(0, userTotalWeightKg - donation.totalWeightKg);
  const existingBadgeNames = new Set(
    rewards
      .filter((reward) => reward.userId === user.id && reward.type === "NFT" && reward.nftName)
      .map((reward) => reward.nftName)
  );

  return nftMilestones.filter((milestone) => {
    if (existingBadgeNames.has(milestone.badgeName)) return false;
    if (milestone.firstDonationOnly) return previousTotalWeightKg === 0;
    return previousTotalWeightKg < milestone.minWeightKg && userTotalWeightKg >= milestone.minWeightKg;
  });
}

function resolveErrorMessage(error, fallback) {
  return error.response?.data?.message ?? error.message ?? fallback;
}

async function pinDonationNftMetadata({ donation, feedItem, shelter, badgeName }) {
  const badgeConfig = getNftBadgeConfig(badgeName);
  const badgeImagePath = fileURLToPath(new URL(`../../assets/nft-badges/${badgeConfig.imageFile}`, import.meta.url));
  let pinnedBadgeImage = null;

  try {
    pinnedBadgeImage = await pinLocalFileToIpfs(badgeImagePath, badgeConfig.imageFile);
  } catch (error) {
    console.warn(`[rewards] ${donation.donationNo} NFT image pin failed: ${resolveErrorMessage(error, "NFT image pin failed.")}`);
  }

  const nftMetadata = {
    name: `PawPawChain Donation Badge - ${badgeName} #${donation.donationNo}`,
    description: "PawPawChain 捐贈徽章，記錄捐贈者對浪浪飼料補給的支持。",
    image: pinnedBadgeImage?.uri ?? badgeConfig.localPreviewUrl,
    attributes: [
      { trait_type: "Badge Level", value: badgeName },
      { trait_type: "Donation ID", value: donation.donationNo },
      { trait_type: "Donation Type", value: feedItem?.category ?? "unknown" },
      { trait_type: "Quantity", value: `${donation.totalWeightKg}kg` },
      { trait_type: "Shelter", value: shelter?.name ?? "自動分配" },
      { trait_type: "Donation Date", value: donation.createdAt.slice(0, 10) }
    ]
  };

  const pinnedNft = await pinJsonToIpfs(nftMetadata, `nft-${donation.donationNo}`);
  return { badgeConfig, pinnedBadgeImage, pinnedNft };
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
    tokenError = resolveErrorMessage(error, "Token 發放失敗。");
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

  const nftRewards = [];
  const newBadgeMilestones = resolveNewBadgeMilestones({ user, donation, userTotalWeightKg });

  for (const milestone of newBadgeMilestones) {
    const badgeName = milestone.badgeName;
    let badgeConfig = getNftBadgeConfig(badgeName);
    let pinnedBadgeImage = null;
    let nftError = null;
    let pinnedNft = null;
    let nftResult = null;

    try {
      const pinned = await pinDonationNftMetadata({ donation, feedItem, shelter, badgeName });
      badgeConfig = pinned.badgeConfig;
      pinnedBadgeImage = pinned.pinnedBadgeImage;
      pinnedNft = pinned.pinnedNft;
    } catch (error) {
      nftError = resolveErrorMessage(error, NFT_METADATA_RETRY_MESSAGE);
    }

    if (pinnedNft?.uri) {
      try {
        nftResult = await mintDonationNft({
          destination: user.walletAddress,
          metadataUri: pinnedNft.uri
        });
      } catch (error) {
        nftError = resolveErrorMessage(error, "NFT 鑄造失敗。");
      }
    }

    nftRewards.push({
      id: `reward-nft-${Date.now()}-${nftRewards.length}`,
      userId: user.id,
      donationId: donation.id,
      type: "NFT",
      amount: null,
      nftName: badgeName,
      tokenTxHash: null,
      nftTxHash: nftResult?.hash ?? null,
      tokenId: nftResult?.tokenId ?? null,
      nftTokenId: nftResult?.tokenId ?? null,
      nftOfferId: null,
      nftOfferTxHash: null,
      nftAcceptPayloadUuid: null,
      nftAcceptTxHash: null,
      claimStatus: nftResult ? "READY_TO_CLAIM" : "PENDING",
      metadataCid: pinnedNft?.cid ?? null,
      metadataUri: pinnedNft?.uri ?? null,
      metadataGatewayUrl: pinnedNft?.gatewayUrl ?? null,
      imageCid: pinnedBadgeImage?.cid ?? null,
      imageUri: pinnedBadgeImage?.uri ?? null,
      imageGatewayUrl: pinnedBadgeImage?.gatewayUrl ?? badgeConfig.localPreviewUrl,
      localPreviewUrl: badgeConfig.localPreviewUrl,
      status: nftResult ? "SENT" : "PENDING",
      errorMessage: nftError,
      createdAt: new Date().toISOString()
    });
  }

  rewards.push(tokenReward, ...nftRewards);
  saveRuntimeState();
  return { tokenReward, nftRewards, nftReward: nftRewards[0] ?? null };
}

export async function retryReward(rewardId) {
  const reward = rewards.find((item) => item.id === rewardId);
  if (!reward) {
    const error = new Error("找不到獎勵紀錄。");
    error.status = 404;
    throw error;
  }

  const user = users.find((item) => item.id === reward.userId);
  const donation = donations.find((item) => item.id === reward.donationId);

  if (!donation || !user) {
    const error = new Error("找不到獎勵對應的捐贈或使用者。");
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
      let metadataUri = reward.metadataCid ? `ipfs://${reward.metadataCid}` : reward.metadataUri;
      if (!metadataUri) {
        const feedItem = feedItems.find((item) => item.id === donation.feedItemId);
        const shelter = shelters.find((item) => item.id === donation.shelterId);
        const badgeName = reward.nftName ?? resolveBadgeName(donation.totalWeightKg);
        const pinned = await pinDonationNftMetadata({ donation, feedItem, shelter, badgeName });

        reward.nftName = badgeName;
        reward.metadataCid = pinned.pinnedNft.cid;
        reward.metadataUri = pinned.pinnedNft.uri;
        reward.metadataGatewayUrl = pinned.pinnedNft.gatewayUrl;
        reward.imageCid = pinned.pinnedBadgeImage?.cid ?? null;
        reward.imageUri = pinned.pinnedBadgeImage?.uri ?? null;
        reward.imageGatewayUrl = pinned.pinnedBadgeImage?.gatewayUrl ?? pinned.badgeConfig.localPreviewUrl;
        reward.localPreviewUrl = pinned.badgeConfig.localPreviewUrl;
        metadataUri = pinned.pinnedNft.uri;
      }

      const nftResult = await mintDonationNft({
        destination: user.walletAddress,
        metadataUri
      });
      reward.nftTxHash = nftResult.hash;
      reward.tokenId = nftResult.tokenId;
      reward.nftTokenId = nftResult.tokenId;
      reward.claimStatus = "READY_TO_CLAIM";
    }

    reward.status = "SENT";
    reward.errorMessage = null;
    reward.retriedAt = new Date().toISOString();
    saveRuntimeState();
    return reward;
  } catch (error) {
    reward.status = "PENDING";
    reward.errorMessage = resolveErrorMessage(error, "重試獎勵發放失敗。");
    reward.retriedAt = new Date().toISOString();
    saveRuntimeState();
    throw error;
  }
}

export async function createNftClaimRequest({ rewardId, user }) {
  const reward = rewards.find((item) => item.id === rewardId);
  if (!reward || reward.type !== "NFT") {
    const error = new Error("找不到 NFT 獎勵紀錄。");
    error.status = 404;
    throw error;
  }

  if (reward.userId !== user.id && user.role !== "ADMIN") {
    const error = new Error("沒有權限領取這枚 NFT。");
    error.status = 403;
    throw error;
  }

  if (!user.walletAddress) {
    const error = new Error("請先使用 Xaman 登入或綁定 XRPL 錢包地址。");
    error.status = 400;
    throw error;
  }

  if (reward.claimStatus === "CLAIMED") {
    return { reward, payload: null, alreadyClaimed: true };
  }

  let tokenId = reward.nftTokenId ?? reward.tokenId;
  if (!tokenId && reward.nftTxHash) {
    tokenId = await resolveMintedNftTokenId(reward.nftTxHash);
    reward.nftTokenId = tokenId;
    reward.tokenId = tokenId;
  }

  if (!tokenId) {
    const error = new Error("這枚 NFT 尚未取得 Token ID，請先確認鑄造交易。");
    error.status = 400;
    throw error;
  }

  const offer = await createNftSellOffer({
    tokenId,
    destination: user.walletAddress
  });

  if (!offer.offerId) {
    const error = new Error("NFT Offer 建立成功但未取得 Offer ID，請稍後再試。");
    error.status = 500;
    throw error;
  }

  const payload = await createNftAcceptOfferPayload({
    offerId: offer.offerId,
    account: user.walletAddress
  });

  reward.nftTokenId = tokenId;
  reward.tokenId = tokenId;
  reward.nftOfferId = offer.offerId;
  reward.nftOfferTxHash = offer.hash;
  reward.nftAcceptPayloadUuid = payload.uuid;
  reward.claimStatus = "WAITING_SIGNATURE";
  reward.claimRequestedAt = new Date().toISOString();
  reward.errorMessage = null;
  saveRuntimeState();

  return { reward, payload };
}

export async function verifyNftClaimRequest({ rewardId, user, uuid }) {
  const reward = rewards.find((item) => item.id === rewardId);
  if (!reward || reward.type !== "NFT") {
    const error = new Error("找不到 NFT 獎勵紀錄。");
    error.status = 404;
    throw error;
  }

  if (reward.userId !== user.id && user.role !== "ADMIN") {
    const error = new Error("沒有權限驗證這枚 NFT。");
    error.status = 403;
    throw error;
  }

  const payloadUuid = uuid ?? reward.nftAcceptPayloadUuid;
  if (!payloadUuid) {
    const error = new Error("尚未建立 Xaman NFT 領取請求。");
    error.status = 400;
    throw error;
  }

  const payload = await resolveXamanPayload(payloadUuid);
  if (!payload) {
    const error = new Error("找不到 Xaman payload。");
    error.status = 404;
    throw error;
  }

  if (payload.cancelled) {
    reward.claimStatus = "CANCELLED";
    reward.errorMessage = "使用者取消 NFT 領取簽署。";
    saveRuntimeState();
    return { reward, signed: false, message: reward.errorMessage };
  }

  if (payload.expired) {
    reward.claimStatus = "EXPIRED";
    reward.errorMessage = "Xaman NFT 領取簽署已過期。";
    saveRuntimeState();
    return { reward, signed: false, message: reward.errorMessage };
  }

  if (!payload.signed) {
    return { reward, signed: false, message: "尚未完成 Xaman 簽署。" };
  }

  reward.nftAcceptTxHash = payload.txid;
  reward.claimStatus = "CLAIMED";
  reward.claimedAt = new Date().toISOString();
  reward.errorMessage = null;
  saveRuntimeState();

  return {
    reward,
    signed: true,
    txid: payload.txid,
    dispatchedResult: payload.dispatchedResult,
    message: "NFT 已領取到 Xaman 錢包。"
  };
}
