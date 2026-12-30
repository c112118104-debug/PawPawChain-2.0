import { useEffect, useState } from 'react';
import { useAccount, usePublicClient, useWriteContract } from 'wagmi';
import { formatEther } from 'viem';
import {
  ETHERSCAN_BASE_URL,
  PAWPAW_ABI,
  PAWPAW_CONTRACT_ADDRESS,
  STATUS_MAP,
} from '../constants/pawpaw';
import { supabase } from '../lib/supabase';
import { isPinataConfigured, uploadProofImageAndMetadata } from '../lib/pinata';

const ANIMAL_NAME_MAP = {
  '0xfeac2c0b00ac1e94cbc34987dc1c174699a6d04f': '（小貓專戶）',
  '0xa879a84a5d28369cf264bfbf9244e2ff66715b8c': '（小狗專戶）',
};

function getAnimalLabel(addr) {
  if (!addr) return '';
  return ANIMAL_NAME_MAP[addr.toLowerCase()] || `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function ShelterPage() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();

  const [pendingList, setPendingList] = useState([]);
  const [donationId, setDonationId] = useState('');
  const [onchainInfo, setOnchainInfo] = useState(null);
  const [inspectError, setInspectError] = useState('');

  const [uploadMode, setUploadMode] = useState(isPinataConfigured() ? 'file' : 'url');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [manualUri, setManualUri] = useState('');

  const [status, setStatus] = useState('');
  const [lastTxHash, setLastTxHash] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 1. 自動撈取目前連線這隻動物專戶「待簽收（Locked）」的案件清單
  useEffect(() => {
    let active = true;
    const fetchPendingDonations = async () => {
      if (!address) {
        setPendingList([]);
        return;
      }
      try {
        const { data } = await supabase
          .from('donations')
          .select('id, onchain_donation_id, amount_eth, status, created_at')
          .eq('shelter_wallet', address.toLowerCase())
          .eq('status', 'Locked')
          .order('onchain_donation_id', { ascending: false });

        if (!active) return;
        const rows = Array.isArray(data) ? data : [];
        setPendingList(rows);

        // 自動帶入最新一筆待簽收憑證編號
        if (rows.length > 0 && rows[0].onchain_donation_id) {
          setDonationId(String(rows[0].onchain_donation_id));
        }
      } catch (err) {
        console.warn('讀取待簽收清單失敗:', err);
      }
    };

    fetchPendingDonations();
    return () => {
      active = false;
    };
  }, [address]);

  // 2. 即時查詢鏈上 donations(uint256) 4 個欄位：donor, shelter, amount, status
  useEffect(() => {
    let active = true;
    const inspectDonation = async () => {
      const cleaned = String(donationId).trim();
      if (!publicClient || !/^\d+$/.test(cleaned) || Number(cleaned) <= 0) {
        setOnchainInfo(null);
        setInspectError('');
        return;
      }

      try {
        const res = await publicClient.readContract({
          address: PAWPAW_CONTRACT_ADDRESS,
          abi: PAWPAW_ABI,
          functionName: 'donations',
          args: [BigInt(cleaned)],
        });

        if (!active) return;

        // 對齊合約 struct Donation { donor, shelter, amount, status }（4 個欄位）
        const [donor, shelter, amount, statusNum] = res;
        setInspectError('');

        if (amount === 0n) {
          setOnchainInfo({ exists: false });
        } else {
          setOnchainInfo({
            exists: true,
            donor,
            shelter,
            amountEth: formatEther(amount),
            status: STATUS_MAP[Number(statusNum)] || `Unknown(${statusNum})`,
          });
        }
      } catch (err) {
        console.error('讀取鏈上憑證失敗:', err);
        if (active) {
          setOnchainInfo(null);
          setInspectError(
            `讀取鏈上憑證 #${cleaned} 失敗：${err.shortMessage || err.message}（請確認 pawpaw.js 的 donations ABI 為 4 個欄位）`
          );
        }
      }
    };

    inspectDonation();
    return () => {
      active = false;
    };
  }, [publicClient, donationId]);

  const isAssignedShelter =
    Boolean(onchainInfo?.exists && address) &&
    onchainInfo.shelter.toLowerCase() === address.toLowerCase();

  const canSubmit =
    Boolean(onchainInfo?.exists) &&
    onchainInfo.status === 'Locked' &&
    isAssignedShelter &&
    (uploadMode === 'file' ? Boolean(photoFile) : Boolean(manualUri.trim()));

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmitProof = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setLastTxHash('');

    try {
      let finalUri = manualUri.trim();

      if (uploadMode === 'file') {
        setStatus('正在將實體簽收照片與 Metadata 自動上傳至 Pinata IPFS...');
        const { metadataUrl } = await uploadProofImageAndMetadata(photoFile, donationId);
        finalUri = metadataUrl;
      }

      // 3. 送出前先執行鏈上模擬預檢，失敗時直接顯示合約真實 revert 原因
      setStatus('正在向智能合約預檢簽收權限與狀態...');
      const { request } = await publicClient.simulateContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: 'submitProof',
        args: [BigInt(donationId), finalUri],
        account: address,
      });

      setStatus('請在 MetaMask 確認簽收上鏈交易...');
      const txHash = await writeContractAsync(request);

      setLastTxHash(txHash);
      setStatus('等待 Sepolia 區塊確認中...');
      const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });

      if (receipt.status !== 'success') {
        throw new Error('鏈上交易執行失敗（Reverted）。');
      }

      await supabase
        .from('donations')
        .update({ status: 'ProofSubmitted', ipfs_proof_uri: finalUri })
        .eq('onchain_donation_id', Number(donationId));

      setOnchainInfo((prev) => (prev ? { ...prev, status: 'ProofSubmitted' } : prev));
      setPendingList((prev) =>
        prev.filter((item) => Number(item.onchain_donation_id) !== Number(donationId))
      );
      setPhotoFile(null);
      setPhotoPreview('');
      setManualUri('');
      setStatus(
        `憑證 #${donationId} 簽收照已上鏈！動態 NFT 已更新，請通知管理員前往 CRM 核驗撥款。`
      );
    } catch (err) {
      setStatus(`上傳失敗：${err.shortMessage || err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isConnected) {
    return (
      <p className="text-center py-10 text-sm text-slate-600">
        請先連接動物專戶錢包（Sepolia）
      </p>
    );
  }

  return (
    <div className="max-w-lg mx-auto bg-white p-6 rounded-2xl border space-y-4 shadow-sm my-4">
      <div>
        <h1 className="text-xl font-bold text-emerald-700">動物專戶物資簽收與上鏈</h1>
        <p className="text-xs text-slate-500 mt-1">
          目前身分：<strong>{getAnimalLabel(address)}</strong>
          <span className="font-mono ml-2">({address.slice(0, 6)}...{address.slice(-4)})</span>
        </p>
      </div>

      {/* 本專戶待簽收案件快速點選 */}
      {pendingList.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-bold text-slate-700">本專戶待簽收案件（點選自動帶入）</p>
          <div className="flex flex-wrap gap-2">
            {pendingList.map((item) => {
              const idStr = String(item.onchain_donation_id);
              const active = donationId === idStr;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDonationId(idStr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  憑證 #{idStr}（{Number(item.amount_eth || 0).toFixed(4)} ETH）
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1">
        <label className="text-xs font-bold text-slate-700">捐贈憑證編號（Token ID）</label>
        <input
          type="number"
          min="1"
          className="w-full border rounded-lg p-2.5 text-sm"
          placeholder="請輸入憑證編號，例如: 8"
          value={donationId}
          onChange={(e) => setDonationId(e.target.value)}
        />
      </div>

      {inspectError && (
        <div className="p-3 rounded-xl text-xs bg-rose-50 border border-rose-200 text-rose-700">
          {inspectError}
        </div>
      )}

      {/* 鏈上身分與狀態即時檢核卡片 */}
      {onchainInfo && (
        <div
          className={`p-3 rounded-xl text-xs space-y-1 border ${
            !onchainInfo.exists
              ? 'bg-slate-50 border-slate-200 text-slate-600'
              : onchainInfo.status !== 'Locked'
              ? 'bg-sky-50 border-sky-200 text-sky-800'
              : isAssignedShelter
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          {!onchainInfo.exists ? (
            <p className="font-bold">查無憑證 #{donationId} 的鏈上紀錄</p>
          ) : (
            <>
              <div className="flex justify-between">
                <span>
                  鏈上狀態：<strong>{onchainInfo.status}</strong>
                </span>
                <span>
                  金額：<strong>{onchainInfo.amountEth} ETH</strong>
                </span>
              </div>
              <div>
                指定受助專戶：<strong>{getAnimalLabel(onchainInfo.shelter)}</strong>
              </div>
              <div className="font-mono break-all text-[11px] opacity-80">
                {onchainInfo.shelter}
              </div>
              {onchainInfo.status !== 'Locked' ? (
                <p className="font-bold pt-1">此案件已非 Locked 狀態，無需重複簽收。</p>
              ) : !isAssignedShelter ? (
                <p className="font-bold pt-1 text-rose-700">
                  ✕ 錢包不符！此憑證屬於「{getAnimalLabel(onchainInfo.shelter)}」，請切換 MetaMask 帳號後再簽收。
                </p>
              ) : (
                <p className="font-bold pt-1">✓ 錢包身分相符，可以上傳簽收照。</p>
              )}
            </>
          )}
        </div>
      )}

      {/* 上傳模式切換 */}
      <div className="flex gap-2 text-xs">
        <button
          type="button"
          onClick={() => setUploadMode('file')}
          className={`flex-1 py-2 rounded-lg font-bold border ${
            uploadMode === 'file'
              ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
              : 'bg-white text-slate-600'
          }`}
        >
          直接上傳簽收照片（自動上 Pinata）
        </button>
        <button
          type="button"
          onClick={() => setUploadMode('url')}
          className={`flex-1 py-2 rounded-lg font-bold border ${
            uploadMode === 'url'
              ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
              : 'bg-white text-slate-600'
          }`}
        >
          手動貼上 JSON 網址
        </button>
      </div>

      {uploadMode === 'file' ? (
        <div className="space-y-2">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full text-xs file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-bold hover:file:bg-emerald-100"
          />
          {photoPreview && (
            <img
              src={photoPreview}
              alt="簽收照預覽"
              className="w-full max-h-56 object-cover rounded-xl border"
            />
          )}
          {!isPinataConfigured() && (
            <p className="text-xs text-rose-600">
              尚未設定 VITE_PINATA_JWT，請先於 client/.env 補上或改用「手動貼上 JSON 網址」。
            </p>
          )}
        </div>
      ) : (
        <input
          className="w-full border rounded-lg p-2.5 text-sm"
          placeholder="Pinata 最終簽收 JSON 網址 (https://...)"
          value={manualUri}
          onChange={(e) => setManualUri(e.target.value)}
        />
      )}

      <button
        type="button"
        disabled={!canSubmit || isSubmitting}
        onClick={handleSubmitProof}
        className="w-full bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
      >
        {isSubmitting ? '處理與上鏈中...' : '上傳簽收證明並更新 NFT 憑證'}
      </button>

      {status && (
        <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg space-y-1.5">
          <p>{status}</p>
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
    </div>
  );
}