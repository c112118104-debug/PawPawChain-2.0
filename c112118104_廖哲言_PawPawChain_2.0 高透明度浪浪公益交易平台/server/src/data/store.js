import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { nanoid } from "nanoid";
import { PrismaClient } from "@prisma/client";

const now = new Date();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const runtimeStatePath = path.resolve(__dirname, "../../data/runtime-state.json");
const prisma = new PrismaClient();
let databaseEnabled = Boolean(process.env.DATABASE_URL);
let saveQueue = Promise.resolve();

export const statusLabels = {
  PENDING: "待確認",
  DONATED: "捐贈成立",
  PROCESSING: "整理中",
  SHIPPING: "配送中",
  DELIVERED: "已送達",
  ON_CHAIN: "已上鏈",
  REWARDED: "已發放獎勵"
};

export const feedItems = [
  {
    id: "feed-dog-1",
    name: "犬用飼料 1 kg",
    category: "dog_food",
    weightKg: 1,
    unitPrice: 100,
    description: "適合單次小額捐贈，補上收容所每日基礎用量。"
  },
  {
    id: "feed-dog-5",
    name: "犬用飼料 5 kg",
    category: "dog_food",
    weightKg: 5,
    unitPrice: 480,
    description: "一週份量的實用補給，適合穩定支持中小型犬區。"
  },
  {
    id: "feed-dog-10",
    name: "犬用飼料 10 kg",
    category: "dog_food",
    weightKg: 10,
    unitPrice: 900,
    description: "大包裝補給方案，能協助收容所快速補足庫存。"
  },
  {
    id: "feed-cat-1",
    name: "貓用飼料 1 kg",
    category: "cat_food",
    weightKg: 1,
    unitPrice: 120,
    description: "適合初次捐贈，讓貓舍獲得即時補給。"
  },
  {
    id: "feed-cat-5",
    name: "貓用飼料 5 kg",
    category: "cat_food",
    weightKg: 5,
    unitPrice: 560,
    description: "兼顧份量與彈性，支援多貓環境的日常需求。"
  },
  {
    id: "feed-cat-10",
    name: "貓用飼料 10 kg",
    category: "cat_food",
    weightKg: 10,
    unitPrice: 1050,
    description: "大型補給方案，適合長期支持合作收容所。"
  },
  {
    id: "feed-can",
    name: "濕食罐頭組",
    category: "canned_food",
    weightKg: 6.5,
    unitPrice: 650,
    description: "補充高適口性濕食，照顧幼齡、年長或恢復期動物。"
  },
  {
    id: "feed-custom",
    name: "自訂金額",
    category: "custom",
    weightKg: 1,
    unitPrice: 100,
    description: "由平台依金額轉換為等值物資，彈性支援當前缺口。"
  }
];

export const shelters = [
  {
    id: "shelter-ks-001",
    code: "SHELTER001",
    name: "高雄暖爪中途之家",
    city: "高雄市",
    address: "高雄市前鎮區公益路 18 號",
    contactName: "林小姐",
    phone: "07-123-4567",
    description: "照顧犬貓中途、醫療復原與送養媒合，長期需要乾糧與濕食補給。",
    isActive: true
  },
  {
    id: "shelter-tn-002",
    code: "SHELTER002",
    name: "台南浪浪補給站",
    city: "台南市",
    address: "台南市東區友善二街 22 號",
    contactName: "陳先生",
    phone: "06-222-7788",
    description: "以街貓犬餵養與結紮回置支援為主，物資消耗穩定。",
    isActive: true
  },
  {
    id: "shelter-pt-003",
    code: "SHELTER003",
    name: "屏東小太陽動物之家",
    city: "屏東縣",
    address: "屏東縣屏東市希望路 9 號",
    contactName: "王小姐",
    phone: "08-888-0188",
    description: "照護偏鄉救援犬貓，協助醫療、安置與送養追蹤。",
    isActive: true
  }
];

const passwordHash = bcrypt.hashSync("password123", 10);

export const users = [
  {
    id: "user-demo",
    email: "user@pawpaw.test",
    passwordHash,
    name: "愛心捐贈者",
    phone: "0912-345-678",
    role: "USER",
    walletAddress: "rDemoUserPawPawChainXRPLTestnet",
    createdAt: new Date(now.getTime() - 86400000 * 14).toISOString()
  },
  {
    id: "shelter-admin-demo",
    email: "shelter@pawpaw.test",
    passwordHash,
    name: "高雄暖爪後台管理員",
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
    name: "平台管理員",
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
    shelterNote: "已收到飼料並完成入庫，會優先提供給幼貓照護區。",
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

function writeRuntimeStateFile() {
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

function loadRuntimeStateFile() {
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

function parseDate(value, fallback = new Date()) {
  if (!value) return fallback;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : date;
}

function serializeDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function serializeEntity(entity) {
  return {
    ...entity,
    createdAt: serializeDate(entity.createdAt),
    updatedAt: serializeDate(entity.updatedAt),
    retriedAt: serializeDate(entity.retriedAt),
    claimRequestedAt: serializeDate(entity.claimRequestedAt),
    claimedAt: serializeDate(entity.claimedAt)
  };
}

async function readRuntimeStateFromDatabase() {
  const [dbUsers, dbShelters, dbFeedItems, dbDonations, dbRewards] = await Promise.all([
    prisma.user.findMany(),
    prisma.shelter.findMany(),
    prisma.feedItem.findMany(),
    prisma.donation.findMany(),
    prisma.reward.findMany()
  ]);

  users.splice(0, users.length, ...dbUsers.map(serializeEntity));
  shelters.splice(0, shelters.length, ...dbShelters.map(serializeEntity));
  feedItems.splice(0, feedItems.length, ...dbFeedItems.map(serializeEntity));
  donations.splice(0, donations.length, ...dbDonations.map(serializeEntity));
  rewards.splice(0, rewards.length, ...dbRewards.map(serializeEntity));
}

function userData(user) {
  return {
    id: user.id,
    email: user.email,
    passwordHash: user.passwordHash ?? null,
    name: user.name,
    phone: user.phone ?? null,
    role: user.role ?? "USER",
    shelterId: user.shelterId ?? null,
    walletAddress: user.walletAddress ?? null,
    createdAt: parseDate(user.createdAt)
  };
}

function shelterData(shelter) {
  return {
    id: shelter.id,
    code: shelter.code,
    name: shelter.name,
    city: shelter.city,
    address: shelter.address,
    contactName: shelter.contactName,
    phone: shelter.phone,
    description: shelter.description,
    managerId: shelter.managerId ?? null,
    isActive: shelter.isActive ?? true,
    createdAt: parseDate(shelter.createdAt)
  };
}

function feedItemData(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    weightKg: Number(item.weightKg ?? 0),
    unitPrice: Number(item.unitPrice ?? 0),
    description: item.description,
    isActive: item.isActive ?? true
  };
}

function donationData(donation) {
  return {
    id: donation.id,
    donationNo: donation.donationNo,
    userId: donation.userId,
    feedItemId: donation.feedItemId,
    shelterId: donation.shelterId ?? null,
    quantity: Number(donation.quantity ?? 1),
    totalWeightKg: Number(donation.totalWeightKg ?? 0),
    amount: Number(donation.amount ?? 0),
    status: donation.status ?? "PENDING",
    metadataCid: donation.metadataCid ?? null,
    metadataUri: donation.metadataUri ?? null,
    xrplHash: donation.xrplHash ?? null,
    recordHash: donation.recordHash ?? null,
    receiptPhotoUrl: donation.receiptPhotoUrl ?? null,
    shelterNote: donation.shelterNote ?? null,
    metadataError: donation.metadataError ?? null,
    chainError: donation.chainError ?? null,
    rewardError: donation.rewardError ?? null,
    createdAt: parseDate(donation.createdAt),
    updatedAt: parseDate(donation.updatedAt)
  };
}

function rewardData(reward) {
  return {
    id: reward.id,
    userId: reward.userId,
    donationId: reward.donationId,
    type: reward.type,
    amount: reward.amount == null ? null : Number(reward.amount),
    nftName: reward.nftName ?? null,
    tokenTxHash: reward.tokenTxHash ?? null,
    nftTxHash: reward.nftTxHash ?? null,
    tokenId: reward.tokenId ?? null,
    nftTokenId: reward.nftTokenId ?? null,
    nftOfferId: reward.nftOfferId ?? null,
    nftOfferTxHash: reward.nftOfferTxHash ?? null,
    nftAcceptPayloadUuid: reward.nftAcceptPayloadUuid ?? null,
    nftAcceptTxHash: reward.nftAcceptTxHash ?? null,
    metadataCid: reward.metadataCid ?? null,
    metadataUri: reward.metadataUri ?? null,
    metadataGatewayUrl: reward.metadataGatewayUrl ?? null,
    imageCid: reward.imageCid ?? null,
    imageUri: reward.imageUri ?? null,
    imageGatewayUrl: reward.imageGatewayUrl ?? null,
    localPreviewUrl: reward.localPreviewUrl ?? null,
    status: reward.status ?? "PENDING",
    claimStatus: reward.claimStatus ?? null,
    errorMessage: reward.errorMessage ?? null,
    retriedAt: reward.retriedAt ? parseDate(reward.retriedAt, null) : null,
    claimRequestedAt: reward.claimRequestedAt ? parseDate(reward.claimRequestedAt, null) : null,
    claimedAt: reward.claimedAt ? parseDate(reward.claimedAt, null) : null,
    createdAt: parseDate(reward.createdAt)
  };
}

async function persistRuntimeStateToDatabase() {
  if (!databaseEnabled) return;

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: userData(user),
      update: userData(user)
    });
  }

  for (const shelter of shelters) {
    await prisma.shelter.upsert({
      where: { id: shelter.id },
      create: shelterData(shelter),
      update: shelterData(shelter)
    });
  }

  for (const item of feedItems) {
    await prisma.feedItem.upsert({
      where: { id: item.id },
      create: feedItemData(item),
      update: feedItemData(item)
    });
  }

  for (const donation of donations) {
    await prisma.donation.upsert({
      where: { id: donation.id },
      create: donationData(donation),
      update: donationData(donation)
    });
  }

  for (const reward of rewards) {
    await prisma.reward.upsert({
      where: { id: reward.id },
      create: rewardData(reward),
      update: rewardData(reward)
    });
  }
}

export function saveRuntimeState() {
  writeRuntimeStateFile();

  if (!databaseEnabled) return Promise.resolve();

  saveQueue = saveQueue
    .then(() => persistRuntimeStateToDatabase())
    .catch((error) => {
      console.warn(`[store] Failed to sync runtime state to MySQL: ${error.message}`);
    });

  return saveQueue;
}

export async function loadRuntimeState() {
  loadRuntimeStateFile();

  if (!databaseEnabled) return;

  try {
    await prisma.$connect();
    const dbCount = await prisma.user.count();

    if (dbCount === 0) {
      await persistRuntimeStateToDatabase();
      console.info("[store] Seeded MySQL from local runtime state.");
    } else {
      await readRuntimeStateFromDatabase();
      console.info("[store] Loaded runtime state from MySQL.");
    }
  } catch (error) {
    databaseEnabled = false;
    console.warn(`[store] MySQL unavailable; using local runtime-state.json fallback: ${error.message}`);
  }
}

await loadRuntimeState();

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
