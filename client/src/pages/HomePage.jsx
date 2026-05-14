import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Blocks, CheckCircle2, DatabaseZap, HeartHandshake, PackageCheck, SearchCheck, ShieldCheck, Sparkles, UsersRound, Warehouse } from "lucide-react";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";

const web3Features = [
  {
    icon: DatabaseZap,
    title: "XRPL Testnet 公開摘要",
    body: "每筆捐贈會產生公開摘要並寫入 XRPL Testnet，捐贈者可以用交易 Hash 查驗紀錄是否存在。"
  },
  {
    icon: Blocks,
    title: "Pinata / IPFS 收據",
    body: "捐贈收據、NFT metadata 與收貨證明可保存到 IPFS，降低傳統表單紀錄不易查詢的問題。"
  },
  {
    icon: Award,
    title: "PAWPAW Token 與感謝 NFT",
    body: "完成捐贈後，平台依飼料重量發送 PAWPAW Token，並建立公益徽章 NFT 作為參與證明。"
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
              PawPawChain 透過 Web3 與區塊鏈技術，打造透明、可信任的流浪動物飼料捐贈平台。
            </p>
            <div className="care-note mt-5 max-w-2xl pl-5">
              <p className="text-sm font-bold text-ink">我們把捐贈流程拆成可追蹤的證明。</p>
              <p className="mt-1 text-sm leading-6 text-[#6c5c48]">
                使用者可以查看捐贈狀態、收容所收貨照片、IPFS 收據、XRPL Hash，以及 PAWPAW Token / NFT 回饋紀錄。
              </p>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link className="btn-primary" to="/donate">
                <HeartHandshake size={18} />
                立即捐贈飼料
                <ArrowRight size={17} />
              </Link>
              <Link className="btn-secondary" to="/transparency">
                <SearchCheck size={18} />
                查看透明紀錄
              </Link>
            </div>

            <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-semibold text-[#637168]">鏈上驗證</p>
                <p className="mt-1 font-black text-leaf">XRPL Hash</p>
              </div>
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-semibold text-[#637168]">收據保存</p>
                <p className="mt-1 font-black text-[#3152a0]">IPFS CID</p>
              </div>
              <div className="rounded-md border border-[#eadfce] bg-white/80 p-3 shadow-sm">
                <p className="text-xs font-semibold text-[#637168]">公益回饋</p>
                <p className="mt-1 font-black text-coral">Token / NFT</p>
              </div>
            </div>
          </div>

          <div className="hero-frame min-h-[420px]">
            <img
              src="https://images.unsplash.com/photo-1450778869180-41d0601e046e?auto=format&fit=crop&w=1400&q=88"
              alt="收容動物與照護者"
              className="h-full min-h-[420px] w-full object-cover"
            />
            <div className="absolute inset-x-4 bottom-4 z-10 grid gap-3 sm:grid-cols-3">
              <div className="metric-pill">
                <p className="text-xs text-white/75">累積捐贈</p>
                <p className="mt-1 text-2xl font-black">{data.stats.totalWeightKg ?? 0} kg</p>
              </div>
              <div className="metric-pill">
                <p className="text-xs text-white/75">捐贈人次</p>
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
          <StatCard icon={PackageCheck} label="累積捐贈飼料" value={`${data.stats.totalWeightKg ?? 0} kg`} hint="平台已建立可追蹤的捐贈紀錄" />
          <StatCard icon={UsersRound} label="累積捐贈人次" value={data.stats.donorCount ?? 0} hint="每位捐贈者都能查看自己的公益證明" />
          <StatCard icon={Warehouse} label="合作收容所" value={data.stats.shelterCount ?? 0} hint="收容所可回報收貨照片與備註" />
        </div>
      </section>

      <section className="section-shell pb-10">
        <div className="grid gap-4 md:grid-cols-[0.9fr_1.1fr_0.9fr] md:items-stretch">
          <div className="photo-tile h-56 md:h-64">
            <img src="https://images.unsplash.com/photo-1601758125946-6ec2ef64daf8?auto=format&fit=crop&w=900&q=82" alt="被照護的狗狗" />
          </div>
          <div className="panel flex flex-col justify-center bg-[#fff8eb] p-6">
            <p className="text-sm font-bold text-coral">公益平台最重要的不是熱鬧，而是可信。</p>
            <h2 className="mt-3 text-3xl font-black leading-tight">從捐贈、配送、收貨到鏈上證明，每一步都能回頭查。</h2>
            <p className="mt-3 leading-7 text-[#6c5c48]">
              平台只把公開摘要寫入區塊鏈，個資保留在資料庫中；公開頁則提供可驗證的紀錄，兼顧透明與隱私。
            </p>
          </div>
          <div className="photo-tile h-56 md:h-64">
            <img src="https://images.unsplash.com/photo-1592194996308-7b43878e84a6?auto=format&fit=crop&w=900&q=82" alt="貓咪等待照護" />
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
              首頁顯示近期捐贈狀態；完整紀錄可以到透明紀錄頁搜尋與查驗。
            </p>
            <Link className="btn-secondary mt-5" to="/transparency">
              查看完整透明紀錄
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
                    {donation.feedItem?.name} / {donation.totalWeightKg} kg / {donation.shelter?.name ?? "平台分配"}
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
              Demo Ready
            </div>
            <h2 className="mt-2 text-2xl font-black text-ink">用一個完整流程展示 Web3 公益捐贈。</h2>
            <p className="mt-2 text-[#6c5c48]">一般登入、Xaman 登入、TrustLine、捐贈、IPFS、XRPL、Token、NFT 與後台管理都能串成一條展示故事線。</p>
          </div>
          <Link className="btn-primary bg-coral hover:bg-[#c95c42]" to="/auth">
            立即開始
          </Link>
        </div>
      </section>
    </div>
  );
}
