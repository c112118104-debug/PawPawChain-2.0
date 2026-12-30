import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  FileText,
  Hash,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  ETHERSCAN_BASE_URL,
  PAWPAW_CONTRACT_ADDRESS,
} from '../constants/pawpaw';
import { supabase } from '../lib/supabase';
import { resolveMetadataFromUri } from '../lib/pinata';

// 飼料換算基準：0.001 Sepolia ETH = 1 kg 飼料
const ETH_TO_FEED_KG = 1000;

const CAT_WALLET = '0xfeac2c0b00ac1e94cbc34987dc1c174699a6d04f';
const DOG_WALLET = '0xa879a84a5d28369cf264bfbf9244e2ff66715b8c';
const CAT_MEAL_GRAMS = 40;
const DOG_MEAL_GRAMS = 150;

// 託管中預設動物圖片
const CAT_IMAGE_URL =
  import.meta.env.VITE_INITIAL_IMAGE_CAT ||
  'https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeigru6gdvxn52m4qhjuisekakwwhkk7lm5oecg4rksrzr5ygdmtlca';
const DOG_IMAGE_URL =
  import.meta.env.VITE_INITIAL_IMAGE_DOG ||
  'https://gray-biological-kangaroo-828.mypinata.cloud/ipfs/bafybeiekr7yzsa72esycanaqdb37jt66zm35ubgojlnpyucpz6lqmzldci';

// ★ 【可修改】各動物專戶「退款結案」對應圖片（貼上 Pinata 網址，或在 client/.env 設定）
// 若暫時留空，畫面會自動以該動物圖片套用灰階＋已退款標記呈現
const CAT_REFUND_IMAGE_URL =
  import.meta.env.VITE_REFUND_IMAGE_CAT || '';
const DOG_REFUND_IMAGE_URL =
  import.meta.env.VITE_REFUND_IMAGE_DOG || '';

const DEFAULT_ANIMALS = [
  {
    wallet_address: '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F',
    name: '動物 1（小貓專戶）',
  },
  {
    wallet_address: '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c',
    name: '動物 2（小狗專戶）',
  },
];

const STATUS_META = {
  Locked: {
    label: '託管中',
    badgeCls: 'bg-amber-100 text-amber-800 border border-amber-200',
    stepIndex: 2,
  },
  ProofSubmitted: {
    label: '已簽收・待核驗',
    badgeCls: 'bg-sky-100 text-sky-800 border border-sky-200',
    stepIndex: 3,
  },
  Released: {
    label: '已核驗撥款',
    badgeCls: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    stepIndex: 4,
  },
  Refunded: {
    label: '已異常退款',
    badgeCls: 'bg-rose-100 text-rose-700 border border-rose-200',
    stepIndex: 0,
  },
};

const FLOW_STEPS = [
  { num: 'STEP 01', label: '完成捐款上鏈' },
  { num: 'STEP 02', label: '智能合約託管' },
  { num: 'STEP 03', label: '專戶實體簽收' },
  { num: 'STEP 04', label: '核驗撥款結案' },
];

function getDefaultAnimalNftImage(wallet) {
  const lower = String(wallet || '').trim().toLowerCase();
  if (lower === CAT_WALLET) return CAT_IMAGE_URL;
  if (lower === DOG_WALLET) return DOG_IMAGE_URL;
  return '';
}

function getRefundAnimalImage(wallet) {
  const lower = String(wallet || '').trim().toLowerCase();
  if (lower === CAT_WALLET) {
    return {
      url: CAT_REFUND_IMAGE_URL || CAT_IMAGE_URL,
      isCustomRefundImg: Boolean(CAT_REFUND_IMAGE_URL),
    };
  }
  if (lower === DOG_WALLET) {
    return {
      url: DOG_REFUND_IMAGE_URL || DOG_IMAGE_URL,
      isCustomRefundImg: Boolean(DOG_REFUND_IMAGE_URL),
    };
  }
  return { url: '', isCustomRefundImg: false };
}

function shortenHex(value, head = 10, tail = 6) {
  if (!value) return '—';
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

function shortenUri(uri) {
  if (!uri) return '—';
  if (uri.startsWith('data:application/json')) return 'On-chain Metadata (Base64)';
  if (uri.length <= 42) return uri;
  return `${uri.slice(0, 26)}...${uri.slice(-10)}`;
}

function formatFeedKg(eth) {
  const kg = Number(eth || 0) * ETH_TO_FEED_KG;
  if (!Number.isFinite(kg) || kg <= 0) return '0';
  return Number(kg.toFixed(2)).toLocaleString('zh-TW', {
    maximumFractionDigits: 2,
  });
}

function getMealText(eth, wallet) {
  const grams = Math.round(Number(eth || 0) * ETH_TO_FEED_KG * 1000);
  if (grams <= 0 || !wallet) return '';
  const lower = String(wallet).trim().toLowerCase();
  if (lower === CAT_WALLET) {
    return `約 ${Math.floor(grams / CAT_MEAL_GRAMS).toLocaleString('zh-TW')} 餐`;
  }
  if (lower === DOG_WALLET) {
    return `約 ${Math.floor(grams / DOG_MEAL_GRAMS).toLocaleString('zh-TW')} 餐`;
  }
  return '';
}

function buildSignedNote({ status, animalName, feedKg, mealText }) {
  const portion = `約 ${feedKg} kg${mealText ? `・${mealText}` : ''}`;
  if (status === 'Released') {
    return `${animalName}已完成實體飼料簽收（${portion}），已完成平台核驗並撥款結案。`;
  }
  return `${animalName}已完成實體飼料簽收（${portion}），等待平台核驗撥款。`;
}

function calcPawPoints(eth) {
  const pts = Math.floor(Number(eth || 0) * 10000);
  return Number.isFinite(pts) && pts > 0 ? pts : 0;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function decodeBase64Utf8(base64) {
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function parseMetadataSafe(uri) {
  if (!uri) return null;
  if (uri.startsWith('data:application/json;base64,')) {
    const base64 = uri.replace('data:application/json;base64,', '');
    return JSON.parse(decodeBase64Utf8(base64));
  }
  return resolveMetadataFromUri(uri);
}

export default function TransparencyPage() {
  const [donations, setDonations] = useState([]);
  const [sheltersMap, setSheltersMap] = useState({});
  const [nftMetaMap, setNftMetaMap] = useState({});
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [previewPhoto, setPreviewPhoto] = useState(null);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    try {
      const [donationsRes, sheltersRes] = await Promise.all([
        supabase
          .from('donations')
          .select(
            'id, onchain_donation_id, donor_wallet, shelter_wallet, amount_eth, status, ipfs_proof_uri, tx_hash, release_tx_hash, created_at'
          )
          .order('onchain_donation_id', { ascending: false }),
        supabase.from('shelters').select('wallet_address, name'),
      ]);

      const map = {};
      DEFAULT_ANIMALS.forEach((a) => {
        map[a.wallet_address.toLowerCase()] = a.name;
      });
      if (Array.isArray(sheltersRes.data)) {
        sheltersRes.data.forEach((s) => {
          if (s.wallet_address && s.name) {
            map[s.wallet_address.toLowerCase()] = s.name;
          }
        });
      }
      setSheltersMap(map);

      const rows = Array.isArray(donationsRes.data) ? donationsRes.data : [];
      setDonations(rows);

      // 解析未退款案件的 IPFS Metadata（包含託管中 SBT 與已簽收實拍照）
      const activeMetaRows = rows.filter(
        (r) => r.status !== 'Refunded' && r.ipfs_proof_uri
      );

      if (activeMetaRows.length > 0) {
        const entries = await Promise.all(
          activeMetaRows.map(async (row) => {
            try {
              const meta = await parseMetadataSafe(row.ipfs_proof_uri);
              return [
                row.id,
                {
                  image: meta?.image || '',
                  name: meta?.name || `憑證 #${row.onchain_donation_id}`,
                  description: meta?.description || '',
                },
              ];
            } catch {
              return [row.id, null];
            }
          })
        );
        const nextMeta = {};
        entries.forEach(([id, meta]) => {
          if (meta) nextMeta[id] = meta;
        });
        setNftMetaMap(nextMeta);
      } else {
        setNftMetaMap({});
      }
    } catch (err) {
      console.error('讀取透明帳本失敗:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  const getAnimalName = useCallback(
    (wallet) => {
      if (!wallet) return '未指定專戶';
      return sheltersMap[wallet.toLowerCase()] || shortenHex(wallet, 8, 6);
    },
    [sheltersMap]
  );

  // 頂部統計指標（自動排除已退款紀錄）
  const summary = useMemo(() => {
    let totalEth = 0;
    let validCount = 0;
    let proofCount = 0;

    donations.forEach((item) => {
      if (item.status !== 'Refunded') {
        validCount += 1;
        totalEth += Number(item.amount_eth || 0);
      }
      if (
        (item.status === 'ProofSubmitted' || item.status === 'Released') &&
        item.ipfs_proof_uri
      ) {
        proofCount += 1;
      }
    });

    return {
      totalEth,
      totalKg: totalEth * ETH_TO_FEED_KG,
      validCount,
      proofCount,
    };
  }, [donations]);

  // 關鍵字與狀態篩選
  const filteredDonations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return donations.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;

      const animalName = getAnimalName(item.shelter_wallet).toLowerCase();
      const idText = `#${item.onchain_donation_id}`;
      const haystack = [
        idText,
        String(item.onchain_donation_id || ''),
        animalName,
        item.donor_wallet || '',
        item.shelter_wallet || '',
        item.tx_hash || '',
        item.release_tx_hash || '',
        item.ipfs_proof_uri || '',
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [donations, query, statusFilter, getAnimalName]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 py-4">
      {/* 1. 頂部標題與三欄統計面板 */}
      <section className="rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-50/80 via-[#f8f9f5] to-white p-6 md:p-8 shadow-sm">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-bold text-emerald-800">
              <Search size={13} aria-hidden="true" />
              Sepolia 透明捐贈帳本
            </span>
            <h1 className="font-display text-3xl font-black tracking-tight text-slate-900 md:text-5xl">
              每一份愛心，都有跡可循。
            </h1>
            <p className="max-w-xl text-sm leading-7 text-slate-600 md:text-base">
              公開帳本即時同步 Sepolia 智能合約託管紀錄、換算飼料重量、雙動物專戶動態 SBT
              憑證與簽收照，讓每筆公益流向皆可獨立查核。
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500">累計飼料</div>
              <div className="mt-1.5 font-display text-3xl font-black text-emerald-800 tabular-nums">
                {Number(summary.totalKg.toFixed(2)).toLocaleString('zh-TW')}
                <span className="ml-1 text-sm font-bold text-slate-500">kg</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">
                {summary.totalEth.toFixed(4)} ETH
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500">有效上鏈筆數</div>
              <div className="mt-1.5 font-display text-3xl font-black text-slate-900 tabular-nums">
                {summary.validCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">已排除異常退款</div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500">簽收照片</div>
              <div className="mt-1.5 font-display text-3xl font-black text-amber-700 tabular-nums">
                {summary.proofCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">IPFS 實體存證</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 搜尋與狀態篩選列 */}
      <section className="rounded-2xl border bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_220px_auto] md:items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              搜尋憑證編號、動物專戶、錢包地址或 Sepolia Tx Hash
            </label>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="例如 #1、小貓專戶、小狗專戶、0x..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">託管狀態</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
            >
              <option value="ALL">全部狀態（{donations.length}）</option>
              <option value="Locked">託管中（Locked）</option>
              <option value="ProofSubmitted">已簽收・待核驗</option>
              <option value="Released">已核驗撥款（98% / 2%）</option>
              <option value="Refunded">已異常退款</option>
            </select>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={loadLedger}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            {loading ? '同步中...' : '重新整理'}
          </button>
        </div>
      </section>

      {/* 3. 公開透明帳本卡片清單 */}
      {loading && donations.length === 0 ? (
        <div className="rounded-2xl border bg-white p-12 text-center text-sm text-slate-500">
          正在從 Supabase 與 Pinata IPFS 載入最新鏈上透明紀錄...
        </div>
      ) : filteredDonations.length === 0 ? (
        <div className="rounded-2xl border bg-white p-12 text-center text-sm text-slate-500">
          目前沒有符合條件的鏈上紀錄，請調整搜尋關鍵字或切換狀態篩選。
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDonations.map((item) => {
            const statusInfo = STATUS_META[item.status] || {
              label: item.status || '處理中',
              badgeCls: 'bg-slate-100 text-slate-700',
              stepIndex: 1,
            };
            const isRefunded = item.status === 'Refunded';
            const isLocked = item.status === 'Locked';
            const hasSignedProof =
              item.status === 'ProofSubmitted' || item.status === 'Released';

            const nftMeta = nftMetaMap[item.id];
            const animalName = getAnimalName(item.shelter_wallet);
            const feedKg = formatFeedKg(item.amount_eth);
            const pawPoints = calcPawPoints(item.amount_eth);
            const mealText = getMealText(item.amount_eth, item.shelter_wallet);
            const signedNote = hasSignedProof
              ? buildSignedNote({
                  status: item.status,
                  animalName,
                  feedKg,
                  mealText,
                })
              : '';

            const isHttpUri =
              item.ipfs_proof_uri &&
              (item.ipfs_proof_uri.startsWith('https://') ||
                item.ipfs_proof_uri.startsWith('http://'));

            // 依狀態決定右側顯示圖面：退款顯示該專戶專屬退款圖；託管中顯示專屬 SBT；簽收後顯示實拍照
            const refundMedia = isRefunded
              ? getRefundAnimalImage(item.shelter_wallet)
              : { url: '', isCustomRefundImg: false };

            const displayImage = isRefunded
              ? refundMedia.url
              : nftMeta?.image ||
                (isLocked ? getDefaultAnimalNftImage(item.shelter_wallet) : '');

            return (
              <article
                key={item.id}
                className={`overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
                  isRefunded ? 'border-rose-200/80 bg-slate-50/60' : 'border-slate-200/90'
                }`}
              >
                <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-[1fr_270px]">
                  {/* 左側：捐款摘要、四階段進度與鏈上證明 */}
                  <div className="space-y-4">
                    {/* 標題與狀態標籤 */}
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-mono text-xl font-black text-slate-900">
                        憑證 #{item.onchain_donation_id}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusInfo.badgeCls}`}
                      >
                        {statusInfo.label}
                      </span>
                      {!isRefunded && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                          <Sparkles size={11} />
                          SBT 不可轉讓憑證
                        </span>
                      )}
                    </div>

                    {/* 捐贈基本資訊 */}
                    <div className="grid gap-y-2 gap-x-6 text-sm text-slate-600 sm:grid-cols-2">
                      <div>
                        <span className="text-slate-400">捐贈時間：</span>
                        <span className="font-medium text-slate-800">
                          {formatDateTime(item.created_at)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">受助專戶：</span>
                        <span className="font-bold text-emerald-800">{animalName}</span>
                      </div>
                      <div className={isRefunded ? 'line-through opacity-60' : ''}>
                        <span className="text-slate-400">捐贈重量：</span>
                        <span className="font-bold text-amber-700">{feedKg} kg 飼料</span>
                        <span className="ml-1.5 font-mono text-xs text-slate-500">
                          （{Number(item.amount_eth || 0)} ETH）
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">捐贈錢包：</span>
                        <span className="font-mono text-xs font-medium text-slate-700">
                          {shortenHex(item.donor_wallet, 8, 6)}
                        </span>
                      </div>
                      <div className={isRefunded ? 'line-through opacity-60' : ''}>
                        <span className="text-slate-400">獲得積分：</span>
                        <span className="font-bold text-emerald-600">
                          +{pawPoints.toLocaleString('zh-TW')} PAW
                        </span>
                        {isRefunded && (
                          <span className="ml-1.5 inline-block text-xs text-rose-500 no-underline">
                            （退款已扣回）
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 託管四階段進度條（或異常退款提示） */}
                    {isRefunded ? (
                      <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                        <AlertTriangle size={15} className="shrink-0" />
                        <span>
                          此筆案件已由平台管理員執行全額退款並銷毀 SBT 憑證，原捐款帳戶不再持有該 NFT，金額與飼料重量皆不計入公開累計統計。
                        </span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {FLOW_STEPS.map((step, idx) => {
                          const done = idx + 1 <= statusInfo.stepIndex;
                          return (
                            <div
                              key={step.num}
                              className={`rounded-xl border px-3 py-2 transition-colors ${
                                done
                                  ? 'border-emerald-300 bg-emerald-50/90 text-emerald-900'
                                  : 'border-slate-200 bg-slate-50/60 text-slate-400'
                              }`}
                            >
                              <div className="text-[10px] font-bold tracking-wider opacity-75">
                                {step.num}
                              </div>
                              <div className="mt-0.5 text-xs font-bold">{step.label}</div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Sepolia Hash 與 IPFS Metadata 區塊 */}
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <Hash size={13} />
                          Sepolia 交易 Hash
                        </div>
                        <div className="mt-1 truncate font-mono text-xs text-slate-600">
                          {shortenHex(item.tx_hash, 12, 8)}
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                          <FileText size={13} />
                          {isRefunded ? '退款交易 Hash' : 'IPFS 憑證 Metadata'}
                        </div>
                        <div className="mt-1 truncate font-mono text-xs text-slate-600">
                          {isRefunded
                            ? shortenHex(item.release_tx_hash, 12, 8)
                            : shortenUri(item.ipfs_proof_uri)}
                        </div>
                      </div>
                    </div>

                    {/* 外部查核按鈕列（已退款案件不顯示 SBT NFT 查驗按鈕） */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {!isRefunded && isHttpUri && (
                        <a
                          href={item.ipfs_proof_uri}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
                        >
                          <FileText size={13} />
                          IPFS 憑證
                        </a>
                      )}

                      {item.tx_hash && (
                        <a
                          href={`${ETHERSCAN_BASE_URL}/tx/${item.tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
                        >
                          <ExternalLink size={13} />
                          Sepolia 捐款紀錄
                        </a>
                      )}

                      {item.release_tx_hash && (
                        <a
                          href={`${ETHERSCAN_BASE_URL}/tx/${item.release_tx_hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold ${
                            isRefunded
                              ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100'
                          }`}
                        >
                          <ExternalLink size={13} />
                          {isRefunded ? '退款交易證明' : '98% / 2% 分帳證明'}
                        </a>
                      )}

                      {!isRefunded && PAWPAW_CONTRACT_ADDRESS && (
                        <a
                          href={`${ETHERSCAN_BASE_URL}/token/${PAWPAW_CONTRACT_ADDRESS}?a=${item.onchain_donation_id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <Sparkles size={13} />
                          查驗 SBT NFT
                        </a>
                      )}
                    </div>
                  </div>

                  {/* 右側：退款顯示各專戶對應退款圖；託管中顯示專屬 SBT；簽收後顯示實體簽收照 */}
                  <div className="flex flex-col">
                    {displayImage ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewPhoto({
                            title: isRefunded
                              ? `憑證 #${item.onchain_donation_id}・已全額退款結案（${animalName}）`
                              : hasSignedProof
                              ? `憑證 #${item.onchain_donation_id}・實體簽收照（${animalName}）`
                              : `憑證 #${item.onchain_donation_id}・託管中專屬 SBT（${animalName}）`,
                            image: displayImage,
                            description: isRefunded
                              ? `原捐助「${animalName}」的 ${feedKg} kg 飼料（${Number(
                                  item.amount_eth || 0
                                )} ETH）已全額退回原捐贈者錢包，SBT 憑證已銷毀作廢。`
                              : hasSignedProof
                              ? signedNote
                              : nftMeta?.description ||
                                (isLocked
                                  ? `已為「${animalName}」託管 ${feedKg} kg 飼料，待專戶上傳實體簽收照後將動態更新此 NFT 圖面。`
                                  : ''),
                            uri: isRefunded ? '' : item.ipfs_proof_uri,
                          })
                        }
                        className={`group relative h-full min-h-[220px] w-full overflow-hidden rounded-xl border bg-slate-100 text-left ${
                          isRefunded ? 'border-rose-200' : 'border-slate-200'
                        }`}
                      >
                        <img
                          src={displayImage}
                          alt={
                            isRefunded
                              ? `憑證 #${item.onchain_donation_id} 退款結案圖示`
                              : hasSignedProof
                              ? `憑證 #${item.onchain_donation_id} 實體簽收照`
                              : `憑證 #${item.onchain_donation_id} 託管中專屬 SBT NFT`
                          }
                          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                            isRefunded && !refundMedia.isCustomRefundImg
                              ? 'grayscale opacity-75'
                              : ''
                          }`}
                        />

                        {/* 左上角圖面狀態標籤 */}
                        <span
                          className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm backdrop-blur-sm ${
                            isRefunded
                              ? 'bg-rose-600/95 text-white'
                              : hasSignedProof
                              ? 'bg-emerald-600/90 text-white'
                              : 'bg-amber-500/95 text-white'
                          }`}
                        >
                          {isRefunded
                            ? '✕ 已全額退款・憑證作廢'
                            : hasSignedProof
                            ? '✓ 實體簽收照'
                            : '🐾 託管中・專屬 SBT'}
                        </span>

                        {/* 右下角提示 */}
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                          {isRefunded
                            ? '已退回原捐贈錢包'
                            : hasSignedProof
                            ? '點擊放大簽收照'
                            : '簽收後更新實拍照'}
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-100/80 p-5 text-center text-slate-400">
                        <Camera size={28} strokeWidth={1.6} />
                        <p className="mt-2.5 text-xs font-medium leading-relaxed text-slate-500">
                          {isRefunded
                            ? '案件已全額退款結案'
                            : hasSignedProof
                            ? '正在從 IPFS 載入簽收照片...'
                            : '正在載入專屬 SBT 憑證...'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 底部簽收備註列（依動物專戶、金額與最新狀態動態顯示重量與餐數） */}
                {hasSignedProof && (
                  <div className="border-t border-slate-100 bg-stone-50/70 px-5 py-3 text-xs text-slate-600 md:px-6">
                    <span className="font-bold text-slate-800">專戶簽收備註：</span>
                    {signedNote}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* 4. 隱私提醒區塊 */}
      <section className="rounded-2xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck size={17} className="text-emerald-700" />
          隱私提醒
        </div>
        <p className="mt-1.5 text-xs leading-6 text-slate-600">
          公開透明帳本僅顯示去識別化的錢包摘要、換算飼料重量、Sepolia 智能合約交易 Hash
          與動物專戶簽收憑證，絕不公開捐贈者 Email 或個人聯絡方式。
        </p>
      </section>

      {/* 圖片放大檢視燈箱 */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b p-4">
              <h3 className="text-sm font-bold text-slate-900">{previewPhoto.title}</h3>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="font-bold text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3 p-4">
              <img
                src={previewPhoto.image}
                alt={previewPhoto.title}
                className="max-h-[70vh] w-full rounded-xl border object-contain bg-slate-50"
              />
              {previewPhoto.description && (
                <p className="text-xs leading-relaxed text-slate-600">
                  {previewPhoto.description}
                </p>
              )}
              {previewPhoto.uri?.startsWith('http') && (
                <a
                  href={previewPhoto.uri}
                  target="_blank"
                  rel="noreferrer"
                  className="block text-center text-xs font-bold text-emerald-700 underline"
                >
                  開啟原始 IPFS Metadata JSON ↗
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}