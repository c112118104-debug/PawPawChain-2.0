import { donations, rewards, shelters, users } from "../data/store.js";

export const impactLevels = [
  { name: "PawPawChain 公益大使", minPawpaw: 1000, badge: "PawPawChain 公益大使徽章" },
  { name: "飼料補給英雄", minPawpaw: 500, badge: "飼料補給英雄徽章" },
  { name: "浪浪守護者", minPawpaw: 100, badge: "浪浪守護者徽章" },
  { name: "初心捐贈者", minPawpaw: 0, badge: "初心愛心徽章" }
];

function maskName(name, index) {
  if (!name) return `愛心捐贈者 #${String(index + 1).padStart(3, "0")}`;
  if (name.length <= 2) return `${name[0]}＊`;
  return `${name[0]}＊${name[name.length - 1]}`;
}

function isSameMonth(date, now = new Date()) {
  const value = new Date(date);
  return value.getFullYear() === now.getFullYear() && value.getMonth() === now.getMonth();
}

function resolveLevel(pawpaw) {
  const current = impactLevels.find((level) => pawpaw >= level.minPawpaw) ?? impactLevels.at(-1);
  const next = [...impactLevels].reverse().find((level) => level.minPawpaw > pawpaw);

  return {
    ...current,
    nextLevel: next?.name ?? null,
    nextTarget: next?.minPawpaw ?? null,
    remainingToNext: next ? Math.max(0, next.minPawpaw - pawpaw) : 0
  };
}

function tokenAmountForDonation(donation) {
  const tokenRewards = rewards.filter((reward) => reward.donationId === donation.id && reward.type === "TOKEN");
  if (tokenRewards.length > 0) {
    return tokenRewards.reduce((sum, reward) => sum + (reward.amount ?? 0), 0);
  }

  return Math.max(1, Math.round(donation.totalWeightKg * 10));
}

export function buildLeaderboard({ scope = "all", shelterId, currentUserId } = {}) {
  const filteredDonations = donations.filter((donation) => {
    const scopeMatch = scope === "month" ? isSameMonth(donation.createdAt) : true;
    const shelterMatch = shelterId ? donation.shelterId === shelterId : true;
    return scopeMatch && shelterMatch;
  });

  const rows = users
    .filter((user) => user.role === "USER")
    .map((user, index) => {
      const userDonations = filteredDonations.filter((donation) => donation.userId === user.id);
      const totalWeightKg = userDonations.reduce((sum, donation) => sum + donation.totalWeightKg, 0);
      const donationCount = userDonations.length;
      const pawpaw = userDonations.reduce((sum, donation) => sum + tokenAmountForDonation(donation), 0);
      const latestDonation = [...userDonations].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      const level = resolveLevel(pawpaw);
      const topNft = rewards
        .filter((reward) => reward.userId === user.id && reward.type === "NFT")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

      return {
        userId: user.id,
        displayName: user.id === currentUserId ? `${user.name}（你）` : maskName(user.name, index),
        isCurrentUser: user.id === currentUserId,
        level: level.name,
        badge: topNft?.nftName ?? level.badge,
        pawpaw,
        totalWeightKg,
        donationCount,
        latestDonationAt: latestDonation?.createdAt ?? null,
        nextLevel: level.nextLevel,
        remainingToNext: level.remainingToNext
      };
    })
    .filter((row) => row.donationCount > 0 || row.isCurrentUser)
    .sort((a, b) => {
      if (b.pawpaw !== a.pawpaw) return b.pawpaw - a.pawpaw;
      if (b.totalWeightKg !== a.totalWeightKg) return b.totalWeightKg - a.totalWeightKg;
      return b.donationCount - a.donationCount;
    })
    .map((row, index) => ({
      ...row,
      rank: index + 1
    }));

  const totalWeightKg = filteredDonations.reduce((sum, donation) => sum + donation.totalWeightKg, 0);
  const totalPawpaw = rows.reduce((sum, row) => sum + row.pawpaw, 0);
  const currentUserRow = rows.find((row) => row.isCurrentUser) ?? null;

  return {
    scope,
    shelterId,
    shelter: shelterId ? shelters.find((shelter) => shelter.id === shelterId) ?? null : null,
    stats: {
      totalParticipants: rows.length,
      totalWeightKg,
      totalPawpaw,
      donationCount: filteredDonations.length
    },
    podium: rows.slice(0, 3),
    rows,
    currentUser: currentUserRow,
    shelters
  };
}
