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
  SearchCheck,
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
    title: "XRPL Testnet 上鏈紀錄",
    body: "每筆捐贈都會產生公開摘要與交易 Hash，捐贈者、收容所與管理者都能回查紀錄。"
  },
  {
    icon: Blocks,
    title: "Pinata / IPFS 憑證保存",
    body: "捐贈 metadata 會釘選到 IPFS，避免資料只留在單一伺服器，提升可驗證性。"
  },
  {
    icon: Award,
    title: "PAWPAW Token 與 NFT 徽章",
    body: "完成捐贈後依重量發放 Token，並用徽章 NFT 記錄長期公益里程碑。"
  }
];

export default function HomePage() {
  const [data, setData] = useState({ stats: {}, latestDonations: [] });

  useEffect(() => {
    api.get("/public/stats").then((response) => setData(response.data));
  }, []);

  return (
    <div>
      <section className="page-hero">
        <div className="section-shell grid gap-8 py-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-stretch lg:py-12">
          <div className="flex flex-col justify-center">
            <p className="eyebrow">
              <Sparkles size={14} />
              XRPL Testnet + Xaman + Pinata/IPFS
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-black leading-tight text-ink md:text-6xl">
              讓每一份飼料，都能被看見、被追蹤、被感謝。
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-[#4e5b52]">
              PawPawChain 把浪浪飼料捐贈、收容所簽收、鏈上憑證與公益獎勵整合在同一個流程，讓善意更透明。
            </p>
            <div className="care-note mt-5 max-w-2xl pl-5">
              <p className="text-sm font-black text-ink">Demo 已串接完整 Web3 流程</p>
              <p className="mt-1 text-sm leading-6 text-[#6c5c48]">
                可體驗 Xaman 登入、TrustLine、IPFS 憑證、XRPL Hash、PAWPAW Token 與 NFT 徽章。
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="btn-primary" to="/donate">
                <HeartHandshake size={18} />
                開始捐贈
                <ArrowRight size={17} />
              </Link>
              <Link className="btn-secondary" to="/transparency">
                <SearchCheck size={18} />
                查看透明帳本
              </Link>
            </div>

            <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-bold text-[#637168]">交易證明</p>
                <p className="mt-1 font-black text-leaf">XRPL Hash</p>
              </div>
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-bold text-[#637168]">憑證保存</p>
                <p className="mt-1 font-black text-[#3152a0]">IPFS CID</p>
              </div>
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-bold text-[#637168]">公益獎勵</p>
                <p className="mt-1 font-black text-coral">Token / NFT</p>
              </div>
            </div>
          </div>

          <div className="hero-frame min-h-[420px]">
            <img
              src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1400&q=88"
              alt="收容所裡的狗與貓"
              className="h-full min-h-[420px] w-full object-cover"
            />
            <div className="absolute inset-x-4 bottom-4 z-10 grid gap-3 sm:grid-cols-3">
              <div className="metric-pill">
                <p className="text-xs text-white/75">累計捐贈</p>
                <p className="mt-1 text-2xl font-black">{data.stats.totalWeightKg ?? 0} kg</p>
              </div>
              <div className="metric-pill">
                <p className="text-xs text-white/75">愛心會員</p>
                <p className="mt-1 text-2xl font-black">{data.stats.donorCount ?? 0}</p>
              </div>
              <div className="metric-pill">
                <p className="text-xs text-white/75">合作收容所</p>
                <p className="mt-1 text-2xl font-black">{data.stats.shelterCount ?? 0}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell py-10">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label="累計飼料捐贈" value={`${data.stats.totalWeightKg ?? 0} kg`} hint="以公斤計算實際物資，避免只看金流。" />
          <StatCard icon={UsersRound} label="參與捐贈者" value={data.stats.donorCount ?? 0} hint="每位捐贈者都能取得自己的鏈上紀錄。" />
          <StatCard icon={Warehouse} label="合作收容所" value={data.stats.shelterCount ?? 0} hint="收容所可更新配送狀態與簽收照片。" />
        </div>
      </section>

      <section className="section-shell pb-10">
        <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr_0.9fr] md:items-stretch">
          <div className="photo-tile h-56 md:h-64">
            <img src="https://images.unsplash.com/photo-1601758125946-6ec2ef64daf8?auto=format&fit=crop&w=900&q=82" alt="狗與捐贈物資" />
          </div>
          <div className="panel flex flex-col justify-center bg-[#fff8eb] p-6">
            <p className="kicker">從捐贈到送達，每一步都有跡可循</p>
            <h2 className="mt-3 text-3xl font-black leading-tight">公益不只是完成付款，更需要看見物資真的抵達。</h2>
            <p className="mt-3 leading-7 text-[#6c5c48]">
              平台把捐贈摘要、物流狀態、簽收照片與獎勵發放串成單一紀錄，讓信任感自然累積。
            </p>
          </div>
          <div className="photo-tile h-56 md:h-64">
            <img src="https://images.unsplash.com/photo-1592194996308-7b43878e84a6?auto=format&fit=crop&w=900&q=82" alt="貓咪近照" />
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
            <h2 className="mt-4 text-3xl font-black">近期鏈上紀錄</h2>
            <p className="mt-3 leading-7 text-[#637168]">每筆公開捐贈都保留可驗證的 Hash 與 IPFS metadata，方便追蹤與查核。</p>
            <Link className="btn-secondary mt-5" to="/transparency">
              前往透明帳本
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
                    {donation.feedItem?.name} / {donation.totalWeightKg} kg / {donation.shelter?.name ?? "自動分配"}
                  </p>
                </div>
                <div className="rounded-md bg-[#fff8eb] px-3 py-2 text-right">
                  <p className="text-xs font-bold text-[#637168]">XRPL Hash</p>
                  <p className="max-w-48 truncate text-sm font-black text-leaf">{donation.xrplHash}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell pb-12">
        <div className="panel warm-band grid gap-5 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-black text-coral">
              <CheckCircle2 size={17} />
              Demo Ready
            </div>
            <h2 className="mt-2 text-2xl font-black text-ink">準備好體驗 Web3 公益捐贈了嗎？</h2>
            <p className="mt-2 text-[#6c5c48]">使用 demo 帳號或 Xaman 流程登入，即可試走完整捐贈與憑證流程。</p>
          </div>
          <Link className="btn-primary bg-coral hover:bg-[#c95c42]" to="/auth">
            立即登入
          </Link>
        </div>
      </section>
    </div>
  );
}
