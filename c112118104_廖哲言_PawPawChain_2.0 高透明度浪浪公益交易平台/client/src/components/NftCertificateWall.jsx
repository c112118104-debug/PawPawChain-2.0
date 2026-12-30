import { useCallback, useEffect, useState } from 'react';
import { useAccount, usePublicClient } from 'wagmi';
import { formatEther } from 'viem';
import {
  ETHERSCAN_BASE_URL,
  PAWPAW_ABI,
  PAWPAW_CONTRACT_ADDRESS,
  STATUS_MAP,
} from '../constants/pawpaw';
import { resolveMetadataFromUri } from '../lib/pinata';

const STATUS_BADGE = {
  Locked: { text: '託管中', cls: 'bg-amber-100 text-amber-800' },
  ProofSubmitted: { text: '已簽收・待撥款', cls: 'bg-sky-100 text-sky-800' },
  Released: { text: '已撥款結案', cls: 'bg-emerald-100 text-emerald-800' },
  Refunded: { text: '已全額退款', cls: 'bg-rose-100 text-rose-700' },
};

export default function NftCertificateWall({ refreshKey = 0 }) {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const [items, setItems] = useState([]);
  const [onlyMine, setOnlyMine] = useState(true);
  const [loading, setLoading] = useState(false);

  const loadCertificates = useCallback(async () => {
    if (!publicClient || !PAWPAW_CONTRACT_ADDRESS) return;
    setLoading(true);
    try {
      const count = await publicClient.readContract({
        address: PAWPAW_CONTRACT_ADDRESS,
        abi: PAWPAW_ABI,
        functionName: 'donationCount',
      });

      const total = Number(count);
      const ids = Array.from({ length: total }, (_, i) => total - i); // 新到舊

      const loaded = await Promise.all(
        ids.map(async (id) => {
          try {
            const donationData = await publicClient.readContract({
              address: PAWPAW_CONTRACT_ADDRESS,
              abi: PAWPAW_ABI,
              functionName: 'donations',
              args: [BigInt(id)],
            });

            const [donor, shelter, amount, statusNum] = donationData;
            const status = STATUS_MAP[Number(statusNum)] || 'Unknown';

            // 已全額退款（Refunded）或無效紀錄直接移除，不再顯示於憑證牆
            if (amount === 0n || Number(statusNum) === 3 || status === 'Refunded') {
              return null;
            }

            const tokenUri = await publicClient.readContract({
              address: PAWPAW_CONTRACT_ADDRESS,
              abi: PAWPAW_ABI,
              functionName: 'tokenURI',
              args: [BigInt(id)],
            });

            let meta = null;
            try {
              meta = await resolveMetadataFromUri(tokenUri);
            } catch {
              meta = null;
            }

            return {
              id,
              donor,
              shelter,
              amountEth: formatEther(amount),
              status,
              tokenUri,
              name: meta?.name || `PawPawChain 憑證 #${id}`,
              description: meta?.description || '',
              image: meta?.image || '',
            };
          } catch {
            // 若憑證已銷毀（_burn）或單筆讀取失敗，略過不影響其餘卡片
            return null;
          }
        })
      );

      setItems(loaded.filter(Boolean));
    } catch (err) {
      console.error('載入鏈上 NFT 憑證牆失敗:', err);
    } finally {
      setLoading(false);
    }
  }, [publicClient]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates, refreshKey]);

  const displayed =
    onlyMine && address
      ? items.filter((item) => item.donor.toLowerCase() === address.toLowerCase())
      : items;

  return (
    <section className="bg-white rounded-2xl border p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">鏈上動態 NFT 憑證牆（即時讀取 Sepolia）</h2>
          <p className="text-xs text-slate-500">直接讀取智能合約 tokenURI，簽收後無需等待 MetaMask 快取即可即時變圖</p>
        </div>
        <div className="flex items-center gap-2">
          {address && (
            <button
              type="button"
              onClick={() => setOnlyMine((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                onlyMine
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {onlyMine ? '顯示：我的憑證' : '顯示：全部憑證'}
            </button>
          )}
          <button
            type="button"
            onClick={loadCertificates}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50"
          >
            {loading ? '同步鏈上中...' : '重新整理憑證'}
          </button>
        </div>
      </div>

      {displayed.length === 0 ? (
        <p className="text-sm text-slate-400 text-center py-8">
          {loading ? '正在從 Sepolia 區塊鏈讀取 NFT Metadata...' : '目前尚無符合條件的憑證紀錄'}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayed.map((item) => {
            const badge = STATUS_BADGE[item.status] || { text: item.status, cls: 'bg-slate-100 text-slate-700' };
            return (
              <div key={item.id} className="border rounded-xl overflow-hidden flex flex-col bg-stone-50/40">
                <div className="aspect-square bg-slate-100 relative overflow-hidden">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                      無圖片預覽
                    </div>
                  )}
                  <span className={`absolute top-2 right-2 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${badge.cls}`}>
                    {badge.text}
                  </span>
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-xs font-bold bg-black/60 text-white">
                    #{item.id}
                  </span>
                </div>
                <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-bold text-sm text-slate-900 line-clamp-1">{item.name}</div>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{item.description}</p>
                  </div>
                  <div className="pt-2 border-t text-xs text-slate-500 space-y-1">
                    <div className="flex justify-between">
                      <span>捐贈金額</span>
                      <span className="font-bold text-emerald-700">{item.amountEth} ETH</span>
                    </div>
                    <div className="flex justify-between">
                      <span>捐贈者</span>
                      <span className="font-mono">{item.donor.slice(0, 6)}...{item.donor.slice(-4)}</span>
                    </div>
                    <a
                      href={`${ETHERSCAN_BASE_URL}/token/${PAWPAW_CONTRACT_ADDRESS}?a=${item.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="block text-center mt-2 py-1.5 rounded-lg bg-white border text-emerald-700 font-medium hover:bg-emerald-50"
                    >
                      在 Sepolia Etherscan 驗證 NFT ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}