export const statusLabelKeys = {
  PENDING: "status.PENDING",
  DONATED: "status.DONATED",
  PROCESSING: "status.PROCESSING",
  SHIPPING: "status.SHIPPING",
  DELIVERED: "status.DELIVERED",
  ON_CHAIN: "status.ON_CHAIN",
  REWARDED: "status.REWARDED",
  SENT: "status.SENT",
  READY_TO_CLAIM: "status.READY_TO_CLAIM",
  WAITING_SIGNATURE: "status.WAITING_SIGNATURE",
  CLAIMED: "status.CLAIMED",
  EXPIRED: "status.EXPIRED",
  CANCELLED: "status.CANCELLED"
};

export const donationSteps = [
  { status: "DONATED", labelKey: "donationSteps.donated" },
  { status: "ON_CHAIN", labelKey: "donationSteps.onChain" },
  { status: "PROCESSING", labelKey: "donationSteps.processing" },
  { status: "SHIPPING", labelKey: "donationSteps.shipping" },
  { status: "DELIVERED", labelKey: "donationSteps.delivered" }
];

export function getDonationStepLabel(t, step, donation) {
  if (step.status === "ON_CHAIN" && donation?.paymentTxHash) {
    const chainLabel = [donation.paymentAsset, donation.paymentNetwork].filter(Boolean).join(" ");
    return chainLabel ? `驗證 ${chainLabel}` : "驗證鏈上付款";
  }

  return t(step.labelKey);
}

export const badgeTitleKeys = {
  "第一次愛心徽章": "badges.firstHeart",
  "初心愛心徽章": "badges.firstHeart",
  "浪浪守護者徽章": "badges.guardian",
  "補給英雄徽章": "badges.supplyHero",
  "飼料補給英雄徽章": "badges.supplyHero",
  "PawPawChain 公益大使徽章": "badges.ambassador"
};

export function getStatusLabel(t, status, fallback) {
  const key = statusLabelKeys[status];
  return key ? t(key) : fallback ?? status ?? t("common.unknown");
}

export function getBadgeTitle(t, name, fallback) {
  const key = badgeTitleKeys[name];
  return key ? t(key) : fallback ?? name ?? t("badges.default");
}

export function getFeedItemName(t, item) {
  if (!item) return "-";
  return t(`feedItems.${item.id}.name`, { defaultValue: item.name });
}

export function getFeedItemDescription(t, item) {
  if (!item) return "";
  return t(`feedItems.${item.id}.description`, { defaultValue: item.description });
}

export function shortText(value, head = 12, tail = 8) {
  if (!value) return "-";
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}
