export const statusLabels = {
  PENDING: "待確認",
  DONATED: "捐贈成立",
  PROCESSING: "整理中",
  SHIPPING: "配送中",
  DELIVERED: "已送達",
  ON_CHAIN: "已上鏈",
  REWARDED: "已發放獎勵",
  SENT: "已送出",
  READY_TO_CLAIM: "可領取",
  WAITING_SIGNATURE: "等待簽署",
  CLAIMED: "已領取",
  EXPIRED: "已過期",
  CANCELLED: "已取消"
};

export const donationSteps = [
  { status: "DONATED", label: "捐贈成立" },
  { status: "ON_CHAIN", label: "寫入 XRPL" },
  { status: "PROCESSING", label: "物資整理" },
  { status: "SHIPPING", label: "配送中" },
  { status: "DELIVERED", label: "收容所簽收" },
  { status: "REWARDED", label: "獎勵完成" }
];

export const badgeTitles = {
  "初心愛心徽章": "初心愛心",
  "浪浪守護者徽章": "浪浪守護者",
  "飼料補給英雄徽章": "補給英雄",
  "PawPawChain 公益大使徽章": "公益大使"
};

export function shortText(value, head = 12, tail = 8) {
  if (!value) return "-";
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}
