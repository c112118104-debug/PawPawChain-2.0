export const statusLabels = {
  PENDING: "等待處理",
  DONATED: "已捐贈",
  PROCESSING: "整理中",
  SHIPPING: "運送中",
  DELIVERED: "已送達",
  ON_CHAIN: "已上鏈",
  REWARDED: "已獎勵",
  SENT: "已發送",
  READY_TO_CLAIM: "可領取",
  WAITING_SIGNATURE: "等待簽署",
  CLAIMED: "已領取",
  EXPIRED: "已過期",
  CANCELLED: "已取消"
};

export const donationSteps = [
  { status: "DONATED", label: "完成捐贈" },
  { status: "ON_CHAIN", label: "寫入 XRPL" },
  { status: "PROCESSING", label: "收容所整理" },
  { status: "SHIPPING", label: "配送中" },
  { status: "DELIVERED", label: "物資送達" },
  { status: "REWARDED", label: "獎勵發放" }
];

export const badgeTitles = {
  "第一次愛心徽章": "第一次愛心",
  "浪浪守護者徽章": "浪浪守護者",
  "補給英雄徽章": "補給英雄",
  "PawPawChain 公益大使徽章": "公益大使"
};

export function shortText(value, head = 12, tail = 8) {
  if (!value) return "-";
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}
