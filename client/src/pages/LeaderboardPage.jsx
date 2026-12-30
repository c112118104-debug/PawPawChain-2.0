import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccount } from 'wagmi';
import {
  ArrowRight,
  Award,
  Heart,
  Medal,
  PawPrint,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

// 飼料換算基準：0.001 Sepolia ETH = 1 kg 飼料
const ETH_TO_FEED_KG = 1000;
const CAT_WALLET = '0xfeac2c0b00ac1e94cbc34987dc1c174699a6d04f';
const DOG_WALLET = '0xa879a84a5d28369cf264bfbf9244e2ff66715b8c';
const CAT_MEAL_GRAMS = 40;
const DOG_MEAL_GRAMS = 150;

const DEFAULT_ANIMALS = [
  {
    wallet_address: '0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F',
    name: '動物 1（小貓專戶）',
    location: '成貓基準：每餐約 40g 飼料',
  },
  {
    wallet_address: '0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c',
    name: '動物 2（小狗專戶）',
    location: '中型犬基準：每餐約 150g 飼料',
  },
];

const PODIUM_STYLES = [
  {
    rankLabel: '第 1 名',
    cardCls: 'border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50/60 to-white',
    badgeCls: 'bg-amber-500 text-white',
    iconCls: 'text-amber-500',
    Icon: Trophy,
  },
  {
    rankLabel: '第 2 名',
    cardCls: 'border-slate-300 bg-gradient-to-br from-slate-100/80 via-slate-50 to-white',
    badgeCls: 'bg-slate-600 text-white',
    iconCls: 'text-slate-500',
    Icon: Medal,
  },
  {
    rankLabel: '第 3 名',
    cardCls: 'border-orange-300 bg-gradient-to-br from-orange-50 via-amber-50/40 to-white',
    badgeCls: 'bg-orange-600 text-white',
    iconCls: 'text-orange-600',
    Icon: Award,
  },
];

function shortenWallet(wallet) {
  if (!wallet) return '—';
  if (wallet.length <= 16) return wallet;
  return `${wallet.slice(0, 6)}...${wallet.slice(-4)}`;
}

function formatKg(eth) {
  const kg = Number(eth || 0) * ETH_TO_FEED_KG;
  if (!Number.isFinite(kg) || kg <= 0) return '0';
  return Number(kg.toFixed(2)).toLocaleString('zh-TW', {
    maximumFractionDigits: 2,
  });
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function getTierBadge(donor) {
  const count = Number(donor.donationCount || 0);
  const totalEth = Number(donor.totalEth || 0);

  if (count >= 5 || totalEth >= 0.05) {
    return {
      label: 'VIP 愛心大使',
      cls: 'bg-amber-100 text-amber-800 border border-amber-200',
    };
  }
  if (count >= 2 || totalEth >= 0.01) {
    return {
      label: '熱心守護者',
      cls: 'bg-sky-100 text-sky-800 border border-sky-200',
    };
  }
  return {
    label: '一般捐贈者',
    cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  };
}

export default function LeaderboardPage() {
  const { address } = useAccount();
  const [donations, setDonations] = useState([]);
  const [donors, setDonors] = useState([]);
  const [animals, setAnimals] = useState(DEFAULT_ANIMALS);
  const [sortBy, setSortBy] = useState('feed'); // 'feed' | 'count'
  const [loading, setLoading] = useState(true);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      // 僅撈取去識別化公開欄位，不讀取 email
      const [donationsRes, donorsRes, sheltersRes] = await Promise.all([
        supabase
          .from('donations')
          .select('donor_wallet, shelter_wallet, amount_eth, status, created_at'),
        supabase
          .from('donors')
          .select('wallet_address, nickname, donation_count, total_donated_eth, last_donated_at'),
        supabase
          .from('shelters')
          .select('wallet_address, name, location')
          .order('created_at', { ascending: true }),
      ]);

      const validDonations = (Array.isArray(donationsRes.data) ? donationsRes.data : []).filter(
        (dn) => dn.status !== 'Refunded'
      );
      setDonations(validDonations);
      setDonors(Array.isArray(donorsRes.data) ? donorsRes.data : []);

      // 合併預設雙動物專戶與 Supabase 最新名稱
      const mergedAnimals = new Map();
      DEFAULT_ANIMALS.forEach((a) => {
        mergedAnimals.set(a.wallet_address.toLowerCase(), a);
      });
      if (Array.isArray(sheltersRes.data)) {
        sheltersRes.data.forEach((s) => {
          if (s.wallet_address) {
            const key = s.wallet_address.toLowerCase();
            const fallback = mergedAnimals.get(key);
            mergedAnimals.set(key, {
              ...fallback,
              ...s,
              location: s.location || fallback?.location || '',
            });
          }
        });
      }
      setAnimals(Array.from(mergedAnimals.values()));
    } catch (err) {
      console.error('載入愛心排行榜失敗:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  // 切回視窗時自動同步最新排行
  useEffect(() => {
    const onFocus = () => loadLeaderboard();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadLeaderboard]);

  // 直接依據 donors 資料表彙整排行（與公益 CRM 100% 同步，自動排除 0 筆捐款帳號）
  const rankedDonors = useMemo(() => {
    const list = donors
      .filter((d) => Number(d.donation_count || 0) > 0 && Number(d.total_donated_eth || 0) > 0)
      .map((d) => {
        const wallet = d.wallet_address.toLowerCase();
        const totalEth = Number(Number(d.total_donated_eth || 0).toFixed(6));
        return {
          wallet,
          nickname: d.nickname || `愛心捐贈者 ${wallet.slice(0, 6)}`,
          donationCount: Number(d.donation_count || 0),
          totalEth,
          totalKg: totalEth * ETH_TO_FEED_KG,
          totalPawPoints: Math.floor(totalEth * 10000),
          lastDonatedAt: d.last_donated_at || '',
        };
      });

    list.sort((a, b) => {
      if (sortBy === 'count') {
        if (b.donationCount !== a.donationCount) return b.donationCount - a.donationCount;
        return b.totalEth - a.totalEth;
      }
      if (b.totalEth !== a.totalEth) return b.totalEth - a.totalEth;
      return b.donationCount - a.donationCount;
    });

    return list;
  }, [donors, sortBy]);

  // 雙動物專戶累計受助統計
  const animalStats = useMemo(() => {
    return animals.map((animal) => {
      const key = animal.wallet_address.toLowerCase();
      const matched = donations.filter(
        (dn) => (dn.shelter_wallet || '').toLowerCase() === key
      );
      const totalEth = matched.reduce((sum, dn) => sum + Number(dn.amount_eth || 0), 0);
      const totalKg = totalEth * ETH_TO_FEED_KG;
      const totalGrams = Math.round(totalKg * 1000);
      const isCat = key === CAT_WALLET;
      const isDog = key === DOG_WALLET;
      const meals = isCat
        ? Math.floor(totalGrams / CAT_MEAL_GRAMS)
        : isDog
        ? Math.floor(totalGrams / DOG_MEAL_GRAMS)
        : 0;

      return {
        ...animal,
        emoji: isCat ? '🐱' : isDog ? '🐶' : '🐾',
        themeCls: isCat
          ? 'border-orange-200 bg-gradient-to-br from-orange-50/70 to-white'
          : isDog
          ? 'border-sky-200 bg-gradient-to-br from-sky-50/70 to-white'
          : 'border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-white',
        accentCls: isCat ? 'text-orange-700' : isDog ? 'text-sky-700' : 'text-emerald-700',
        count: matched.length,
        totalEth,
        totalKg,
        meals,
      };
    });
  }, [animals, donations]);

  // 總覽數據（與 donors 排行保持一致）
  const overview = useMemo(() => {
    const totalEth = rankedDonors.reduce((sum, d) => sum + d.totalEth, 0);
    const donationCount = rankedDonors.reduce((sum, d) => sum + d.donationCount, 0);
    return {
      totalKg: totalEth * ETH_TO_FEED_KG,
      totalEth,
      donorCount: rankedDonors.length,
      donationCount,
    };
  }, [rankedDonors]);

  const myWalletLower = address?.toLowerCase() || '';
  const myRankIndex = myWalletLower
    ? rankedDonors.findIndex((d) => d.wallet === myWalletLower)
    : -1;
  const myRecord = myRankIndex >= 0 ? rankedDonors[myRankIndex] : null;

  const topThree = rankedDonors.slice(0, 3);

  return (
    <div className="max-w-6xl mx-auto space-y-6 py-4">
      {/* 1. 頂部標題與平台總計 */}
      <section className="rounded-3xl border border-emerald-900/10 bg-gradient-to-br from-emerald-50/80 via-[#f8f9f5] to-white p-6 md:p-8 shadow-sm">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
              <Trophy size={13} aria-hidden="true" />
              Sepolia 鏈上愛心榮譽榜
            </span>
            <h1 className="font-display text-3xl font-black tracking-tight text-slate-900 md:text-5xl">
              感謝每一位守護浪浪的你。
            </h1>
            <p className="max-w-xl text-sm leading-7 text-slate-600 md:text-base">
              排行榜即時彙整 Sepolia 有效捐贈紀錄，將每一筆鏈上善款換算為實際飼料公斤數，已自動排除異常退款與零紀錄帳號。
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500">總計募集飼料</div>
              <div className="mt-1.5 font-display text-3xl font-black text-emerald-800 tabular-nums">
                {Number(overview.totalKg.toFixed(2)).toLocaleString('zh-TW')}
                <span className="ml-1 text-sm font-bold text-slate-500">kg</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">
                {overview.totalEth.toFixed(4)} ETH
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500">愛心捐贈人數</div>
              <div className="mt-1.5 font-display text-3xl font-black text-slate-900 tabular-nums">
                {overview.donorCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">位有效捐贈者</div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm">
              <div className="text-xs font-bold text-slate-500">有效捐贈筆數</div>
              <div className="mt-1.5 font-display text-3xl font-black text-amber-700 tabular-nums">
                {overview.donationCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">0.001 ETH = 1 kg</div>
            </div>
          </div>
        </div>
      </section>

      {/* 目前連線錢包的個人排名提示卡 */}
      {myRecord && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50/80 px-5 py-3.5 text-sm shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5 text-emerald-950">
            <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-bold text-white">
              目前第 {myRankIndex + 1} 名
            </span>
            <span className="font-bold">{myRecord.nickname}</span>
            <span className="text-xs text-emerald-800">
              累計捐助 <strong>{formatKg(myRecord.totalEth)} kg</strong> 飼料（{myRecord.donationCount} 次有效捐贈，共獲得 <strong>{myRecord.totalPawPoints.toLocaleString('zh-TW')} PAW</strong>）
            </span>
          </div>
          <Link
            to="/donate"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
          >
            再次捐助飼料
            <ArrowRight size={13} />
          </Link>
        </section>
      )}

      {/* 2. 雙動物專戶累計受助統計 */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {animalStats.map((animal) => (
          <div
            key={animal.wallet_address}
            className={`rounded-2xl border p-5 shadow-sm ${animal.themeCls}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-500">受助專戶累計募集</div>
                <h2 className="mt-0.5 text-lg font-black text-slate-900">
                  {animal.emoji} {animal.name}
                </h2>
                {animal.location && (
                  <p className="mt-0.5 text-xs text-slate-500">{animal.location}</p>
                )}
              </div>
              <span className="rounded-full bg-white/90 border px-2.5 py-1 text-xs font-bold text-slate-600">
                {animal.count} 筆捐贈
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-white/80 bg-white/90 p-2.5">
                <div className="text-[11px] text-slate-500">累計飼料</div>
                <div className={`text-base font-black ${animal.accentCls}`}>
                  {formatKg(animal.totalEth)} kg
                </div>
              </div>
              <div className="rounded-xl border border-white/80 bg-white/90 p-2.5">
                <div className="text-[11px] text-slate-500">相當於餐數</div>
                <div className={`text-base font-black ${animal.accentCls}`}>
                  {animal.meals > 0 ? `${animal.meals.toLocaleString()} 餐` : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-white/80 bg-white/90 p-2.5">
                <div className="text-[11px] text-slate-500">鏈上善款</div>
                <div className="font-mono text-sm font-bold text-slate-800 pt-0.5">
                  {Number(animal.totalEth.toFixed(4))} ETH
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* 3. 前三名愛心榮譽領獎台 */}
      {topThree.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <PawPrint size={18} className="text-emerald-700" />
              愛心守護前三名
            </h2>
            <span className="text-xs text-slate-500">
              依{sortBy === 'feed' ? '累計飼料重量' : '有效捐贈次數'}排序
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {topThree.map((donor, idx) => {
              const style = PODIUM_STYLES[idx];
              const Icon = style.Icon;
              const tier = getTierBadge(donor);
              const isMe = donor.wallet === myWalletLower;

              return (
                <div
                  key={donor.wallet}
                  className={`relative rounded-2xl border-2 p-5 shadow-sm transition-transform hover:-translate-y-0.5 ${style.cardCls}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${style.badgeCls}`}
                    >
                      <Icon size={12} />
                      {style.rankLabel}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tier.cls}`}>
                      {tier.label}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-base font-black text-slate-900">
                        {donor.nickname}
                      </span>
                      {isMe && (
                        <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          你
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500">
                      {shortenWallet(donor.wallet)}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-200/70 pt-3">
                    <div>
                      <div className="text-[11px] text-slate-500">累計捐助飼料</div>
                      <div className="text-lg font-black text-amber-700">
                        {formatKg(donor.totalEth)} kg
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {donor.totalEth} ETH
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">有效捐贈次數</div>
                      <div className="text-lg font-black text-emerald-800">
                        {donor.donationCount} 次
                      </div>
                      <div className="text-[11px] font-bold text-emerald-600">
                        +{donor.totalPawPoints.toLocaleString('zh-TW')} PAW
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. 完整愛心排行榜清單 */}
      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-emerald-700" />
            <h2 className="text-lg font-bold text-slate-900">完整捐贈排行榜</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
              <button
                type="button"
                onClick={() => setSortBy('feed')}
                className={`rounded-lg px-3 py-1 font-bold transition-colors ${
                  sortBy === 'feed'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                累計飼料排行
              </button>
              <button
                type="button"
                onClick={() => setSortBy('count')}
                className={`rounded-lg px-3 py-1 font-bold transition-colors ${
                  sortBy === 'count'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                捐贈次數排行
              </button>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={loadLeaderboard}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              {loading ? '更新中...' : '重新整理'}
            </button>
          </div>
        </div>

        {loading && rankedDonors.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            正在從 Supabase 彙整最新 Sepolia 捐贈排行...
          </div>
        ) : rankedDonors.length === 0 ? (
          <div className="space-y-3 p-12 text-center">
            <Heart size={28} className="mx-auto text-slate-300" />
            <p className="text-sm text-slate-500">目前尚無有效捐贈紀錄，成為第一位守護浪浪的愛心大使！</p>
            <Link
              to="/donate"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              立即前往愛心捐款
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="p-3.5 w-20 text-center">排名</th>
                  <th className="p-3.5">捐贈者 / 錢包摘要</th>
                  <th className="p-3.5">榮譽稱號</th>
                  <th className="p-3.5 text-right">有效捐贈次數</th>
                  <th className="p-3.5 text-right">累計飼料重量</th>
                  <th className="p-3.5 text-right">累計善款 (ETH)</th>
                  <th className="p-3.5 text-right">累計獲得積分</th>
                  <th className="p-3.5 text-right">最近捐贈日</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rankedDonors.map((donor, idx) => {
                  const rank = idx + 1;
                  const tier = getTierBadge(donor);
                  const isMe = donor.wallet === myWalletLower;
                  return (
                    <tr
                      key={donor.wallet}
                      className={isMe ? 'bg-emerald-50/60' : 'hover:bg-slate-50/70'}
                    >
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ${
                            rank === 1
                              ? 'bg-amber-500 text-white'
                              : rank === 2
                              ? 'bg-slate-500 text-white'
                              : rank === 3
                              ? 'bg-orange-500 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{donor.nickname}</span>
                          {isMe && (
                            <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              目前錢包
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-xs text-slate-400">
                          {shortenWallet(donor.wallet)}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${tier.cls}`}>
                          {tier.label}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-semibold text-slate-800 whitespace-nowrap">
                        {donor.donationCount} 次
                      </td>
                      <td className="p-3.5 text-right font-black text-amber-700 whitespace-nowrap">
                        {formatKg(donor.totalEth)} kg
                      </td>
                      <td className="p-3.5 text-right font-mono text-xs text-slate-600 whitespace-nowrap">
                        {donor.totalEth} ETH
                      </td>
                      <td className="p-3.5 text-right font-bold text-emerald-600 whitespace-nowrap">
                        {donor.totalPawPoints.toLocaleString('zh-TW')} PAW
                      </td>
                      <td className="p-3.5 text-right text-xs text-slate-500 whitespace-nowrap">
                        {formatDate(donor.lastDonatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. 隱私提醒區塊 */}
      <section className="rounded-2xl border border-slate-200 border-l-4 border-l-emerald-700 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck size={17} className="text-emerald-700" />
          排行計算與隱私說明
        </div>
        <p className="mt-1.5 text-xs leading-6 text-slate-600">
          愛心排行榜僅依據 Sepolia 鏈上有效捐款累計計算（自動剔除已退款紀錄，兌換 PAW
          公益回饋商品不影響累計排名），且僅公開捐贈暱稱與縮短錢包摘要，不顯示任何個人 Email 或聯絡資訊。
        </p>
      </section>
    </div>
  );
}