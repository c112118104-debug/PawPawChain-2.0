import { useEffect, useState } from 'react';
import { useAccount, usePublicClient, useWriteContract } from 'wagmi';
import { isAddress, parseEther } from 'viem';
import {
  ETHERSCAN_BASE_URL,
  PAWPAW_ABI,
  PAWPAW_CONTRACT_ADDRESS,
} from '../constants/pawpaw';
import { supabase } from '../lib/supabase';
import NftCertificateWall from '../components/NftCertificateWall';

const DEFAULT_INITIAL_URI = import.meta.env.VITE_INITIAL_METADATA_URI || '';
const CAT_IMAGE_URL =
  import.meta.env.VITE_INITIAL_IMAGE_CAT ||
  'https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeigru6gdvxn52m4qhjuisekakwwhkk7lm5oecg4rksrzr5ygdmtlca';
const DOG_IMAGE_URL =
  import.meta.env.VITE_INITIAL_IMAGE_DOG ||
  'https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeiekr7yzsa72esycanaqdb37jt66zm35ubgojlnpyucpz6lqmzldci';
const PINATA_JWT = import.meta.env.VITE_PINATA_JWT || '';
const PINATA_GATEWAY = (
  import.meta.env.VITE_PINATA_GATEWAY || 'https://gateway.pinata.cloud/ipfs'
).replace(/\/$/, '');

// 飼料換算基準：0.001 Sepolia ETH = 1 kg 飼料 ≈ NT$100
const ETH_TO_FEED_KG = 1000;
const NTD_PER_KG = 100;
const CAT_MEAL_GRAMS = 40; // 成貓約 40g / 餐
const DOG_MEAL_GRAMS = 150; // 中型成犬約 150g / 餐

const CAT_WALLET = '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F'.toLowerCase();
const DOG_WALLET = '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c'.toLowerCase();

const FEED_PRESETS = [
  { kg: 0.5, eth: '0.0005', title: '體驗溫飽', ntd: 50 },
  { kg: 1, eth: '0.001', title: '溫飽小包', ntd: 100 },
  { kg: 5, eth: '0.005', title: '愛心守護', ntd: 500, recommended: true },
  { kg: 10, eth: '0.01', title: '大糧倉包', ntd: 1000 },
];

const DEFAULT_ANIMALS = [
  {
    id: 'animal-1',
    name: '動物 1（小貓專戶）',
    wallet_address: '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F',
    location: '成貓基準：每餐約 40g 飼料',
  },
  {
    id: 'animal-2',
    name: '動物 2（小狗專戶）',
    wallet_address: '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c',
    location: '中型犬基準：每餐約 150g 飼料',
  },
];

// 各動物捐款完成後的專屬主題樣式
const ANIMAL_THEMES = {
  cat: {
    emoji: '🐱',
    badge: '小貓守護成功',
    headline: '喵～小貓收到你的暖心飼料了！',
    subtext: '善款已鎖定於 Sepolia 託管合約，待專戶上傳實體簽收照後將自動更新 SBT 憑證圖面。',
    cardCls: 'bg-gradient-to-br from-orange-50 via-amber-50 to-white border-orange-300',
    badgeCls: 'bg-orange-500 text-white',
    titleCls: 'text-orange-950',
    accentCls: 'text-orange-700',
    statBoxCls: 'bg-white/90 border-orange-200',
    btnCls: 'bg-orange-500 hover:bg-orange-600 text-white',
    linkCls: 'text-orange-700',
    selectActiveCls: 'border-orange-500 bg-orange-50 ring-1 ring-orange-500',
    imgRingCls: 'border-orange-300',
  },
  dog: {
    emoji: '🐶',
    badge: '小狗守護成功',
    headline: '汪！小狗正搖著尾巴迎接你的愛心飼料！',
    subtext: '善款已鎖定於 Sepolia 託管合約，待專戶上傳實體簽收照後將自動更新 SBT 憑證圖面。',
    cardCls: 'bg-gradient-to-br from-sky-50 via-cyan-50 to-white border-sky-300',
    badgeCls: 'bg-sky-600 text-white',
    titleCls: 'text-sky-950',
    accentCls: 'text-sky-700',
    statBoxCls: 'bg-white/90 border-sky-200',
    btnCls: 'bg-sky-600 hover:bg-sky-700 text-white',
    linkCls: 'text-sky-700',
    selectActiveCls: 'border-sky-600 bg-sky-50 ring-1 ring-sky-600',
    imgRingCls: 'border-sky-300',
  },
  custom: {
    emoji: '🐾',
    badge: '毛孩守護成功',
    headline: '感謝你的愛心捐助！善款已安全託管上鏈',
    subtext: '待收容專戶上傳實體簽收證明並經核驗後，98% 善款將直接撥付給受助毛孩。',
    cardCls: 'bg-gradient-to-br from-emerald-50 via-teal-50 to-white border-emerald-300',
    badgeCls: 'bg-emerald-600 text-white',
    titleCls: 'text-emerald-950',
    accentCls: 'text-emerald-700',
    statBoxCls: 'bg-white/90 border-emerald-200',
    btnCls: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    linkCls: 'text-emerald-700',
    selectActiveCls: 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600',
    imgRingCls: 'border-emerald-300',
  },
};

function getAnimalKey(wallet) {
  const lower = (wallet || '').toLowerCase();
  if (lower === CAT_WALLET) return 'cat';
  if (lower === DOG_WALLET) return 'dog';
  return 'custom';
}

function getAnimalImageUrl(animalKey) {
  if (animalKey === 'cat') return CAT_IMAGE_URL;
  if (animalKey === 'dog') return DOG_IMAGE_URL;
  return '';
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

// 依選擇的動物自動將圖片打包成標準 ERC-721 Metadata JSON 並上傳至 Pinata
async function buildAnimalInitialMetadataUri({ animalKey, animalName, feedKg, meals }) {
  if (animalKey === 'custom') {
    return DEFAULT_INITIAL_URI;
  }

  const targetUrl = getAnimalImageUrl(animalKey);
  if (!targetUrl) {
    return DEFAULT_INITIAL_URI;
  }

  try {
    const headRes = await fetch(targetUrl, { method: 'HEAD' });
    const contentType = headRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return targetUrl;
    }
  } catch {
    // 預檢略過時預設視為圖片網址，繼續自動打包成 Metadata JSON
  }

  const titlePrefix = animalKey === 'cat' ? '小貓愛心託管憑證' : '小狗愛心託管憑證';
  const mealLabel = meals > 0 ? `・約 ${meals} 餐` : '';

  const metadata = {
    name: `PawPawChain ${titlePrefix}（託管中）`,
    description: `善款已鎖定於 Sepolia 智能合約，為「${animalName}」贊助約 ${feedKg.toFixed(2)} kg 飼料${mealLabel}，等待專戶上傳實體簽收照。`,
    image: targetUrl,
    attributes: [
      { trait_type: '受助專戶', value: animalName },
      { trait_type: '飼料重量', value: `${feedKg.toFixed(2)} kg` },
      ...(meals > 0 ? [{ trait_type: '溫飽餐數', value: `${meals} 餐` }] : []),
      { trait_type: '憑證類型', value: 'SBT 不可轉讓' },
      { trait_type: '託管狀態', value: '託管中 (Locked)' },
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
          pinataMetadata: { name: `pawpaw-initial-${animalKey}-${Date.now()}.json` },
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

export default function DonateV2Page() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const [animals, setAnimals] = useState(DEFAULT_ANIMALS);
  const [selectedMode, setSelectedMode] = useState('preset'); // 'preset' | 'custom'
  const [shelterAddr, setShelterAddr] = useState(DEFAULT_ANIMALS[0].wallet_address);

  const [amountEth, setAmountEth] = useState('0.005');
  const [email, setEmail] = useState('');
  const [mintedResult, setMintedResult] = useState(null);
  const [status, setStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wallRefreshKey, setWallRefreshKey] = useState(0);

  // 載入 Supabase 動物專戶清單
  useEffect(() => {
    let active = true;
    const fetchAnimals = async () => {
      try {
        const { data } = await supabase
          .from('shelters')
          .select('*')
          .order('created_at', { ascending: true });

        if (!active) return;

        const mergedMap = new Map();
        DEFAULT_ANIMALS.forEach((item) => {
          mergedMap.set(item.wallet_address.toLowerCase(), item);
        });

        if (Array.isArray(data)) {
          data.forEach((item) => {
            if (item.wallet_address) {
              const key = item.wallet_address.toLowerCase();
              const fallback = mergedMap.get(key);
              mergedMap.set(key, {
                ...fallback,
                ...item,
                location: item.location || fallback?.location || '',
              });
            }
          });
        }

        const mergedList = Array.from(mergedMap.values());
        setAnimals(mergedList);
      } catch {
        // 讀取失敗時維持 DEFAULT_ANIMALS
      }
    };
    fetchAnimals();
    return () => {
      active = false;
    };
  }, []);

  // 當切換錢包或載入專戶清單時，若目前選到自己的錢包，自動切換至另一位可捐助的動物專戶
  useEffect(() => {
    if (selectedMode !== 'preset' || animals.length === 0) return;
    const myLower = (address || '').toLowerCase();
    const isCurrentSelf = Boolean(myLower && shelterAddr.toLowerCase() === myLower);
    const hasValidSelected = animals.some(
      (a) => a.wallet_address.toLowerCase() === shelterAddr.toLowerCase()
    );

    if (!shelterAddr || isCurrentSelf || !hasValidSelected) {
      const firstValid = animals.find(
        (a) => !myLower || a.wallet_address.toLowerCase() !== myLower
      );
      setShelterAddr(firstValid ? firstValid.wallet_address : '');
    }
  }, [address, animals, selectedMode, shelterAddr]);

  const isSelfDonation = Boolean(
    address && shelterAddr && address.toLowerCase() === shelterAddr.toLowerCase()
  );

  const selectedAnimal = animals.find(
    (a) => a.wallet_address.toLowerCase() === shelterAddr.toLowerCase()
  );

  const activeAnimalKey = getAnimalKey(shelterAddr);
  const activePetType = activeAnimalKey === 'custom' ? 'both' : activeAnimalKey;

  // 即時換算飼料公斤數、克數、貓狗餐數與積分
  const parsedEth = Number(amountEth) > 0 ? Number(amountEth) : 0;
  const feedKg = Number((parsedEth * ETH_TO_FEED_KG).toFixed(4));
  const feedGrams = Math.round(feedKg * 1000);
  const catMeals = Math.floor(feedGrams / CAT_MEAL_GRAMS);
  const dogMeals = Math.floor(feedGrams / DOG_MEAL_GRAMS);
  const approxNtd = Math.round(feedKg * NTD_PER_KG);
  const estimatedPoints = Math.floor(parsedEth * 10000);

  const handleDonate = async () => {
    if (!address || !isAddress(shelterAddr) || !amountEth || parsedEth <= 0) {
      return;
    }
    if (address.toLowerCase() === shelterAddr.toLowerCase()) {
      setStatus('操作遭阻擋：自己的帳號不能捐贈給自己，請選擇其他受助專戶。');
      return;
    }

    setIsSubmitting(true);
    setMintedResult(null);

    const animalKey = getAnimalKey(shelterAddr);
    const animalName = selectedAnimal?.name || '自訂受助專戶';
    const targetMeals =
      animalKey === 'cat' ? catMeals : animalKey === 'dog' ? dogMeals : 0;
    const previewImage = getAnimalImageUrl(animalKey);

    try {
      setStatus(`正在將「${animalName}」專屬憑證圖片打包上傳至 Pinata IPFS...`);
      const initialMetadataUri = await buildAnimalInitialMetadataUri({
        animalKey,
        animalName,
        feedKg,
        meals: targetMeals,
      });

      setStatus('請在 MetaMask 確認捐款交易...');
      const txHash = await writeContractAsync({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: 'donate',
        args: [shelterAddr, initialMetadataUri],
        value: parseEther(amountEth),
      });

      setStatus('等待 Sepolia 區塊確認中...');
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

      if (receipt.status !== 'success') {
        throw new Error('鏈上交易執行失敗（Reverted），資金未被扣除。');
      }

      const latestId = await publicClient.readContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: 'donationCount',
      });

      const tokenIdStr = latestId.toString();
      const donorLower = address.toLowerCase();

      // 寫入 donations 表（含自動重試一次與錯誤檢查，避免靜默漏單）
      const donationPayload = {
        onchain_donation_id: Number(tokenIdStr),
        donor_wallet: donorLower,
        shelter_wallet: shelterAddr.toLowerCase(),
        amount_eth: parsedEth,
        status: 'Locked',
        ipfs_proof_uri: initialMetadataUri,
        tx_hash: txHash,
      };

      let { error: donationInsertErr } = await supabase
        .from('donations')
        .insert(donationPayload);

      if (donationInsertErr) {
        const retry = await supabase.from('donations').insert(donationPayload);
        donationInsertErr = retry.error;
      }

      const { data: existing } = await supabase
        .from('donors')
        .select('*')
        .eq('wallet_address', donorLower)
        .maybeSingle();

      const earnedPoints = Math.floor(parsedEth * 10000);
      if (existing) {
        await supabase
          .from('donors')
          .update({
            email: email.trim() || existing.email,
            donation_count: existing.donation_count + 1,
            total_donated_eth: Number(
              (Number(existing.total_donated_eth || 0) + parsedEth).toFixed(6)
            ),
            paw_points: existing.paw_points + earnedPoints,
            last_donated_at: new Date().toISOString(),
          })
          .eq('wallet_address', donorLower);
      } else {
        await supabase.from('donors').insert({
          wallet_address: donorLower,
          nickname: `愛心捐贈者 ${donorLower.slice(0, 6)}`,
          email: email.trim() || null,
          donation_count: 1,
          total_donated_eth: parsedEth,
          paw_points: earnedPoints,
          last_donated_at: new Date().toISOString(),
        });
      }

      setMintedResult({
        tokenId: tokenIdStr,
        animalKey,
        animalName,
        previewImage,
        feedKg,
        meals: targetMeals,
        amountEth: parsedEth,
        earnedPoints,
        txHash,
      });
      setWallRefreshKey((k) => k + 1);

      if (donationInsertErr) {
        console.error('寫入 donations 失敗:', donationInsertErr);
        setStatus(
          `鏈上捐款已成功（憑證 #${tokenIdStr}），但同步至資料庫時發生錯誤：${donationInsertErr.message}。請由管理員至 /crm 點擊「同步鏈上最新狀態」自動補齊。`
        );
      } else {
        setStatus('');
      }
    } catch (err) {
      setStatus(`交易失敗：${err.shortMessage || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const receiptTheme = mintedResult
    ? ANIMAL_THEMES[mintedResult.animalKey] || ANIMAL_THEMES.custom
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-8 py-4">
      <div className="max-w-xl mx-auto bg-white p-6 rounded-2xl border space-y-5 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-emerald-700">透明愛心捐款託管（Sepolia）</h1>
          <p className="text-xs text-slate-500">
            不熟悉虛擬貨幣也沒關係，直接挑選想贊助的動物與飼料重量，系統會自動換算對應的 Sepolia ETH 並鑄造該動物專屬 SBT 憑證。
          </p>
        </div>

        {!isConnected ? (
          <p className="text-center py-6 text-sm text-slate-600 bg-slate-50 rounded-xl">
            請先點擊右上角「連接 MetaMask」（切換至 Sepolia 測試網）
          </p>
        ) : (
          <>
            {/* 1. 選擇受助動物專戶 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">1. 選擇要捐助的動物專戶</label>
                {selectedMode === 'preset' && selectedAnimal && !isSelfDonation && (
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    ✓ 已選擇專戶錢包
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {animals.map((animal) => {
                  const key = getAnimalKey(animal.wallet_address);
                  const theme = ANIMAL_THEMES[key] || ANIMAL_THEMES.custom;
                  const isSelfCard = Boolean(
                    address &&
                      animal.wallet_address.toLowerCase() === address.toLowerCase()
                  );
                  const isSelected =
                    !isSelfCard &&
                    selectedMode === 'preset' &&
                    shelterAddr.toLowerCase() === animal.wallet_address.toLowerCase();

                  return (
                    <button
                      key={animal.wallet_address}
                      type="button"
                      disabled={isSelfCard}
                      onClick={() => {
                        if (isSelfCard) return;
                        setSelectedMode('preset');
                        setShelterAddr(animal.wallet_address);
                      }}
                      className={`text-left p-3 rounded-xl border transition-all ${
                        isSelfCard
                          ? 'border-slate-200 bg-slate-100/80 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? theme.selectActiveCls
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="font-bold text-sm text-slate-900">
                          {theme.emoji} {animal.name}
                        </div>
                        {isSelfCard && (
                          <span className="shrink-0 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                            目前帳號・不可自捐
                          </span>
                        )}
                      </div>
                      {animal.location && (
                        <div className="text-xs text-slate-500 mt-0.5">{animal.location}</div>
                      )}
                      <div className="text-[11px] font-mono text-slate-500 mt-1.5">
                        {animal.wallet_address.slice(0, 8)}...{animal.wallet_address.slice(-6)}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (selectedMode === 'custom') {
                    const firstValid = animals.find(
                      (a) => !address || a.wallet_address.toLowerCase() !== address.toLowerCase()
                    );
                    setSelectedMode('preset');
                    setShelterAddr(firstValid?.wallet_address || '');
                  } else {
                    setSelectedMode('custom');
                    setShelterAddr('');
                  }
                }}
                className="text-xs text-slate-500 underline hover:text-emerald-700"
              >
                {selectedMode === 'custom'
                  ? '返回選擇預設動物專戶'
                  : '或手動輸入其他收款錢包地址'}
              </button>

              {selectedMode === 'custom' && (
                <div className="space-y-1.5">
                  <input
                    className={`w-full border rounded-lg p-2.5 text-sm font-mono ${
                      isSelfDonation ? 'border-rose-400 bg-rose-50/50' : ''
                    }`}
                    placeholder="貼上收款錢包地址 (0x...)"
                    value={shelterAddr}
                    onChange={(e) => setShelterAddr(e.target.value.trim())}
                  />
                  {isSelfDonation && (
                    <p className="text-xs font-bold text-rose-600">
                      自己的帳號不能捐贈給自己，請改輸入其他收款錢包地址。
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 2. 直覺飼料重量按鈕 + ETH 手動輸入 */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  2. 快速選擇飼料份量（或自訂 Sepolia ETH）
                </label>
                <span className="text-[11px] text-slate-500">
                  0.001 ETH = 1 kg 飼料（≈ NT$100）
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FEED_PRESETS.map((preset) => {
                  const isActive = parsedEth > 0 && Math.abs(parsedEth - Number(preset.eth)) < 1e-9;
                  const presetGrams = preset.kg * 1000;
                  const presetCatMeals = Math.floor(presetGrams / CAT_MEAL_GRAMS);
                  const presetDogMeals = Math.floor(presetGrams / DOG_MEAL_GRAMS);

                  return (
                    <button
                      key={preset.eth}
                      type="button"
                      onClick={() => setAmountEth(preset.eth)}
                      className={`relative text-left p-2.5 rounded-xl border transition-all ${
                        isActive
                          ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                          : 'border-slate-200 bg-white hover:border-emerald-300'
                      }`}
                    >
                      {preset.recommended && (
                        <span className="absolute -top-2 right-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-sm">
                          推薦
                        </span>
                      )}
                      <div className="font-bold text-sm text-slate-900">{preset.kg} kg 飼料</div>
                      <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                        {activePetType === 'cat'
                          ? `小貓約 ${presetCatMeals} 餐`
                          : activePetType === 'dog'
                          ? `小狗約 ${presetDogMeals} 餐`
                          : `${preset.title} · NT$${preset.ntd}`}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-1">
                        {preset.eth} ETH
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">
                  實際捐款金額（Sepolia ETH）
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.0005"
                    min="0.0001"
                    className="w-full border rounded-lg p-2.5 pr-24 text-sm font-mono"
                    placeholder="例如：0.005"
                    value={amountEth}
                    onChange={(e) => setAmountEth(e.target.value)}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    Sepolia ETH
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50/80 border border-amber-200 p-3.5 space-y-1.5">
                <div className="text-xs font-bold text-amber-950">
                  目前輸入{' '}
                  <span className="font-mono text-emerald-700">{parsedEth || 0} ETH</span> ≈{' '}
                  <span className="text-base text-emerald-700">{feedKg.toFixed(2)} kg</span> 飼料
                  <span className="font-normal text-amber-800 ml-1">
                    （約 NT${approxNtd.toLocaleString()}）
                  </span>
                </div>
                <div className="text-xs text-amber-900">
                  可供{' '}
                  <strong className={activePetType === 'cat' ? 'text-orange-700 underline' : ''}>
                    小貓吃 {catMeals.toLocaleString()} 餐
                  </strong>
                  （40g/餐） ／{' '}
                  <strong className={activePetType === 'dog' ? 'text-sky-700 underline' : ''}>
                    小狗吃 {dogMeals.toLocaleString()} 餐
                  </strong>
                  （150g/餐）
                </div>
                <div className="text-[11px] text-amber-800/90 pt-1 border-t border-amber-200/70">
                  預估獲得 <strong>{estimatedPoints.toLocaleString()} PAW</strong> 積分（98%
                  直撥指定動物專戶，2% 平台維運）
                </div>
              </div>
            </div>

            {/* 3. 通知 Email */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                3. 送達與撥款通知 Email（選填）
              </label>
              <input
                type="email"
                className="w-full border rounded-lg p-2.5 text-sm"
                placeholder="撥款後自動寄送簽收照與 Etherscan 證明"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {/* SBT 不可轉讓憑證說明 */}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-white text-[10px]">
                  SBT 不可轉讓
                </span>
                <span>公益捐贈動態 NFT 憑證機制</span>
              </div>
              <p className="leading-relaxed">
                捐款鑄造的憑證為<strong>靈魂綁定代幣（SBT，僅綁定捐贈者錢包、不可轉讓買賣）</strong>
                ，並會依選擇的毛孩鑄造專屬初始圖面；累積的 PAW 積分可於「公益 CRM」兌換
                <strong>可自由轉讓贈送親友</strong>的合作商家優惠券 NFT。
              </p>
            </div>

            <button
              type="button"
              disabled={isSubmitting || !isAddress(shelterAddr) || parsedEth <= 0 || isSelfDonation}
              onClick={handleDonate}
              className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {isSelfDonation
                ? '無法捐助給目前連線的自己帳號'
                : isSubmitting
                ? '區塊鏈確認中...'
                : `確認捐助 ${feedKg.toFixed(2)} kg 飼料（${parsedEth || 0} ETH）並鑄造 SBT 憑證`}
            </button>

            {/* 交易進行中或錯誤提示 */}
            {status && (
              <div className="text-sm text-slate-700 bg-slate-50 border border-slate-200 p-3 rounded-lg">
                {status}
              </div>
            )}

            {/* 捐贈完成：依動物呈現個別專屬樣式與專屬圖片的回饋卡 */}
            {mintedResult && receiptTheme && (
              <div className={`rounded-2xl border-2 p-5 space-y-3.5 shadow-sm ${receiptTheme.cardCls}`}>
                <div className="flex items-start gap-3.5">
                  {mintedResult.previewImage && (
                    <img
                      src={mintedResult.previewImage}
                      alt={mintedResult.animalName}
                      className={`w-20 h-20 rounded-xl object-cover border-2 shadow-sm shrink-0 bg-white ${receiptTheme.imgRingCls}`}
                    />
                  )}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${receiptTheme.badgeCls}`}
                      >
                        <span>{receiptTheme.emoji}</span>
                        <span>{receiptTheme.badge}</span>
                      </span>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-white/90 border text-slate-700 shrink-0">
                        SBT #{mintedResult.tokenId}
                      </span>
                    </div>
                    <h2 className={`text-base font-bold pt-0.5 ${receiptTheme.titleCls}`}>
                      {receiptTheme.headline}
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {receiptTheme.subtext}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className={`rounded-xl border p-2.5 ${receiptTheme.statBoxCls}`}>
                    <div className="text-[11px] text-slate-500">捐助飼料</div>
                    <div className={`text-sm font-black ${receiptTheme.accentCls}`}>
                      {mintedResult.feedKg.toFixed(2)} kg
                    </div>
                  </div>
                  <div className={`rounded-xl border p-2.5 ${receiptTheme.statBoxCls}`}>
                    <div className="text-[11px] text-slate-500">
                      {mintedResult.meals > 0 ? '溫飽餐數' : '捐款金額'}
                    </div>
                    <div className={`text-sm font-black ${receiptTheme.accentCls}`}>
                      {mintedResult.meals > 0
                        ? `約 ${mintedResult.meals} 餐`
                        : `${mintedResult.amountEth} ETH`}
                    </div>
                  </div>
                  <div className={`rounded-xl border p-2.5 ${receiptTheme.statBoxCls}`}>
                    <div className="text-[11px] text-slate-500">獲得積分</div>
                    <div className={`text-sm font-black ${receiptTheme.accentCls}`}>
                      +{mintedResult.earnedPoints} PAW
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <a
                    href={`${ETHERSCAN_BASE_URL}/tx/${mintedResult.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className={`block w-full py-2.5 px-4 rounded-xl text-xs font-bold text-center transition-colors ${receiptTheme.btnCls}`}
                  >
                    前往 Sepolia Etherscan 查帳 ↗
                  </a>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* 網頁內建動態 NFT 憑證牆 */}
      <NftCertificateWall refreshKey={wallRefreshKey} />
    </div>
  );
}