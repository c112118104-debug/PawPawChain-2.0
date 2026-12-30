import { useCallback, useEffect, useState } from 'react';
import { useAccount, usePublicClient, useWriteContract } from 'wagmi';
import {
  ETHERSCAN_BASE_URL,
  PAWPAW_ABI,
  PAWPAW_CONTRACT_ADDRESS,
  STATUS_MAP,
} from '../constants/pawpaw';
import { supabase } from '../lib/supabase';

const PINATA_JWT = import.meta.env.VITE_PINATA_JWT || '';
const PINATA_GATEWAY = (
  import.meta.env.VITE_PINATA_GATEWAY || 'https://gateway.pinata.cloud/ipfs'
).replace(/\/$/, '');

const ETH_TO_FEED_KG = 1000;
const CAT_WALLET = '0xfeac2c0b00ac1e94cbc34987dc1c174699a6d04f';
const DOG_WALLET = '0xa879a84a5d28369cf264bfbf9244e2ff66715b8c';
const CAT_MEAL_GRAMS = 40;
const DOG_MEAL_GRAMS = 150;
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

const DEFAULT_ANIMAL_NAMES = {
  [CAT_WALLET]: '🐱 動物 1（小貓專戶）',
  [DOG_WALLET]: '🐶 動物 2（小狗專戶）',
};

// 自動對應合約中上傳簽收證明的函式名稱（預設為 submitProof）
const SUBMIT_PROOF_FN =
  (Array.isArray(PAWPAW_ABI)
    ? PAWPAW_ABI.find(
        (item) =>
          item.type === 'function' &&
          ['submitProof', 'uploadProof', 'submitDeliveryProof', 'confirmDelivery'].includes(
            item.name
          )
      )?.name
    : '') || 'submitProof';

function normalizeAddr(addr) {
  return String(addr || '').trim().toLowerCase();
}

function shortenWallet(addr) {
  if (!addr) return '—';
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function formatFeedKg(eth) {
  const kg = Number(eth || 0) * ETH_TO_FEED_KG;
  if (!Number.isFinite(kg) || kg <= 0) return '0';
  return Number(kg.toFixed(2)).toString();
}

function getMealText(eth, wallet) {
  const grams = Math.round(Number(eth || 0) * ETH_TO_FEED_KG * 1000);
  if (grams <= 0 || !wallet) return '';
  const lower = normalizeAddr(wallet);
  if (lower === CAT_WALLET) return `約 ${Math.floor(grams / CAT_MEAL_GRAMS).toLocaleString()} 餐`;
  if (lower === DOG_WALLET) return `約 ${Math.floor(grams / DOG_MEAL_GRAMS).toLocaleString()} 餐`;
  return '';
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-TW', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

async function uploadPhotoAndMetadataToPinata({
  file,
  tokenId,
  animalName,
  feedKg,
  mealText,
  note,
}) {
  if (!PINATA_JWT) {
    throw new Error('找不到 VITE_PINATA_JWT，請確認 client/.env 已設定 Pinata API JWT。');
  }

  // 1. 上傳簽收照片檔至 Pinata
  const formData = new FormData();
  formData.append('file', file);
  formData.append(
    'pinataMetadata',
    JSON.stringify({ name: `pawpaw-proof-photo-${tokenId}-${Date.now()}` })
  );

  const fileRes = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: { Authorization: `Bearer ${PINATA_JWT}` },
    body: formData,
  });

  if (!fileRes.ok) {
    throw new Error(`簽收照片上傳 Pinata 失敗（HTTP ${fileRes.status}）`);
  }
  const fileJson = await fileRes.json();
  const imageUrl = `${PINATA_GATEWAY}/${fileJson.IpfsHash}`;

  // 2. 打包成更新後的 ERC-721 動態憑證 Metadata JSON 並上傳至 Pinata
  const description =
    note.trim() ||
    `${animalName}已完成實體飼料簽收（約 ${feedKg} kg${mealText ? `・${mealText}` : ''}），等待平台核驗撥款。`;

  const metadata = {
    name: `PawPawChain 實體簽收憑證 #${tokenId}（已簽收）`,
    description,
    image: imageUrl,
    attributes: [
      { trait_type: '受助專戶', value: animalName },
      { trait_type: '飼料重量', value: `${feedKg} kg` },
      ...(mealText ? [{ trait_type: '溫飽餐數', value: mealText }] : []),
      { trait_type: '託管狀態', value: '已簽收・待核驗 (ProofSubmitted)' },
      { trait_type: '憑證類型', value: 'SBT 不可轉讓' },
    ],
  };

  const jsonRes = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: JSON.stringify({
      pinataMetadata: { name: `pawpaw-proof-meta-${tokenId}-${Date.now()}.json` },
      pinataContent: metadata,
    }),
  });

  if (!jsonRes.ok) {
    throw new Error(`簽收 Metadata 上傳 Pinata 失敗（HTTP ${jsonRes.status}）`);
  }
  const jsonData = await jsonRes.json();
  return `${PINATA_GATEWAY}/${jsonData.IpfsHash}`;
}

export default function ShelterPage() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const [animalName, setAnimalName] = useState('');
  const [pendingList, setPendingList] = useState([]);
  const [completedList, setCompletedList] = useState([]);
  const [loadingList, setLoadingList] = useState(false);

  const [tokenId, setTokenId] = useState('');
  const [manualIdMode, setManualIdMode] = useState(false);

  const [uploadMode, setUploadMode] = useState('file'); // 'file' | 'uri'
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [manualUri, setManualUri] = useState('');
  const [note, setNote] = useState('');

  const [status, setStatus] = useState('');
  const [lastTxHash, setLastTxHash] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 圖片本地預覽釋放
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // 載入目前動物專戶名稱 + 自動撈取待簽收案件（並向鏈上驗證避免選到舊合約無效 ID）
  const loadShelterDonations = useCallback(async () => {
    if (!address) {
      setPendingList([]);
      setCompletedList([]);
      setTokenId('');
      return;
    }

    setLoadingList(true);
    const myLower = normalizeAddr(address);

    try {
      const [shelterRes, donationsRes] = await Promise.all([
        supabase.from('shelters').select('wallet_address, name'),
        supabase
          .from('donations')
          .select('*')
          .order('onchain_donation_id', { ascending: false }),
      ]);

      // 解析目前連線錢包對應的動物名稱
      const matchedShelter = (shelterRes.data || []).find(
        (s) => normalizeAddr(s.wallet_address) === myLower
      );
      setAnimalName(
        matchedShelter?.name || DEFAULT_ANIMAL_NAMES[myLower] || '動物專戶'
      );

      // 過濾出指派給目前錢包的案件
      const myDonations = (donationsRes.data || []).filter(
        (d) => normalizeAddr(d.shelter_wallet) === myLower
      );

      const lockedCandidates = myDonations.filter((d) => d.status === 'Locked');
      const doneItems = myDonations.filter(
        (d) => d.status === 'ProofSubmitted' || d.status === 'Released'
      );

      // 向 Sepolia 合約驗證每筆 Locked 案件是否真實存在於現行合約中
      let verifiedPending = lockedCandidates;
      if (publicClient && PAWPAW_CONTRACT_ADDRESS && lockedCandidates.length > 0) {
        const checked = await Promise.all(
          lockedCandidates.map(async (item) => {
            try {
              const res = await publicClient.readContract({
                address: PAWPAW_CONTRACT_ADDRESS,
                abi: PAWPAW_ABI,
                functionName: 'donations',
                args: [BigInt(item.onchain_donation_id)],
              });
              const [donorAddr, shelterOnChain, amountWei, statusNum] = res;
              const exists =
                donorAddr &&
                normalizeAddr(donorAddr) !== ZERO_ADDRESS &&
                BigInt(amountWei || 0) > 0n;
              const onchainStatus = STATUS_MAP[Number(statusNum)];
              const sameShelter = normalizeAddr(shelterOnChain) === myLower;

              if (exists && sameShelter && onchainStatus === 'Locked') {
                return item;
              }
              return null;
            } catch {
              // 單筆查詢失敗時保留於清單，由送出前 simulateContract 把關
              return item;
            }
          })
        );
        verifiedPending = checked.filter(Boolean);
      }

      setPendingList(verifiedPending);
      setCompletedList(doneItems.slice(0, 6));

      // 自動預選正確的待簽收 Token ID
      if (!manualIdMode) {
        setTokenId((prev) => {
          const stillPending = verifiedPending.some(
            (item) => String(item.onchain_donation_id) === String(prev)
          );
          if (stillPending) return prev;
          return verifiedPending.length > 0
            ? String(verifiedPending[0].onchain_donation_id)
            : '';
        });
      }
    } catch (err) {
      console.error('讀取待簽收案件失敗:', err);
    } finally {
      setLoadingList(false);
    }
  }, [address, publicClient, manualIdMode]);

  useEffect(() => {
    loadShelterDonations();
  }, [loadShelterDonations]);

  const selectedDonation = pendingList.find(
    (item) => String(item.onchain_donation_id) === String(tokenId)
  );

  const handleSubmitProof = async () => {
    const cleanId = String(tokenId || '').trim();
    if (!address || !cleanId || Number(cleanId) <= 0) {
      setStatus('請先選擇要簽收的捐贈憑證編號（Token ID）。');
      return;
    }

    if (uploadMode === 'file' && !file) {
      setStatus('請先選擇要上傳的實體飼料簽收照片。');
      return;
    }

    if (uploadMode === 'uri' && !manualUri.trim()) {
      setStatus('請先貼上有效的 IPFS Metadata JSON 網址。');
      return;
    }

    setIsSubmitting(true);
    setLastTxHash('');

    try {
      let proofUri = manualUri.trim();

      if (uploadMode === 'file') {
        setStatus(`正在將憑證 #${cleanId} 的簽收照與 Metadata 上傳至 Pinata IPFS...`);
        proofUri = await uploadPhotoAndMetadataToPinata({
          file,
          tokenId: cleanId,
          animalName,
          feedKg: selectedDonation ? formatFeedKg(selectedDonation.amount_eth) : '—',
          mealText: selectedDonation
            ? getMealText(selectedDonation.amount_eth, selectedDonation.shelter_wallet)
            : '',
          note,
        });
      }

      setStatus(`正在預檢並準備將憑證 #${cleanId} 的簽收證明寫入 Sepolia...`);
      const { request } = await publicClient.simulateContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: SUBMIT_PROOF_FN,
        args: [BigInt(cleanId), proofUri],
        account: address,
      });

      setStatus('請在 MetaMask 確認簽收上鏈交易...');
      const txHash = await writeContractAsync(request);

      setStatus(`等待 Sepolia 區塊確認憑證 #${cleanId} 更新中...`);
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
      if (receipt.status !== 'success') {
        throw new Error('鏈上交易執行失敗（Reverted），簽收狀態未更新。');
      }

      await supabase
        .from('donations')
        .update({
          status: 'ProofSubmitted',
          ipfs_proof_uri: proofUri,
        })
        .eq('onchain_donation_id', Number(cleanId));

      setLastTxHash(txHash);
      setStatus(
        `憑證 #${cleanId} 已完成簽收並更新動態 SBT 憑證！目前狀態為「待核驗」，可前往公益 CRM 進行核驗撥款。`
      );
      setFile(null);
      setManualUri('');
      setNote('');
      await loadShelterDonations();
    } catch (err) {
      setStatus(`簽收失敗：${err.shortMessage || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit =
    Boolean(tokenId) &&
    !isSubmitting &&
    (uploadMode === 'file' ? Boolean(file) : Boolean(manualUri.trim()));

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4">
      <div className="bg-white p-6 rounded-2xl border shadow-sm space-y-5">
        {/* 標題與目前動物專戶資訊 */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-emerald-700">動物專戶物資簽收與上鏈</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
                {animalName || '動物專戶'}
              </span>
              <span className="font-mono text-slate-500">{address}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={loadingList}
            onClick={loadShelterDonations}
            className="px-3 py-1.5 rounded-lg border text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 disabled:opacity-50"
          >
            {loadingList ? '掃描中...' : '重新整理待簽收'}
          </button>
        </div>

        {!isConnected ? (
          <p className="text-center py-6 text-sm text-slate-500 bg-slate-50 rounded-xl">
            請先連接動物專戶 MetaMask 錢包
          </p>
        ) : (
          <>
            {/* 1. 自動對應／選擇待簽收的 Token ID */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700">
                  1. 選擇要簽收的捐贈憑證（自動對應目前專戶）
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setManualIdMode((prev) => {
                      const next = !prev;
                      if (!next) {
                        setTokenId(
                          pendingList.length > 0
                            ? String(pendingList[0].onchain_donation_id)
                            : ''
                        );
                      }
                      return next;
                    });
                  }}
                  className="text-xs text-slate-500 underline hover:text-emerald-700"
                >
                  {manualIdMode ? '改回從待簽收清單點選' : '手動輸入 Token ID'}
                </button>
              </div>

              {!manualIdMode ? (
                loadingList && pendingList.length === 0 ? (
                  <div className="p-4 rounded-xl border bg-slate-50 text-center text-xs text-slate-500">
                    正在自動查詢屬於目前專戶且尚未簽收的 Token ID...
                  </div>
                ) : pendingList.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-1">
                    <div className="text-sm font-bold text-slate-700">
                      目前沒有待簽收的託管案件
                    </div>
                    <p className="text-xs text-slate-500">
                      此專戶目前所有鏈上善款皆已完成簽收，或尚未收到新的捐贈。
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {pendingList.map((item) => {
                      const idStr = String(item.onchain_donation_id);
                      const isSelected = String(tokenId) === idStr;
                      const feedKg = formatFeedKg(item.amount_eth);
                      const mealText = getMealText(item.amount_eth, item.shelter_wallet);

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTokenId(idStr)}
                          className={`text-left p-3.5 rounded-xl border transition-all ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-black text-base text-slate-900">
                              Token ID #{idStr}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                isSelected
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isSelected ? '✓ 已選取' : '待簽收'}
                            </span>
                          </div>
                          <div className="mt-1.5 text-xs font-bold text-amber-700">
                            ≈ {feedKg} kg 飼料{mealText ? `（${mealText}）` : ''}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                            <span className="font-mono">{item.amount_eth} ETH</span>
                            <span>{formatDateTime(item.created_at)}</span>
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono text-slate-400">
                            捐贈者：{shortenWallet(item.donor_wallet)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )
              ) : (
                <input
                  type="number"
                  min="1"
                  className="w-full border rounded-xl p-2.5 text-sm font-mono"
                  placeholder="手動輸入要簽收的 Token ID（例如：2）"
                  value={tokenId}
                  onChange={(e) => setTokenId(e.target.value)}
                />
              )}
            </div>

            {/* 2. 上傳簽收照片或手動貼上 JSON 網址 */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700">
                2. 上傳實體簽收照片與憑證證明
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setUploadMode('file')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                    uploadMode === 'file'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  直接上傳簽收照片（自動上 Pinata）
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('uri')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-colors ${
                    uploadMode === 'uri'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  手動貼上 JSON 網址
                </button>
              </div>

              {uploadMode === 'file' ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                      選擇簽收照片
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                      />
                    </label>
                    <span className="text-xs text-slate-500 truncate">
                      {file ? file.name : '未選擇任何檔案'}
                    </span>
                  </div>

                  {previewUrl && (
                    <div className="rounded-xl border overflow-hidden bg-slate-50">
                      <img
                        src={previewUrl}
                        alt="簽收照片預覽"
                        className="w-full max-h-64 object-contain"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-600">
                      簽收備註說明（選填，將同步顯示於公開透明紀錄與 NFT 說明）
                    </label>
                    <input
                      type="text"
                      className="w-full border rounded-xl p-2.5 text-sm"
                      placeholder="例如：已收到愛心飼料並完成入庫，毛孩享用中！"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>
              ) : (
                <input
                  type="url"
                  className="w-full border rounded-xl p-2.5 text-sm font-mono"
                  placeholder="貼上 Pinata Metadata JSON 網址 (https://...)"
                  value={manualUri}
                  onChange={(e) => setManualUri(e.target.value)}
                />
              )}
            </div>

            {/* 送出按鈕 */}
            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleSubmitProof}
              className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 disabled:bg-emerald-700/40 disabled:cursor-not-allowed shadow-sm"
            >
              {isSubmitting
                ? '簽收證明上鏈處理中...'
                : tokenId
                ? `上傳憑證 #${tokenId} 簽收證明並更新 NFT`
                : '目前無可簽收之憑證編號'}
            </button>

            {/* 狀態與交易連結提示 */}
            {status && (
              <div className="text-sm text-slate-700 bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-1.5">
                <div>{status}</div>
                {lastTxHash && (
                  <a
                    href={`${ETHERSCAN_BASE_URL}/tx/${lastTxHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-xs font-bold text-emerald-700 underline"
                  >
                    前往 Sepolia Etherscan 查看簽收交易 ↗
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* 近期已完成簽收紀錄 */}
      {completedList.length > 0 && (
        <section className="bg-white rounded-2xl border p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-slate-800">本專戶近期已簽收紀錄</h2>
          <div className="divide-y text-xs">
            {completedList.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-900">
                    #{item.onchain_donation_id}
                  </span>
                  <span className="font-semibold text-amber-700">
                    {formatFeedKg(item.amount_eth)} kg 飼料
                  </span>
                  <span className="text-slate-400">({item.amount_eth} ETH)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full font-bold ${
                      item.status === 'Released'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    {item.status === 'Released' ? '已核驗撥款' : '已簽收・待核驗'}
                  </span>
                  {item.tx_hash && (
                    <a
                      href={`${ETHERSCAN_BASE_URL}/tx/${item.tx_hash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-700 underline font-medium"
                    >
                      Etherscan ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}