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
            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
              completed ? "border-primary bg-primary-container/30 text-primary" : "border-outline-variant bg-white text-on-surface-variant"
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
            <h2 className="font-display text-xl font-black">{donation.donationNo}</h2>
            <StatusBadge status={donation.status} label={donation.statusLabel} />
          </div>

          <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
            <p><span className="text-on-surface-variant">捐贈日期：</span>{donation.createdAt.slice(0, 10)}</p>
            <p><span className="text-on-surface-variant">捐贈品項：</span>{donation.feedItem?.name}</p>
            <p><span className="text-on-surface-variant">捐贈重量：</span>{donation.totalWeightKg} kg</p>
            <p><span className="text-on-surface-variant">收容所：</span>{donation.shelter?.name ?? "自動分配"}</p>
          </div>

          <ProofTimeline donation={donation} />

          <div className="mt-4 grid gap-2 text-xs md:grid-cols-2">
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3">
              <div className="flex items-center gap-2 font-black text-on-surface">
                <Hash size={15} />
                XRPL Hash
              </div>
              <p className="mt-2 break-all font-mono text-primary">{shortText(donation.xrplHash, 16, 10)}</p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3">
              <div className="flex items-center gap-2 font-black text-on-surface">
                <FileText size={15} />
                IPFS 憑證
              </div>
              <p className="mt-2 break-all font-mono text-primary">{shortText(donation.metadataUri, 18, 8)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {donation.ipfsGatewayUrl ? (
              <a className="btn-secondary" href={donation.ipfsGatewayUrl} target="_blank" rel="noreferrer">
                <FileText size={17} />
                IPFS
              </a>
            ) : null}
            {donation.xrplHash ? (
              <a className="btn-secondary" href={`https://testnet.xrpl.org/transactions/${donation.xrplHash}`} target="_blank" rel="noreferrer">
                <ExternalLink size={17} />
                XRPL
              </a>
            ) : null}
          </div>
        </div>

        <div className="h-56 w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container lg:h-64 lg:w-[260px]">
          {donation.receiptPhotoUrl ? (
            <img src={uploadUrl(donation.receiptPhotoUrl)} alt="收容所簽收照片" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-5 text-center text-sm text-on-surface-variant">
              <Camera className="text-primary" size={36} />
              等待收容所上傳簽收照片
            </div>
          )}
        </div>
      </div>

      {donation.shelterNote ? (
        <div className="border-t border-outline-variant bg-surface-container-low px-5 py-3 text-sm text-on-surface-variant">
          <span className="font-black text-on-surface">收容所備註：</span>{donation.shelterNote}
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
        title="每一份愛心，都有跡可循。"
        description="公開帳本顯示捐贈摘要、收容所、鏈上 Hash 與 IPFS 憑證，讓公益流程可以被驗證。"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <StatMini label="累計公斤" value={data.stats.totalWeightKg ?? 0} />
          <StatMini label="上鏈筆數" value={data.stats.onChainCount ?? 0} />
          <StatMini label="簽收照片" value={data.stats.photoCount ?? 0} />
        </div>
      </PageHero>

      <section className="section-shell py-12">
        <div className="panel grid gap-3 p-4 md:grid-cols-[1fr_220px]">
          <label className="grid gap-2 text-sm font-bold">
            搜尋捐贈編號、收容所、品項或 Hash
            <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="例如 DON2026、XRPL Hash" />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            狀態
            <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">全部狀態</option>
              <option value="DONATED">已捐贈</option>
              <option value="ON_CHAIN">已上鏈</option>
              <option value="PROCESSING">整理中</option>
              <option value="SHIPPING">運送中</option>
              <option value="DELIVERED">已送達</option>
              <option value="REWARDED">已獎勵</option>
            </select>
          </label>
        </div>

        <div className="mt-6 grid gap-4">
          {donations.map((donation) => (
            <DonationProofCard key={donation.id} donation={donation} />
          ))}
          {donations.length === 0 ? <div className="panel p-8 text-center text-on-surface-variant">找不到符合條件的捐贈紀錄，請調整搜尋或篩選條件。</div> : null}
        </div>

        <div className="mt-6 care-note pl-5">
          <div className="flex items-center gap-2 font-black">
            <ShieldCheck className="text-primary" size={18} />
            隱私提醒
          </div>
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">公開帳本僅顯示捐贈摘要、交易與收容所資訊，不公開捐贈者 Email 或電話。</p>
        </div>
      </section>
    </>
  );
}

function StatMini({ label, value }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-white/80 px-4 py-3 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.08em] text-on-surface-variant">{label}</p>
      <p className="mt-1 font-display text-3xl font-black text-primary">{value}</p>
    </div>
  );
}
