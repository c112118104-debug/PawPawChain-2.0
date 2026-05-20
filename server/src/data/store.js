import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { nanoid } from "nanoid";

const now = new Date();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const runtimeStatePath = path.resolve(__dirname, "../../data/runtime-state.json");

export const statusLabels = {
  PENDING: "待確認",
  DONATED: "已完成捐贈",
  PROCESSING: "處理中",
  SHIPPING: "配送中",
  DELIVERED: "已送達",
  ON_CHAIN: "已上鏈",
  REWARDED: "已發送憑證"
};

export const feedItems = [
  {
    id: "feed-dog-1",
    name: "狗飼料 1 公斤",
    category: "dog_food",
    weightKg: 1,
    unitPrice: 100,
    description: "適合小額支持，快速補充基本飼料。"
  },
  {
    id: "feed-dog-5",
    name: "狗飼料 5 公斤",
    category: "dog_food",
    weightKg: 5,
    unitPrice: 480,
    description: "一般捐贈份量，能支援一段時間的日常餵養。"
  },
  {
    id: "feed-dog-10",
    name: "狗飼料 10 公斤",
    category: "dog_food",
    weightKg: 10,
    unitPrice: 900,
    description: "大額補給，適合支援收容所集中配送。"
  },
  {
    id: "feed-cat-1",
    name: "貓飼料 1 公斤",
    category: "cat_food",
    weightKg: 1,
    unitPrice: 120,
    description: "小額貓糧補給，適合第一次參與捐贈。"
  },
  {
    id: "feed-cat-5",
    name: "貓飼料 5 公斤",
    category: "cat_food",
    weightKg: 5,
    unitPrice: 560,
    description: "穩定支援貓咪照護與中途安置需求。"
  },
  {
    id: "feed-cat-10",
    name: "貓飼料 10 公斤",
    category: "cat_food",
    weightKg: 10,
    unitPrice: 1050,
    description: "大份量貓糧，可協助多貓收容單位補足庫存。"
  },
  {
    id: "feed-can",
    name: "罐頭組合",
    category: "canned_food",
    weightKg: 3,
    unitPrice: 650,
    description: "犬貓皆可使用，適合搭配乾糧補充營養。"
  },
  {
    id: "feed-custom",
    name: "自訂金額",
    category: "custom",
    weightKg: 1,
    unitPrice: 100,
    description: "由平台依金額換算可採購的飼料重量。"
  }
];

export const shelters = [
  {
    id: "shelter-ks-001",
    code: "SHELTER001",
    name: "高雄浪浪之家",
    city: "高雄市",
    address: "高雄市前鎮區公益路 18 號",
    contactName: "林主任",
    phone: "07-123-4567",
    description: "長期照護犬貓與協助送養的在地收容單位。",
    isActive: true
  },
  {
    id: "shelter-tn-002",
    code: "SHELTER002",
    name: "台南暖窩中途",
    city: "台南市",
    address: "台南市東區希望街 22 號",
    contactName: "吳小姐",
    phone: "06-222-7788",
    description: "以中途安置、醫療照護與認養媒合為主。",
    isActive: true
  },
  {
    id: "shelter-pt-003",
    code: "SHELTER003",
    name: "屏東毛孩補給站",
    city: "屏東縣",
    address: "屏東縣屏東市和平路 9 號",
    contactName: "陳先生",
    phone: "08-888-0188",
    description: "協助偏鄉餵養與流浪犬貓結紮照護。",
    isActive: true
  }
];

const passwordHash = bcrypt.hashSync("password123", 10);

export const users = [
  {
    id: "user-demo",
    email: "user@pawpaw.test",
    passwordHash,
    name: "王小愛",
    phone: "0912-345-678",
    role: "USER",
    walletAddress: "rDemoUserPawPawChainXRPLTestnet",
    createdAt: new Date(now.getTime() - 86400000 * 14).toISOString()
  },
  {
    id: "shelter-admin-demo",
    email: "shelter@pawpaw.test",
    passwordHash,
    name: "高雄浪浪之家管理員",
    phone: "0922-345-678",
    role: "SHELTER_ADMIN",
    shelterId: "shelter-ks-001",
    walletAddress: null,
    createdAt: new Date(now.getTime() - 86400000 * 10).toISOString()
  },
  {
    id: "admin-demo",
    email: "admin@pawpaw.test",
    passwordHash,
    name: "系統管理員",
    phone: "0932-345-678",
    role: "ADMIN",
    walletAddress: null,
    createdAt: new Date(now.getTime() - 86400000 * 30).toISOString()
  }
];

export const donations = [
  {
    id: "donation-demo-1",
    donationNo: "DON202605070001",
    userId: "user-demo",
    feedItemId: "feed-cat-5",
    shelterId: "shelter-ks-001",
    quantity: 1,
    totalWeightKg: 5,
    amount: 560,
    status: "REWARDED",
    metadataCid: "QmPawPawDemoReceipt001",
    metadataUri: "ipfs://QmPawPawDemoReceipt001",
    xrplHash: "A7F29C0DEMOXRPLHASH001",
    recordHash: "rec_a1d7e9b21d",
    receiptPhotoUrl: "https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=900&q=80",
    shelterNote: "已收到貓飼料並完成入庫，會優先提供給幼貓照護區。",
    createdAt: new Date(now.getTime() - 86400000 * 3).toISOString(),
    updatedAt: new Date(now.getTime() - 86400000 * 2).toISOString()
  },
  {
    id: "donation-demo-2",
    donationNo: "DON202605080002",
    userId: "user-demo",
    feedItemId: "feed-dog-10",
    shelterId: "shelter-tn-002",
    quantity: 1,
    totalWeightKg: 10,
    amount: 900,
    status: "SHIPPING",
    metadataCid: "QmPawPawDemoReceipt002",
    metadataUri: "ipfs://QmPawPawDemoReceipt002",
    xrplHash: "B8E42C0DEMOXRPLHASH002",
    recordHash: "rec_b2c8a3f44e",
    receiptPhotoUrl: null,
    shelterNote: "",
    createdAt: new Date(now.getTime() - 86400000).toISOString(),
    updatedAt: new Date(now.getTime() - 3600000 * 12).toISOString()
  }
];

export const rewards = [
  {
    id: "reward-demo-token-1",
    userId: "user-demo",
    donationId: "donation-demo-1",
    type: "TOKEN",
    amount: 50,
    nftName: null,
    tokenTxHash: "TOKENHASH001",
    nftTxHash: null,
    metadataCid: null,
    status: "SENT",
    createdAt: new Date(now.getTime() - 86400000 * 2).toISOString()
  },
  {
    id: "reward-demo-nft-1",
    userId: "user-demo",
    donationId: "donation-demo-1",
    type: "NFT",
    amount: null,
    nftName: "浪浪守護者徽章",
    tokenTxHash: null,
    nftTxHash: "NFTHASH001",
    tokenId: "0008DEMO-GUARDIAN",
    nftTokenId: "0008DEMO-GUARDIAN",
    nftOfferId: null,
    nftOfferTxHash: null,
    nftAcceptPayloadUuid: null,
    nftAcceptTxHash: null,
    claimStatus: "READY_TO_CLAIM",
    metadataCid: "QmPawPawDemoNft001",
    imageCid: "QmPawPawDemoGuardianImage",
    imageUri: "ipfs://QmPawPawDemoGuardianImage",
    imageGatewayUrl: "/nft-badges/guardian.png",
    localPreviewUrl: "/nft-badges/guardian.png",
    status: "SENT",
    createdAt: new Date(now.getTime() - 86400000 * 2).toISOString()
  }
];

export const xamanPayloads = new Map();

export function saveRuntimeState() {
  const payload = {
    users,
    donations,
    rewards,
    shelters,
    feedItems,
    savedAt: new Date().toISOString()
  };

  fs.mkdirSync(path.dirname(runtimeStatePath), { recursive: true });
  fs.writeFileSync(runtimeStatePath, JSON.stringify(payload, null, 2), "utf8");
}

export function loadRuntimeState() {
  if (!fs.existsSync(runtimeStatePath)) return;

  try {
    const payload = JSON.parse(fs.readFileSync(runtimeStatePath, "utf8"));

    if (Array.isArray(payload.users)) users.splice(0, users.length, ...payload.users);
    if (Array.isArray(payload.donations)) donations.splice(0, donations.length, ...payload.donations);
    if (Array.isArray(payload.rewards)) rewards.splice(0, rewards.length, ...payload.rewards);
    if (Array.isArray(payload.shelters)) shelters.splice(0, shelters.length, ...payload.shelters);
    if (Array.isArray(payload.feedItems)) feedItems.splice(0, feedItems.length, ...payload.feedItems);
  } catch (error) {
    console.warn(`Failed to load runtime state: ${error.message}`);
  }
}

loadRuntimeState();

export function nextDonationNo() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const count = donations.filter((donation) => donation.donationNo.includes(date)).length + 1;
  return `DON${date}${String(count).padStart(4, "0")}`;
}

export function publicUser(user) {
  if (!user) return null;
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export function expandDonation(donation) {
  const user = users.find((item) => item.id === donation.userId);
  const feedItem = feedItems.find((item) => item.id === donation.feedItemId);
  const shelter = shelters.find((item) => item.id === donation.shelterId);
  const donationRewards = rewards.filter((item) => item.donationId === donation.id);

  return {
    ...donation,
    user: publicUser(user),
    feedItem,
    shelter,
    rewards: donationRewards,
    statusLabel: statusLabels[donation.status] ?? donation.status,
    ipfsGatewayUrl: donation.metadataCid ? `https://gateway.pinata.cloud/ipfs/${donation.metadataCid}` : null
  };
}

export function createRecordHash(payload) {
  const raw = JSON.stringify(payload);
  let hash = 0;
  for (let index = 0; index < raw.length; index += 1) {
    hash = (hash << 5) - hash + raw.charCodeAt(index);
    hash |= 0;
  }
  return `rec_${Math.abs(hash).toString(16)}${nanoid(4)}`;
}
