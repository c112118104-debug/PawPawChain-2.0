import { useEffect, useMemo, useState } from "react";
import { Camera, ExternalLink, FileText, Hash, SearchCheck, ShieldCheck } from "lucide-react";
import PageHero from "../components/PageHero";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";
import { donationSteps, shortText } from "../lib/labels";

const stepIndexByStatus = donationSteps.reduce((acc, step, index) => {
  acc[step.status] = index;
  return acc;
}, {});

function ProofTimeline({ donation }) {
  const currentIndex = stepIndexByStatus[donation.status] ?? 0;

  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      {donationSteps.map((step, index) => {
        const completed = index <= currentIndex;
        return (
          <div
            key={step.status}
            className={`rounded-md border px-3 py-2 text-xs font-black ${
              completed ? "border-leaf bg-mint text-leaf" : "border-[#eadfce] bg-white/70 text-[#7b857e]"
            }`}
          >
            <span className="block text-[11px] opacity-75">STEP {String(index + 1).padStart(2, "0")}</span>
            {step.label}
          </div>
        );
      })}
    </div>
  );
}

function DonationProofCard({ donation }) {
  return (
    <article className="panel card-hover overflow-hidden">
      <div className="grid gap-5 p-5 lg:grid-cols-[1fr_260px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-black">{donation.donationNo}</h2>
            <StatusBadge status={donation.status} label={donation.statusLabel} />
          </div>

          <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
            <p><span className="text-[#637168]">捐贈日期：</span>{donation.createdAt.slice(0, 10)}</p>
            <p><span className="text-[#637168]">捐贈品項：</span>{donation.feedItem?.name}</p>
            <p><span className="text-[#637168]">捐贈重量：</span>{donation.totalWeightKg} kg</p>
            <p><span className="text-[#637168]">收容所：</span>{donation.shelter?.name ?? "自動分配"}</p>
          </div>

          <ProofTimeline donation={donation} />

          <div className="mt-4 grid gap-2 text-xs md:grid-cols-2">
            <div className="rounded-md border border-[#eadfce] bg-[#fffaf0] p-3">
              <div className="flex items-center gap-2 font-black text-ink">
                <Hash size={15} />
                XRPL 交易 Hash
              </div>
              <p className="mt-2 break-all font-mono text-[#4e5b52]">{shortText(donation.xrplHash, 16, 10)}</p>
            </div>
            <div className="rounded-md border border-[#eadfce] bg-[#fffaf0] p-3">
              <div className="flex items-center gap-2 font-black text-ink">
                <FileText size={15} />
                IPFS 憑證
              </div>
              <p className="mt-2 break-all font-mono text-[#4e5b52]">{shortText(donation.metadataUri, 18, 8)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {donation.ipfsGatewayUrl ? (
              <a className="btn-secondary" href={donation.ipfsGatewayUrl} target="_blank" rel="noreferrer">
                <FileText size={17} />
                查看 IPFS
              </a>
            ) : null}
            {donation.xrplHash ? (
              <a className="btn-secondary" href={`https://testnet.xrpl.org/transactions/${donation.xrplHash}`} target="_blank" rel="noreferrer">
                <ExternalLink size={17} />
                查看 XRPL
              </a>
            ) : null}
          </div>
        </div>

        <div className="overflow-hidden rounded-md border border-[#eadfce] bg-[#f2f1ea]">
          {donation.receiptPhotoUrl ? (
            <img src={uploadUrl(donation.receiptPhotoUrl)} alt="收容所簽收照片" className="h-full min-h-56 w-full object-cover" />
          ) : (
            <div className="flex h-full min-h-56 flex-col items-center justify-center gap-3 p-5 text-center text-sm text-[#637168]">
              <Camera className="text-[#d8a64e]" size={36} />
              等待收容所上傳簽收照片
            </div>
          )}
        </div>
      </div>

      {donation.shelterNote ? (
        <div className="border-t border-[#eadfce] bg-[#fbfaf5] px-5 py-3 text-sm text-[#4e5b52]">
          <span className="font-black text-ink">收容所備註：</span>{donation.shelterNote}
        </div>
      ) : null}
    </article>
  );
}

export default function TransparencyPage() {
  const [data, setData] = useState({ stats: {}, donations: [] });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    api.get("/public/transparency").then((response) => setData(response.data));
  }, []);

  const donations = useMemo(() => {
    return data.donations.filter((donation) => {
      const keyword = query.trim().toLowerCase();
      const keywordMatch = keyword
        ? [donation.donationNo, donation.feedItem?.name, donation.shelter?.name, donation.xrplHash, donation.metadataUri]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(keyword))
        : true;
      const statusMatch = status ? donation.status === status : true;
      return keywordMatch && statusMatch;
    });
  }, [data.donations, query, status]);

  return (
    <>
      <PageHero
        eyebrow="Transparent Donation Ledger"
        icon={SearchCheck}
        title="公開透明帳本"
        description="查詢每一筆公開捐贈的物資、收容所、鏈上交易與簽收憑證。"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-bold text-[#637168]">累計公斤</p>
            <p className="mt-1 text-3xl font-black">{data.stats.totalWeightKg ?? 0}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-bold text-[#637168]">上鏈筆數</p>
            <p className="mt-1 text-3xl font-black text-leaf">{data.stats.onChainCount ?? 0}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-bold text-[#637168]">簽收照片</p>
            <p className="mt-1 text-3xl font-black text-coral">{data.stats.photoCount ?? 0}</p>
          </div>
        </div>
      </PageHero>

      <section className="section-shell py-10">
        <div className="panel grid gap-3 p-4 md:grid-cols-[1fr_220px]">
          <label className="grid gap-2 text-sm font-bold">
            搜尋捐贈編號、品項、收容所或 Hash
            <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="例如 DON2026、貓糧、XRPL Hash" />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            狀態
            <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">全部狀態</option>
              <option value="DONATED">捐贈成立</option>
              <option value="ON_CHAIN">已上鏈</option>
              <option value="PROCESSING">整理中</option>
              <option value="SHIPPING">配送中</option>
              <option value="DELIVERED">已送達</option>
              <option value="REWARDED">已發放獎勵</option>
            </select>
          </label>
        </div>

        <div className="mt-6 grid gap-4">
          {donations.map((donation) => (
            <DonationProofCard key={donation.id} donation={donation} />
          ))}
          {donations.length === 0 ? <div className="panel p-8 text-center text-[#637168]">找不到符合條件的捐贈紀錄，請調整搜尋或篩選條件。</div> : null}
        </div>

        <div className="mt-6 care-note pl-5">
          <div className="flex items-center gap-2 font-black">
            <ShieldCheck className="text-leaf" size={18} />
            隱私提醒
          </div>
          <p className="mt-2 text-sm leading-6 text-[#6c5c48]">公開帳本僅顯示捐贈摘要、交易與收容所資訊，不公開捐贈者 Email 或電話。</p>
        </div>
      </section>
    </>
  );
}
