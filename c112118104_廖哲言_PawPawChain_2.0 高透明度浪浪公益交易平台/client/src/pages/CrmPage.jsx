import { useCallback, useEffect, useState } from 'react';
import { useAccount, usePublicClient, useWriteContract } from 'wagmi';
import { formatEther, isAddress } from 'viem';
import {
  COUPON_ABI,
  COUPON_CONTRACT_ADDRESS,
  ETHERSCAN_BASE_URL,
  PAWPAW_ABI,
  PAWPAW_CONTRACT_ADDRESS,
  STATUS_MAP,
} from '../constants/pawpaw';
import { supabase } from '../lib/supabase';
import { resolveMetadataFromUri } from '../lib/pinata';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
const PINATA_JWT = import.meta.env.VITE_PINATA_JWT || '';
const PINATA_GATEWAY = (
  import.meta.env.VITE_PINATA_GATEWAY || 'https://gateway.pinata.cloud/ipfs'
).replace(/\/$/, '');

// 飼料換算基準：0.001 Sepolia ETH = 1 kg 飼料
const ETH_TO_FEED_KG = 1000;
const CAT_WALLET = '0xfeac2c0b00ac1e94cbc34987dc1c174699a6d04f';
const DOG_WALLET = '0xa879a84a5d28369cf264bfbf9244e2ff66715b8c';
const CAT_MEAL_GRAMS = 40;
const DOG_MEAL_GRAMS = 150;

const ANIMAL_NAME_MAP = {
  [CAT_WALLET]: '動物 (小貓)',
  [DOG_WALLET]: '動物 (小狗)',
};

const STATUS_BADGE = {
  Locked: { label: '託管中', cls: 'bg-amber-100 text-amber-800' },
  ProofSubmitted: { label: '待核驗', cls: 'bg-sky-100 text-sky-800' },
  Released: { label: '已撥款', cls: 'bg-emerald-100 text-emerald-800' },
  Refunded: { label: '已退款', cls: 'bg-rose-100 text-rose-700' },
};

function getAnimalLabel(wallet) {
  if (!wallet) return '—';
  return ANIMAL_NAME_MAP[wallet.toLowerCase()] || `${wallet.slice(0, 6)}...${wallet.slice(-4)}`;
}

function formatFeedKg(eth) {
  const kg = Number(eth || 0) * ETH_TO_FEED_KG;
  if (!Number.isFinite(kg) || kg <= 0) return '0';
  return Number(kg.toFixed(2)).toString();
}

function getMealText(eth, wallet) {
  const grams = Math.round(Number(eth || 0) * ETH_TO_FEED_KG * 1000);
  if (grams <= 0 || !wallet) return '';
  const lower = wallet.toLowerCase();
  if (lower === CAT_WALLET) return `約 ${Math.floor(grams / CAT_MEAL_GRAMS).toLocaleString()} 餐`;
  if (lower === DOG_WALLET) return `約 ${Math.floor(grams / DOG_MEAL_GRAMS).toLocaleString()} 餐`;
  return '';
}

function escapeXml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function decodeBase64Utf8(base64) {
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function parseTokenMetadata(uri) {
  if (!uri) return null;
  if (uri.startsWith('data:application/json;base64,')) {
    const base64 = uri.replace('data:application/json;base64,', '');
    return JSON.parse(decodeBase64Utf8(base64));
  }
  return resolveMetadataFromUri(uri);
}

// 將較長的商品標題安全切成最多兩行，避免在 1:1 正方形卡片溢出
function splitTitleLines(title, maxChars = 11) {
  const str = String(title || '').trim();
  if (str.length <= maxChars) return [str, ''];
  return [str.slice(0, maxChars), str.slice(maxChars, maxChars * 2)];
}

// 1:1 正方形（600x600）備援圖：當商品尚未設定 image_url 時使用，避免 MetaMask 裁切
function buildSquareFallbackSvg(coupon, redeemCode) {
  const isPhysical = coupon.is_pet_only === false;
  const palette = isPhysical
    ? {
        bg1: '#9a3412',
        bg2: '#c2410c',
        stroke: '#fed7aa',
        tagBg: '#ffedd5',
        tagText: '#9a3412',
        tagLabel: '實體商品兌換券・無養寵可換',
        codeText: '#9a3412',
      }
    : {
        bg1: '#065f46',
        bg2: '#047857',
        stroke: '#a7f3d0',
        tagBg: '#d1fae5',
        tagText: '#065f46',
        tagLabel: '合作商家優惠券・可自由轉讓',
        codeText: '#065f46',
      };

  const [line1, line2] = splitTitleLines(coupon.title, 11);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
      <defs>
        <linearGradient id="cardBg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.bg1}" />
          <stop offset="100%" stop-color="${palette.bg2}" />
        </linearGradient>
      </defs>
      <rect width="600" height="600" rx="36" fill="url(#cardBg)" />
      <rect x="26" y="26" width="548" height="548" rx="26" fill="none" stroke="${palette.stroke}" stroke-dasharray="10 8" stroke-width="3" />
      <rect x="110" y="64" width="380" height="44" rx="22" fill="${palette.tagBg}" />
      <text x="300" y="92" text-anchor="middle" fill="${palette.tagText}" font-size="18" font-family="sans-serif" font-weight="bold">${escapeXml(palette.tagLabel)}</text>
      <text x="300" y="160" text-anchor="middle" fill="#fde68a" font-size="22" font-family="sans-serif" font-weight="bold">${escapeXml(coupon.category)} · ${escapeXml(coupon.merchant_name)}</text>
      <text x="300" y="${line2 ? '230' : '255'}" text-anchor="middle" fill="#ffffff" font-size="36" font-family="sans-serif" font-weight="bold">${escapeXml(line1)}</text>
      ${
        line2
          ? `<text x="300" y="280" text-anchor="middle" fill="#ffffff" font-size="36" font-family="sans-serif" font-weight="bold">${escapeXml(line2)}</text>`
          : ''
      }
      <rect x="115" y="335" width="370" height="118" rx="20" fill="#ffffff" />
      <text x="300" y="375" text-anchor="middle" fill="#64748b" font-size="16" font-family="sans-serif" font-weight="bold">專屬領取／門市核銷碼</text>
      <text x="300" y="425" text-anchor="middle" fill="${palette.codeText}" font-size="34" font-family="monospace" font-weight="bold">${escapeXml(redeemCode)}</text>
      <text x="300" y="510" text-anchor="middle" fill="#f8fafc" font-size="16" font-family="sans-serif" font-weight="bold">PAWPAWCHAIN · ERC-721 TRANSFERABLE NFT</text>
      <text x="300" y="538" text-anchor="middle" fill="${palette.stroke}" font-size="14" font-family="sans-serif">可自由轉贈親友或於合作門市／官網核銷兌換</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;base64,${toBase64Utf8(svg)}`;
}

// 產生優惠券／實體商品 NFT Metadata（優先使用 Supabase 設定的自訂 image_url）
async function createCouponMetadataUri(coupon, redeemCode) {
  const customImg = (coupon.image_url || '').trim();
  const isHttpImage =
    customImg.startsWith('https://') || customImg.startsWith('http://');

  const finalImage = isHttpImage
    ? customImg
    : buildSquareFallbackSvg(coupon, redeemCode);

  const audienceText =
    coupon.is_pet_only === false ? '無養寵也能兌換（實體商品）' : '毛孩飼主合作優惠';

  const metadata = {
    name: `${coupon.merchant_name} - ${coupon.title}`,
    description: `${
      coupon.description || 'PawPawChain 公益積分兌換之合作回饋 NFT。'
    }（核銷碼：${redeemCode}｜標準 ERC-721，可自由轉贈親友使用）`,
    image: finalImage,
    attributes: [
      { trait_type: '商品分類', value: coupon.category || '合作回饋' },
      { trait_type: '合作商家', value: coupon.merchant_name },
      { trait_type: '兌換項目', value: coupon.title },
      { trait_type: '適用對象', value: audienceText },
      { trait_type: '核銷碼', value: redeemCode },
      { trait_type: '可轉讓性', value: 'Transferable ERC-721' },
    ],
  };

  if (PINATA_JWT) {
    try {
      const res = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${PINATA_JWT}`,
        },
        body: JSON.stringify({
          pinataMetadata: { name: `pawpaw-coupon-${redeemCode}.json` },
          pinataContent: metadata,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.IpfsHash) {
          return `${PINATA_GATEWAY}/${json.IpfsHash}`;
        }
      }
    } catch (err) {
      console.warn('Pinata JSON 上傳失敗，改用內嵌 Data URI:', err);
    }
  }

  return `data:application/json;base64,${toBase64Utf8(JSON.stringify(metadata))}`;
}

export default function CrmPage() {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const [donors, setDonors] = useState([]);
  const [donations, setDonations] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [couponFilter, setCouponFilter] = useState('all'); // 'all' | 'general' | 'pet'

  // 鏈上持有的優惠券／商品兌換 NFT 狀態
  const [ownedCouponNfts, setOwnedCouponNfts] = useState([]);
  const [loadingCouponNfts, setLoadingCouponNfts] = useState(false);
  const [mintingCouponId, setMintingCouponId] = useState(null);
  const [transferTargets, setTransferTargets] = useState({});
  const [couponActionTokenId, setCouponActionTokenId] = useState(null);

  const [contractOwner, setContractOwner] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [previewProof, setPreviewProof] = useState(null);

  const isAdmin =
    Boolean(address && contractOwner) &&
    address.toLowerCase() === contractOwner.toLowerCase();

  const currentDonor = address
    ? donors.find((d) => d.wallet_address.toLowerCase() === address.toLowerCase())
    : null;

  const isCouponContractReady = Boolean(
    COUPON_CONTRACT_ADDRESS && isAddress(COUPON_CONTRACT_ADDRESS)
  );

  const loadData = useCallback(async () => {
    const [d1, d2, d3] = await Promise.all([
      supabase.from('donors').select('*').order('last_donated_at', { ascending: false }),
      supabase.from('donations').select('*').order('onchain_donation_id', { ascending: false }),
      supabase
        .from('merchant_coupons')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('required_paw_points', { ascending: true }),
    ]);
    if (d1.data) setDonors(d1.data);
    if (d2.data) setDonations(d2.data);
    if (d3.data) setCoupons(d3.data);
  }, []);

  // 從區塊鏈即時掃描目前連線錢包持有的可轉讓 NFT，並讀取其專屬圖片（tokenURI）
  const loadOwnedCouponNfts = useCallback(async () => {
    if (!publicClient || !address || !isCouponContractReady) {
      setOwnedCouponNfts([]);
      return;
    }

    setLoadingCouponNfts(true);
    try {
      const count = await publicClient.readContract({
        address: COUPON_CONTRACT_ADDRESS,
        abi: COUPON_ABI,
        functionName: 'couponCount',
      });

      const total = Number(count);
      if (total === 0) {
        setOwnedCouponNfts([]);
        return;
      }

      const ids = Array.from({ length: total }, (_, i) => total - i);
      const list = await Promise.all(
        ids.map(async (id) => {
          try {
            const ownerAddr = await publicClient.readContract({
              address: COUPON_CONTRACT_ADDRESS,
              abi: COUPON_ABI,
              functionName: 'ownerOf',
              args: [BigInt(id)],
            });

            if (ownerAddr.toLowerCase() !== address.toLowerCase()) {
              return null;
            }

            const [couponData, tokenUri] = await Promise.all([
              publicClient.readContract({
                address: COUPON_CONTRACT_ADDRESS,
                abi: COUPON_ABI,
                functionName: 'coupons',
                args: [BigInt(id)],
              }),
              publicClient.readContract({
                address: COUPON_CONTRACT_ADDRESS,
                abi: COUPON_ABI,
                functionName: 'tokenURI',
                args: [BigInt(id)],
              }),
            ]);

            const [merchantName, couponTitle, redeemCode, isUsed] = couponData;
            let imageUrl = '';
            try {
              const meta = await parseTokenMetadata(tokenUri);
              imageUrl = meta?.image || '';
            } catch {
              imageUrl = '';
            }

            return {
              tokenId: id,
              merchantName,
              couponTitle,
              redeemCode,
              isUsed: Boolean(isUsed),
              owner: ownerAddr,
              imageUrl,
            };
          } catch {
            return null;
          }
        })
      );

      setOwnedCouponNfts(list.filter(Boolean));
    } catch (err) {
      console.warn('讀取鏈上優惠券 NFT 失敗:', err);
    } finally {
      setLoadingCouponNfts(false);
    }
  }, [publicClient, address, isCouponContractReady]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    loadOwnedCouponNfts();
  }, [loadOwnedCouponNfts]);

  useEffect(() => {
    if (!publicClient || !PAWPAW_CONTRACT_ADDRESS) return;
    publicClient
      .readContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: 'owner',
      })
      .then((ownerAddr) => setContractOwner(ownerAddr))
      .catch(() => {});
  }, [publicClient]);

  const recalculateDonorsStats = useCallback(async (targetWallets = null) => {
    const [donorsRes, donationsRes, redemptionsRes] = await Promise.all([
      supabase.from('donors').select('*'),
      supabase.from('donations').select('donor_wallet, amount_eth, status'),
      supabase.from('coupon_redemptions').select('donor_wallet, points_spent'),
    ]);

    const allDonors = donorsRes.data || [];
    const allDonations = donationsRes.data || [];
    const allRedemptions = redemptionsRes.data || [];

    const targetSet = Array.isArray(targetWallets)
      ? new Set(targetWallets.map((w) => w?.toLowerCase()).filter(Boolean))
      : null;

    const donorsToUpdate = targetSet
      ? allDonors.filter((d) => targetSet.has(d.wallet_address?.toLowerCase()))
      : allDonors;

    await Promise.all(
      donorsToUpdate.map(async (donor) => {
        const walletLower = donor.wallet_address?.toLowerCase();
        if (!walletLower) return;

        const validDonations = allDonations.filter(
          (dn) =>
            dn.donor_wallet?.toLowerCase() === walletLower &&
            dn.status !== 'Refunded'
        );

        const validCount = validDonations.length;
        const validEth = validDonations.reduce(
          (sum, dn) => sum + Number(dn.amount_eth || 0),
          0
        );
        const earnedPoints = validDonations.reduce(
          (sum, dn) => sum + Math.floor(Number(dn.amount_eth || 0) * 10000),
          0
        );

        const spentPoints = allRedemptions
          .filter((r) => r.donor_wallet?.toLowerCase() === walletLower)
          .reduce((sum, r) => sum + Number(r.points_spent || 0), 0);

        await supabase
          .from('donors')
          .update({
            donation_count: validCount,
            total_donated_eth: Number(validEth.toFixed(6)),
            paw_points: Math.max(0, earnedPoints - spentPoints),
          })
          .eq('id', donor.id);
      })
    );
  }, []);

  const getRfmTag = (d) => {
    const count = Number(d.donation_count || 0);
    const totalEth = Number(d.total_donated_eth || 0);

    if (count <= 0) {
      return { label: '無有效捐贈', style: 'bg-slate-100 text-slate-600', rank: 0 };
    }
    if (count >= 5 || totalEth >= 0.05) {
      return { label: 'VIP 愛心大使', style: 'bg-amber-100 text-amber-800', rank: 3 };
    }
    if (count >= 2 || totalEth >= 0.01) {
      return { label: '熱心守護者', style: 'bg-sky-100 text-sky-800', rank: 2 };
    }
    return { label: '一般捐贈者', style: 'bg-emerald-100 text-emerald-700', rank: 1 };
  };

  const handleSyncOnChain = async () => {
    if (!publicClient || !PAWPAW_CONTRACT_ADDRESS) return;
    setSyncing(true);
    setMsg('');
    try {
      // 1. 讀取智能合約目前總共鑄造了幾筆捐款憑證
      const countBigInt = await publicClient.readContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: 'donationCount',
      });
      const totalOnChain = Number(countBigInt || 0);

      // 建立目前 Supabase donations 表的對照表
      const existingMap = new Map(
        donations.map((d) => [Number(d.onchain_donation_id), d])
      );

      let recoveredCount = 0;

      // 2. 從 #1 掃描到最新一筆：漏單自動補寫、既有案件核對最新狀態
      for (let id = 1; id <= totalOnChain; id += 1) {
        const res = await publicClient.readContract({
          address: PAWPAW_CONTRACT_ADDRESS,
          abi: PAWPAW_ABI,
          functionName: 'donations',
          args: [BigInt(id)],
        });

        const [donorWallet, shelterWallet, amountWei, statusNum] = res;
        const onchainStatus = STATUS_MAP[Number(statusNum)] || 'Locked';
        const existing = existingMap.get(id);

        if (!existing) {
          // 發現漏單：自動從鏈上補抓 tokenURI 並補寫進 donations 與 donors 表
          let tokenUri = '';
          if (onchainStatus !== 'Refunded') {
            try {
              tokenUri = await publicClient.readContract({
                address: PAWPAW_CONTRACT_ADDRESS,
                abi: PAWPAW_ABI,
                functionName: 'tokenURI',
                args: [BigInt(id)],
              });
            } catch {
              tokenUri = '';
            }
          }

          const amountEth = Number(formatEther(amountWei));
          const donorLower = donorWallet.toLowerCase();

          await supabase.from('donations').insert({
            onchain_donation_id: id,
            donor_wallet: donorLower,
            shelter_wallet: shelterWallet.toLowerCase(),
            amount_eth: amountEth,
            status: onchainStatus,
            ipfs_proof_uri: tokenUri || null,
          });

          // 確保該捐贈者在 donors 表有對應紀錄
          const { data: existingDonor } = await supabase
            .from('donors')
            .select('id')
            .eq('wallet_address', donorLower)
            .maybeSingle();

          if (!existingDonor) {
            await supabase.from('donors').insert({
              wallet_address: donorLower,
              nickname: `愛心捐贈者 ${donorLower.slice(0, 6)}`,
              donation_count: 0,
              total_donated_eth: 0,
              paw_points: 0,
              last_donated_at: new Date().toISOString(),
            });
          }

          recoveredCount += 1;
        } else if (onchainStatus && onchainStatus !== existing.status) {
          // 既有案件狀態有變動：更新狀態
          await supabase
            .from('donations')
            .update({ status: onchainStatus })
            .eq('onchain_donation_id', id);
        }
      }

      // 3. 補齊與核對完所有鏈上案件後，再重新計算 donors 統計
      await recalculateDonorsStats();
      await Promise.all([loadData(), loadOwnedCouponNfts()]);

      setMsg(
        recoveredCount > 0
          ? `同步完成！已自動從區塊鏈補回 ${recoveredCount} 筆漏單並重新校正所有統計。`
          : '同步完成！所有鏈上狀態與統計皆已保持最新。'
      );
    } catch (err) {
      setMsg(`同步失敗：${err.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const handlePreviewProof = async (item) => {
    try {
      const meta = await parseTokenMetadata(item.ipfs_proof_uri);
      setPreviewProof({
        id: item.onchain_donation_id,
        name: meta?.name || `憑證 #${item.onchain_donation_id}`,
        description: meta?.description || '',
        image: meta?.image || '',
        uri: item.ipfs_proof_uri,
      });
    } catch {
      setMsg(`無法讀取憑證 #${item.onchain_donation_id} 的 IPFS 簽收照，請檢查網址是否有效。`);
    }
  };

  const handleAction = async (item, action) => {
    if (!isAdmin) {
      setMsg(`權限不足：請先切換 MetaMask 至平台管理員帳號 ${contractOwner}`);
      return;
    }

    const donationId = item.onchain_donation_id;
    setBusyId(donationId);
    try {
      setMsg(
        action === 'releaseFunds'
          ? `正在預檢並準備核驗撥款 #${donationId}...`
          : `正在預檢並準備執行異常退款 #${donationId}...`
      );

      const { request } = await publicClient.simulateContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: action,
        args: [BigInt(donationId)],
        account: address,
      });

      setMsg(
        action === 'releaseFunds'
          ? `請在 MetaMask 確認撥款 #${donationId} 交易...`
          : `請在 MetaMask 確認退款 #${donationId} 交易...`
      );
      const txHash = await writeContractAsync(request);

      setMsg(`等待 Sepolia 區塊確認 #${donationId} 中...`);
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success') {
        throw new Error('鏈上交易執行失敗（Reverted），狀態未變更。');
      }

      const newStatus = action === 'releaseFunds' ? 'Released' : 'Refunded';
      await supabase
        .from('donations')
        .update({ status: newStatus, release_tx_hash: txHash })
        .eq('onchain_donation_id', donationId);

      let extraNote = '';
      if (action === 'refundDonation') {
        await recalculateDonorsStats([item.donor_wallet]);
        extraNote = `（已自動扣除該筆 ${item.amount_eth} ETH / ${formatFeedKg(item.amount_eth)} kg 飼料、1 次捐贈紀錄與對應 PAW 積分）`;
      }

      if (action === 'releaseFunds') {
        const donorRecord = donors.find(
          (d) => d.wallet_address.toLowerCase() === item.donor_wallet.toLowerCase()
        );
        if (donorRecord?.email) {
          try {
            const meta = await parseTokenMetadata(item.ipfs_proof_uri);
            const mailRes = await fetch(`${API_BASE_URL}/api/notify-release`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: donorRecord.email,
                donorName: donorRecord.nickname || '愛心捐贈者',
                donationId,
                amountEth: item.amount_eth,
                proofImageUrl: meta?.image || '',
                releaseTxHash: txHash,
              }),
            });
            const mailJson = await mailRes.json();
            if (mailJson.sent) extraNote = `（已寄送簽收感謝信至 ${donorRecord.email}）`;
          } catch {
            extraNote = '（撥款成功，但 Email 通知服務未回應）';
          }
        }
      }

      setMsg(`憑證 #${donationId} 已更新為 ${newStatus}！${extraNote}`);
      await loadData();
    } catch (err) {
      setMsg(`操作失敗：${err.shortMessage || err.message}`);
    } finally {
      setBusyId(null);
    }
  };

  // PAW 積分兌換 → 鑄造可自由轉讓的優惠券／實體商品兌換 NFT
  const handleRedeemCouponNft = async (coupon) => {
    if (!address || !currentDonor) {
      setMsg('請先連接有捐款積分的捐贈者錢包再進行兌換。');
      return;
    }
    if (!isCouponContractReady) {
      setMsg('尚未設定優惠券合約地址，請先於 client/.env 加入 VITE_COUPON_CONTRACT_ADDRESS 並重啟前端。');
      return;
    }
    if (currentDonor.paw_points < coupon.required_paw_points) {
      setMsg(`PAW 積分不足！目前僅有 ${currentDonor.paw_points} PAW，需 ${coupon.required_paw_points} PAW。`);
      return;
    }

    setMintingCouponId(coupon.id);
    try {
      const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
      const redeemCode = `PAW-${randomPart}`;

      setMsg(`正在打包「${coupon.title}」專屬 NFT 樣式並上傳至 Pinata...`);
      const metadataUri = await createCouponMetadataUri(coupon, redeemCode);

      setMsg('正在預檢並準備鑄造可轉讓回饋 NFT，請在 MetaMask 確認...');
      const { request } = await publicClient.simulateContract({
        address: COUPON_CONTRACT_ADDRESS,
        abi: COUPON_ABI,
        functionName: 'mintCoupon',
        args: [coupon.merchant_name, coupon.title, redeemCode, metadataUri],
        account: address,
      });

      const txHash = await writeContractAsync(request);
      setMsg('等待 Sepolia 區塊確認鑄造 NFT 中...');
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success') {
        throw new Error('鏈上鑄造 NFT 失敗（Reverted）。');
      }

      const latestCouponId = await publicClient.readContract({
        address: COUPON_CONTRACT_ADDRESS,
        abi: COUPON_ABI,
        functionName: 'couponCount',
      });
      const mintedTokenId = Number(latestCouponId);

      const newPoints = currentDonor.paw_points - coupon.required_paw_points;
      await supabase
        .from('donors')
        .update({ paw_points: newPoints })
        .eq('wallet_address', currentDonor.wallet_address);

      await supabase
        .from('merchant_coupons')
        .update({ redeemed_count: (coupon.redeemed_count || 0) + 1 })
        .eq('id', coupon.id);

      const { error: insertErr } = await supabase.from('coupon_redemptions').insert({
        donor_wallet: currentDonor.wallet_address,
        coupon_id: coupon.id,
        merchant_name: coupon.merchant_name,
        coupon_title: coupon.title,
        points_spent: coupon.required_paw_points,
        redeem_code: redeemCode,
        token_id: mintedTokenId,
        tx_hash: txHash,
        current_owner: address.toLowerCase(),
        is_used: false,
      });

      if (insertErr) {
        await supabase.from('coupon_redemptions').insert({
          donor_wallet: currentDonor.wallet_address,
          coupon_id: coupon.id,
          merchant_name: coupon.merchant_name,
          coupon_title: coupon.title,
          points_spent: coupon.required_paw_points,
          redeem_code: redeemCode,
        });
      }

      setMsg(
        `兌換成功！已鑄造「可轉讓回饋 NFT #${mintedTokenId}」（核銷碼：${redeemCode}，剩餘 ${newPoints} PAW）。`
      );
      await Promise.all([loadData(), loadOwnedCouponNfts()]);
    } catch (err) {
      setMsg(`兌換 NFT 失敗：${err.shortMessage || err.message}`);
    } finally {
      setMintingCouponId(null);
    }
  };

  const handleTransferCouponNft = async (tokenId) => {
    const recipient = (transferTargets[tokenId] || '').trim();
    if (!address || !isAddress(recipient)) {
      setMsg('請輸入有效的收件人錢包地址（0x 開頭的 42 碼地址）。');
      return;
    }
    if (recipient.toLowerCase() === address.toLowerCase()) {
      setMsg('收件地址不能與目前連線錢包相同。');
      return;
    }

    setCouponActionTokenId(tokenId);
    try {
      setMsg(`正在準備轉贈回饋 NFT #${tokenId} 給 ${recipient.slice(0, 8)}...`);
      const { request } = await publicClient.simulateContract({
        address: COUPON_CONTRACT_ADDRESS,
        abi: COUPON_ABI,
        functionName: 'safeTransferFrom',
        args: [address, recipient, BigInt(tokenId)],
        account: address,
      });

      const txHash = await writeContractAsync(request);
      setMsg(`等待 Sepolia 區塊確認轉贈 NFT #${tokenId}...`);
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success') {
        throw new Error('轉贈交易失敗（Reverted）。');
      }

      await supabase
        .from('coupon_redemptions')
        .update({ current_owner: recipient.toLowerCase() })
        .eq('token_id', tokenId);

      setTransferTargets((prev) => ({ ...prev, [tokenId]: '' }));
      setMsg(
        `轉贈成功！回饋 NFT #${tokenId} 已轉入 ${recipient}，對方切換至該錢包即可在 CRM 中看到並核銷！`
      );
      await loadOwnedCouponNfts();
    } catch (err) {
      setMsg(`轉贈失敗：${err.shortMessage || err.message}`);
    } finally {
      setCouponActionTokenId(null);
    }
  };

  const handleMarkCouponUsed = async (tokenId) => {
    setCouponActionTokenId(tokenId);
    try {
      setMsg(`請在 MetaMask 確認核銷回饋 NFT #${tokenId}...`);
      const { request } = await publicClient.simulateContract({
        address: COUPON_CONTRACT_ADDRESS,
        abi: COUPON_ABI,
        functionName: 'markAsUsed',
        args: [BigInt(tokenId)],
        account: address,
      });

      const txHash = await writeContractAsync(request);
      setMsg(`等待 Sepolia 區塊確認核銷 #${tokenId}...`);
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success') {
        throw new Error('核銷交易失敗（Reverted）。');
      }

      await supabase
        .from('coupon_redemptions')
        .update({ is_used: true })
        .eq('token_id', tokenId);

      setMsg(`回饋 NFT #${tokenId} 已完成鏈上核銷！`);
      await loadOwnedCouponNfts();
    } catch (err) {
      setMsg(`核銷失敗：${err.shortMessage || err.message}`);
    } finally {
      setCouponActionTokenId(null);
    }
  };

  const handleAddCouponToMetaMask = async (tokenId) => {
    const eth = window.ethereum;
    if (!eth || !isCouponContractReady) return;
    try {
      await eth.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC721',
          options: {
            address: COUPON_CONTRACT_ADDRESS,
            tokenId: String(tokenId),
          },
        },
      });
    } catch (err) {
      setMsg(`加入 MetaMask 失敗：${err.message}`);
    }
  };

  const filteredCoupons = coupons.filter((c) => {
    if (couponFilter === 'general') return c.is_pet_only === false;
    if (couponFilter === 'pet') return c.is_pet_only !== false;
    return true;
  });

  // 只顯示有有效捐贈紀錄的帳號，並依榮譽稱號由大到小、同等級依累計金額由大到小排序
  const activeDonors = donors
    .filter((d) => Number(d.donation_count || 0) > 0)
    .sort((a, b) => {
      const rankDiff = getRfmTag(b).rank - getRfmTag(a).rank;
      if (rankDiff !== 0) return rankDiff;
      return Number(b.total_donated_eth || 0) - Number(a.total_donated_eth || 0);
    });

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4">
      {msg && (
        <div className="text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
          {msg}
        </div>
      )}

      {isAdmin && (
        <div className="p-3.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 bg-emerald-50 border-emerald-200 text-emerald-800">
          <span>✓ 已連接平台管理員錢包，可執行核驗撥款與異常退款。</span>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncOnChain}
            className="px-3 py-1 rounded-lg bg-white border font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {syncing ? '同步與校正中...' : '同步鏈上最新狀態'}
          </button>
        </div>
      )}

      {/* 1. 捐贈者 CRM 與榮譽稱號 */}
      <section className="bg-white rounded-2xl border overflow-hidden">
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-lg">捐贈者 CRM 與榮譽稱號</div>
          <span className="text-xs text-slate-500">換算基準：0.001 ETH = 1 kg 飼料</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">捐贈者 / 錢包</th>
                <th className="p-3">榮譽稱號</th>
                <th className="p-3">捐贈次數</th>
                <th className="p-3">累計金額</th>
                <th className="p-3">累計飼料</th>
                <th className="p-3">PAW 積分</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {activeDonors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-xs text-slate-400">
                    目前尚無有效捐贈紀錄
                  </td>
                </tr>
              ) : (
                activeDonors.map((d) => {
                  const tag = getRfmTag(d);
                  return (
                    <tr key={d.id}>
                      <td className="p-3">
                        <div className="font-medium">{d.nickname}</div>
                        <div className="text-xs text-slate-400 font-mono">{d.wallet_address}</div>
                        {d.email && <div className="text-xs text-slate-500">{d.email}</div>}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${tag.style}`}>{tag.label}</span>
                      </td>
                      <td className="p-3 whitespace-nowrap">{d.donation_count} 次</td>
                      <td className="p-3 font-mono whitespace-nowrap">
                        {Number(d.total_donated_eth || 0)} ETH
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className="font-bold text-amber-700">
                          {formatFeedKg(d.total_donated_eth)} kg
                        </span>
                      </td>
                      <td className="p-3 font-bold text-emerald-600 whitespace-nowrap">
                        {d.paw_points} PAW
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 託管案件核驗撥款與查帳連結 */}
      <section className="bg-white rounded-2xl border overflow-hidden">
        <div className="p-4 border-b font-bold text-lg">託管案件管理與鏈上查帳</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-3">憑證編號</th>
                <th className="p-3">受助專戶</th>
                <th className="p-3">金額 / 飼料重量</th>
                <th className="p-3">狀態</th>
                <th className="p-3">鏈上憑證與查帳</th>
                <th className="p-3">管理員操作</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {donations.map((item) => {
                const badge = STATUS_BADGE[item.status] || {
                  label: item.status,
                  cls: 'bg-slate-100 text-slate-700',
                };
                const mealText = getMealText(item.amount_eth, item.shelter_wallet);
                return (
                  <tr
                    key={item.id}
                    className={item.status === 'Refunded' ? 'bg-slate-50/70 text-slate-400' : ''}
                  >
                    <td className="p-3 font-bold">#{item.onchain_donation_id}</td>
                    <td className="p-3 text-xs whitespace-nowrap">
                      {getAnimalLabel(item.shelter_wallet)}
                    </td>
                    <td className={`p-3 ${item.status === 'Refunded' ? 'line-through' : ''}`}>
                      <div className="font-mono font-medium whitespace-nowrap">
                        {item.amount_eth} ETH
                      </div>
                      <div
                        className={`text-xs whitespace-nowrap ${
                          item.status === 'Refunded'
                            ? 'text-slate-400'
                            : 'text-amber-700 font-semibold'
                        }`}
                      >
                        ≈ {formatFeedKg(item.amount_eth)} kg 飼料
                        {mealText ? `（${mealText}）` : ''}
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="p-3 space-x-2 text-xs whitespace-nowrap">
                      {item.tx_hash && (
                        <a
                          href={`${ETHERSCAN_BASE_URL}/tx/${item.tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-700 underline font-medium"
                        >
                          捐款紀錄 ↗
                        </a>
                      )}
                      {item.release_tx_hash && (
                        <a
                          href={`${ETHERSCAN_BASE_URL}/tx/${item.release_tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-700 underline font-bold"
                        >
                          {item.status === 'Refunded' ? '退款證明 ↗' : '分帳證明 ↗'}
                        </a>
                      )}
                      {(item.status === 'ProofSubmitted' || item.status === 'Released') &&
                        item.ipfs_proof_uri && (
                          <button
                            type="button"
                            onClick={() => handlePreviewProof(item)}
                            className="text-amber-700 underline font-medium"
                          >
                            預覽簽收照
                          </button>
                        )}
                    </td>
                    <td className="p-3 flex gap-2">
                      {item.status === 'ProofSubmitted' && (
                        <button
                          type="button"
                          disabled={!isAdmin || busyId === item.onchain_donation_id}
                          onClick={() => handleAction(item, 'releaseFunds')}
                          className="bg-emerald-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-emerald-700 disabled:opacity-40 whitespace-nowrap"
                        >
                          {busyId === item.onchain_donation_id ? '處理中...' : '核驗撥款 (98% / 2%)'}
                        </button>
                      )}
                      {(item.status === 'Locked' || item.status === 'ProofSubmitted') && (
                        <button
                          type="button"
                          disabled={!isAdmin || busyId === item.onchain_donation_id}
                          onClick={() => handleAction(item, 'refundDonation')}
                          className="bg-rose-500 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-rose-600 disabled:opacity-40 whitespace-nowrap"
                        >
                          {busyId === item.onchain_donation_id
                            ? '處理中...'
                            : item.status === 'ProofSubmitted'
                            ? '退件全額退款'
                            : '異常全額退款'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. 合作回饋與實體商品 NFT 兌換（支援無養寵實體商品與自訂 NFT 樣式） */}
      <section className="bg-white rounded-2xl border overflow-hidden">
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-lg">公益實體商品與合作優惠 NFT 兌換</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">
                ERC-721 可自由轉讓
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              沒養寵物也能兌換日常實體商品，所有兌換品皆鑄造為可自由轉贈親友的 Sepolia NFT
            </p>
          </div>
          <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
            目前錢包可用積分：{currentDonor ? `${currentDonor.paw_points} PAW` : '0 PAW'}
          </div>
        </div>

        {/* 分類篩選列 */}
        <div className="px-4 pt-4 flex flex-wrap gap-2 text-xs">
          {[
            { key: 'all', label: `全部項目（${coupons.length}）` },
            {
              key: 'general',
              label: `無養寵也能換・實體商品（${coupons.filter((c) => c.is_pet_only === false).length}）`,
            },
            {
              key: 'pet',
              label: `毛孩飼主優惠（${coupons.filter((c) => c.is_pet_only !== false).length}）`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCouponFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full font-bold border transition-colors ${
                couponFilter === tab.key
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {!isCouponContractReady && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            尚未偵測到 <code>VITE_COUPON_CONTRACT_ADDRESS</code>，請先在 Remix 部署{' '}
            <code>PawPawCouponNFT.sol</code> 並將合約地址填入 <code>client/.env</code> 後重啟前端。
          </div>
        )}

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCoupons.map((c) => {
            const enough = (currentDonor?.paw_points || 0) >= c.required_paw_points;
            const isMinting = mintingCouponId === c.id;
            const isGeneralItem = c.is_pet_only === false;

            return (
              <div
                key={c.id}
                className="border rounded-xl p-4 flex items-center gap-3.5 hover:border-emerald-300 transition-colors"
              >
                {/* 1:1 自訂 NFT 樣式預覽縮圖 */}
                <div className="w-20 h-20 rounded-xl overflow-hidden border bg-slate-100 shrink-0 flex items-center justify-center">
                  {c.image_url ? (
                    <img
                      src={c.image_url}
                      alt={c.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div
                      className={`w-full h-full flex flex-col items-center justify-center text-center p-1.5 text-[10px] font-bold ${
                        isGeneralItem
                          ? 'bg-gradient-to-br from-orange-100 to-amber-50 text-orange-800'
                          : 'bg-gradient-to-br from-emerald-100 to-teal-50 text-emerald-800'
                      }`}
                    >
                      <span className="text-lg">{isGeneralItem ? '🎁' : '🐾'}</span>
                      <span className="mt-0.5 leading-tight">{c.category}</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isGeneralItem
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {isGeneralItem ? '無養寵可換・實體' : '毛孩飼主優惠'}
                    </span>
                    <span className="text-[11px] text-slate-500 truncate">
                      {c.merchant_name}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 mt-1 line-clamp-1">{c.title}</div>
                  {c.description && (
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">
                      已鑄造 {c.redeemed_count || 0} 張 NFT
                    </span>
                    <button
                      type="button"
                      disabled={!enough || !isCouponContractReady || isMinting}
                      onClick={() => handleRedeemCouponNft(c)}
                      className="shrink-0 bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-amber-600 disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      {isMinting ? '鑄造 NFT 中...' : `${c.required_paw_points} PAW 鑄造 NFT`}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 我目前錢包持有的鏈上回饋 NFT */}
        <div className="px-4 pb-5">
          <div className="bg-stone-50 rounded-xl p-4 border space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-slate-800">
                  我的回饋與實體商品 NFT（即時讀取 Sepolia 鏈上所有權）
                </div>
                <div className="text-xs text-slate-500">
                  無論是自己用積分鑄造，或是親友轉贈給目前錢包的 NFT，都會自動顯示於此
                </div>
              </div>
              <button
                type="button"
                disabled={loadingCouponNfts || !isCouponContractReady}
                onClick={loadOwnedCouponNfts}
                className="px-3 py-1 rounded-lg bg-white border text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                {loadingCouponNfts ? '讀取中...' : '重新整理我的 NFT'}
              </button>
            </div>

            {ownedCouponNfts.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-5">
                {loadingCouponNfts
                  ? '正在從 Sepolia 查詢目前錢包持有的回饋 NFT...'
                  : '目前錢包尚未持有任何回饋 NFT'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ownedCouponNfts.map((nft) => {
                  const isBusy = couponActionTokenId === nft.tokenId;
                  return (
                    <div
                      key={nft.tokenId}
                      className={`bg-white border rounded-xl p-4 space-y-3 shadow-sm ${
                        nft.isUsed ? 'opacity-65 bg-slate-50' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {nft.imageUrl && (
                          <img
                            src={nft.imageUrl}
                            alt={nft.couponTitle}
                            className="w-16 h-16 rounded-xl object-cover border shrink-0 bg-slate-50"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded bg-emerald-700 text-white font-mono text-[11px] font-bold">
                                NFT #{nft.tokenId}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  nft.isUsed
                                    ? 'bg-slate-200 text-slate-600'
                                    : 'bg-sky-100 text-sky-800'
                                }`}
                              >
                                {nft.isUsed ? '已核銷' : '可使用・可轉讓'}
                              </span>
                            </div>
                            <span className="font-mono font-bold text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-md">
                              {nft.redeemCode}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 mt-1.5">{nft.merchantName}</div>
                          <div className="font-bold text-slate-900 line-clamp-1">
                            {nft.couponTitle}
                          </div>
                        </div>
                      </div>

                      {!nft.isUsed && (
                        <div className="flex gap-2 pt-2 border-t">
                          <input
                            type="text"
                            className="flex-1 border rounded-lg px-2.5 py-1.5 text-xs font-mono"
                            placeholder="輸入好友錢包地址 (0x...) 轉贈此 NFT"
                            value={transferTargets[nft.tokenId] || ''}
                            onChange={(e) =>
                              setTransferTargets((prev) => ({
                                ...prev,
                                [nft.tokenId]: e.target.value,
                              }))
                            }
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleTransferCouponNft(nft.tokenId)}
                            className="shrink-0 bg-sky-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
                          >
                            {isBusy ? '處理中...' : '轉贈 NFT'}
                          </button>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <div className="flex items-center gap-3">
                          {!nft.isUsed && (
                            <button
                              type="button"
                              onClick={() => handleAddCouponToMetaMask(nft.tokenId)}
                              className="text-amber-700 font-bold hover:underline"
                            >
                              加入 MetaMask
                            </button>
                          )}
                          <a
                            href={`${ETHERSCAN_BASE_URL}/token/${COUPON_CONTRACT_ADDRESS}?a=${nft.tokenId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 font-bold hover:underline"
                          >
                            Etherscan 驗證 ↗
                          </a>
                        </div>

                        {!nft.isUsed && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMarkCouponUsed(nft.tokenId)}
                            className="px-2.5 py-1 rounded-lg border border-emerald-600 text-emerald-700 font-bold hover:bg-emerald-50 disabled:opacity-50"
                          >
                            門市 / 寄送核銷
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 簽收照預覽燈箱 */}
      {previewProof && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-bold text-slate-900">{previewProof.name}</h3>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="text-slate-400 hover:text-slate-700 font-bold"
              >
                ✕
              </button>
            </div>
            <div className="p-4 space-y-3">
              {previewProof.image ? (
                <img
                  src={previewProof.image}
                  alt={previewProof.name}
                  className="w-full max-h-80 object-cover rounded-xl border"
                />
              ) : (
                <p className="text-sm text-slate-500 text-center py-8">無法載入圖片</p>
              )}
              {previewProof.description && (
                <p className="text-xs text-slate-600">{previewProof.description}</p>
              )}
              <a
                href={previewProof.uri}
                target="_blank"
                rel="noreferrer"
                className="block text-center text-xs font-bold text-emerald-700 underline"
              >
                開啟原始 IPFS Metadata JSON ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}