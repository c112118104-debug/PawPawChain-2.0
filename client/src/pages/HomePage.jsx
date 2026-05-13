import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Blocks,
  CheckCircle2,
  DatabaseZap,
  HeartHandshake,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Warehouse
} from "lucide-react";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";

const web3Features = [
  {
    icon: DatabaseZap,
    title: "區塊鏈透明紀錄",
    body: "捐贈摘要寫入 XRPL Testnet，個資留在資料庫，只公開可驗證的捐贈編號、品項、數量、收容所與 IPFS Metadata。"
  },
  {
    icon: Award,
    title: "PAWPAW Token 回饋",
    body: "依捐贈公斤數發送 PAWPAW Token，每 1 公斤回饋 10 PAWPAW，累積公益等級，也能兌換感謝徽章。"
  },
  {
    icon: Blocks,
    title: "捐贈感謝 NFT",
    body: "完成捐贈後產生 NFT Metadata，記錄捐贈類型、公斤數、收容所與日期，成為公益參與證明。"
  }
];

export default function HomePage() {
  const [data, setData] = useState({ stats: {}, latestDonations: [] });

  useEffect(() => {
    api.get("/public/stats").then((response) => setData(response.data));
  }, []);

  return (
    <div>
      <section className="warm-hero border-b border-[#eadfce]">
        <div className="section-shell grid gap-8 py-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch lg:py-12">
          <div className="flex flex-col justify-center">
            <p className="eyebrow">
              <Sparkles size={14} />
              XRPL Testnet + Xaman + Pinata/IPFS
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight text-ink md:text-6xl">
              讓每一份飼料都有紀錄，讓每一份愛心都被看見。
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#4e5b52]">
              透過 Web3 與區塊鏈技術，打造透明、可信任的流浪動物飼料捐贈平台。
            </p>
            <div className="care-note mt-5 max-w-2xl pl-5">
              <p className="text-sm font-bold text-ink">從捐出那一刻開始，平台會陪你把這份心意追蹤到收容所。</p>
              <p className="mt-1 text-sm leading-6 text-[#6c5c48]">收據、配送狀態、收貨照片與鏈上 Hash 都整理在同一筆紀錄裡，不用再靠零散表單確認。</p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="btn-primary" to="/donate">
                <HeartHandshake size={18} />
                捐贈飼料
                <ArrowRight size={17} />
              </Link>
              <Link className="btn-secondary" to="/records">
                <Blocks size={18} />
                查看透明紀錄
              </Link>
            </div>

            <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-semibold text-[#637168]">公開可驗證</p>
                <p className="mt-1 font-black text-leaf">XRPL Hash</p>
              </div>
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-semibold text-[#637168]">收據永久保存</p>
                <p className="mt-1 font-black text-[#3152a0]">IPFS CID</p>
              </div>
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-semibold text-[#637168]">參與回饋</p>
                <p className="mt-1 font-black text-coral">Token / NFT</p>
              </div>
            </div>
          </div>

          <div className="hero-frame min-h-[420px]">
            <img
              src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1400&q=88"
              alt="志工與收容動物互動"
              className="h-full min-h-[420px] w-full object-cover"
            />
            <div className="absolute inset-x-4 bottom-4 z-10 grid gap-3 sm:grid-cols-3">
              <div className="metric-pill">
                <p className="text-xs text-white/75">累積飼料</p>
                <p className="mt-1 text-2xl font-black">{data.stats.totalWeightKg ?? 0} kg</p>
              </div>
              <div className="metric-pill">
                <p className="text-xs text-white/75">捐贈人次</p>
                <p className="mt-1 text-2xl font-black">{data.stats.donorCount ?? 0}</p>
              </div>
              <div className="metric-pill">
                <p className="text-xs text-white/75">合作單位</p>
                <p className="mt-1 text-2xl font-black">{data.stats.shelterCount ?? 0}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell py-10">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label="累積捐贈飼料" value={`${data.stats.totalWeightKg ?? 0} kg`} hint="可追蹤到收容所與鏈上紀錄" />
          <StatCard icon={UsersRound} label="累積捐贈人次" value={data.stats.donorCount ?? 0} hint="每位捐贈者都能查詢回饋" />
          <StatCard icon={Warehouse} label="合作收容所" value={data.stats.shelterCount ?? 0} hint="支援指定或平台自動分配" />
        </div>
      </section>

      <section className="section-shell pb-10">
        <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr_0.9fr] md:items-stretch">
          <div className="photo-tile h-56 md:h-64">
            <img
              src="https://images.unsplash.com/photo-1601758125946-6ec2ef64daf8?auto=format&fit=crop&w=900&q=82"
              alt="被照顧的收容動物"
            />
          </div>
          <div className="panel flex flex-col justify-center bg-[#fff8eb] p-6">
            <p className="text-sm font-bold text-coral">不是只有捐款完成，而是陪這份飼料走完旅程。</p>
            <h2 className="mt-3 text-3xl font-black leading-tight">讓捐贈者看見回饋，也讓收容所少一點被遺忘的壓力。</h2>
            <p className="mt-3 leading-7 text-[#6c5c48]">
              每個角色都有清楚入口：捐贈者查詢紀錄、收容所回報收貨、管理員掌握整體補給狀態。
            </p>
          </div>
          <div className="photo-tile h-56 md:h-64">
            <img
              src="https://images.unsplash.com/photo-1592194996308-7b43878e84a6?auto=format&fit=crop&w=900&q=82"
              alt="溫暖的收容照護"
            />
          </div>
        </div>
      </section>

      <section className="soft-band border-y border-[#dbe4d7]">
        <div className="section-shell grid gap-5 py-10 lg:grid-cols-3">
          {web3Features.map((feature) => (
            <article key={feature.title} className="panel card-hover p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-ink text-white">
                <feature.icon size={24} />
              </div>
              <h2 className="mt-4 text-2xl font-black">{feature.title}</h2>
              <p className="mt-3 leading-7 text-[#4e5b52]">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell py-10">
        <div className="soft-divider mb-10" />
        <div className="grid gap-6 lg:grid-cols-[0.72fr_1.28fr]">
          <div>
            <p className="eyebrow">
              <ShieldCheck size={14} />
              Transparent Ledger
            </p>
            <h2 className="mt-4 text-3xl font-black">最新捐贈紀錄</h2>
            <p className="mt-3 leading-7 text-[#637168]">
              每筆捐贈都能追蹤狀態、IPFS 收據、XRPL Hash、收貨照片與回饋發送狀態。
            </p>
            <Link className="btn-secondary mt-5" to="/records">
              查看完整紀錄
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="grid gap-3">
            {data.latestDonations.map((donation) => (
              <article key={donation.id} className="panel card-hover grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-black">{donation.donationNo}</h3>
                    <StatusBadge status={donation.status} label={donation.statusLabel} />
                  </div>
                  <p className="mt-2 text-sm text-[#637168]">
                    {donation.feedItem?.name} · {donation.totalWeightKg} kg · {donation.shelter?.name ?? "平台分配"}
                  </p>
                </div>
                <div className="rounded-md bg-[#fff8eb] px-3 py-2 text-right">
                  <p className="text-xs font-semibold text-[#637168]">XRPL Hash</p>
                  <p className="max-w-48 truncate text-sm font-bold text-leaf">{donation.xrplHash}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell pb-12">
        <div className="panel warm-band grid gap-5 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-coral">
              <CheckCircle2 size={17} />
              Demo Mode Ready
            </div>
            <h2 className="mt-2 text-2xl font-black text-ink">不用真實金鑰也能展示完整 Web3 捐贈流程。</h2>
            <p className="mt-2 text-[#6c5c48]">接上 Xaman、Pinata、XRPL Testnet 金鑰後，就能把 Demo 流程切換成真實測試網交易。</p>
          </div>
          <Link className="btn-primary bg-coral hover:bg-[#c95c42]" to="/auth">
            開始體驗
          </Link>
        </div>
      </section>
    </div>
  );
}
