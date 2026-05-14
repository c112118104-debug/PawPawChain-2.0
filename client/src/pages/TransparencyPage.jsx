import { useEffect, useMemo, useState } from "react";
import { Camera, ExternalLink, FileText, Hash, SearchCheck, ShieldCheck } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";

const proofSteps = [
  { status: "DONATED", label: "完成捐贈" },
  { status: "ON_CHAIN", label: "寫入 XRPL" },
  { status: "PROCESSING", label: "平台處理" },
  { status: "SHIPPING", label: "配送中" },
  { status: "DELIVERED", label: "收容所收貨" },
  { status: "REWARDED", label: "發送憑證" }
];

const stepIndexByStatus = proofSteps.reduce((acc, step, index) => {
  acc[step.status] = index;
  return acc;
}, {});

function shortText(value, head = 12, tail = 8) {
  if (!value) return "-";
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

function ProofTimeline({ donation }) {
  const currentIndex = stepIndexByStatus[donation.status] ?? 0;

  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      {proofSteps.map((step, index) => {
        const completed = index <= currentIndex;
        return (
          <div
            key={step.status}
            className={`rounded-md border px-3 py-2 text-xs font-bold ${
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
            <p><span className="text-[#637168]">接收單位：</span>{donation.shelter?.name ?? "平台分配"}</p>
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
                IPFS 收據
              </div>
              <p className="mt-2 break-all font-mono text-[#4e5b52]">{shortText(donation.metadataUri, 18, 8)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {donation.ipfsGatewayUrl ? (
              <a className="btn-secondary" href={donation.ipfsGatewayUrl} target="_blank" rel="noreferrer">
                <FileText size={17} />
                查看 IPFS 收據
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
            <img src={uploadUrl(donation.receiptPhotoUrl)} alt="收容所收貨照片" className="h-full min-h-56 w-full object-cover" />
          ) : (
            <div className="flex h-full min-h-56 flex-col items-center justify-center gap-3 p-5 text-center text-sm text-[#637168]">
              <Camera className="text-[#d8a64e]" size={36} />
              收容所尚未上傳收貨照片
            </div>
          )}
        </div>
      </div>

      {donation.shelterNote ? (
        <div className="border-t border-[#eadfce] bg-[#fbfaf5] px-5 py-3 text-sm text-[#4e5b52]">
          <span className="font-black text-ink">收貨備註：</span>{donation.shelterNote}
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
    <section className="section-shell py-10">
      <div className="panel warm-band grid gap-5 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="eyebrow w-fit">
            <SearchCheck size={14} />
            Transparent Donation Ledger
          </p>
          <h1 className="mt-4 text-3xl font-black">公開透明紀錄</h1>
          <p className="mt-2 max-w-2xl leading-7 text-[#6c5c48]">
            不需要登入也能查詢每一筆捐贈的品項、重量、接收收容所、IPFS 收據、XRPL Hash 與收貨照片。
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">累積公斤</p>
            <p className="mt-1 text-3xl font-black">{data.stats.totalWeightKg ?? 0}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">已上鏈</p>
            <p className="mt-1 text-3xl font-black text-leaf">{data.stats.onChainCount ?? 0}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">收貨照片</p>
            <p className="mt-1 text-3xl font-black text-coral">{data.stats.photoCount ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="panel mt-5 grid gap-3 p-4 md:grid-cols-[1fr_220px]">
        <label className="grid gap-2 text-sm font-semibold">
          搜尋捐贈編號、收容所、品項或 Hash
          <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="例如 DON2026、貓飼料、高雄、XRPL Hash" />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          狀態
          <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">全部狀態</option>
            <option value="DONATED">已完成捐贈</option>
            <option value="ON_CHAIN">已上鏈</option>
            <option value="PROCESSING">處理中</option>
            <option value="SHIPPING">配送中</option>
            <option value="DELIVERED">已送達</option>
            <option value="REWARDED">已發送憑證</option>
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-4">
        {donations.map((donation) => (
          <DonationProofCard key={donation.id} donation={donation} />
        ))}
        {donations.length === 0 ? (
          <div className="panel p-8 text-center text-[#637168]">
            沒有符合條件的捐贈紀錄，請換個關鍵字或狀態再試一次。
          </div>
        ) : null}
      </div>

      <div className="mt-6 care-note pl-5">
        <div className="flex items-center gap-2 font-black">
          <ShieldCheck className="text-leaf" size={18} />
          隱私設計
        </div>
        <p className="mt-2 text-sm leading-6 text-[#6c5c48]">
          公開頁只顯示捐贈摘要與可驗證證明，不公開捐贈者 Email、電話或完整個資。
        </p>
      </div>
    </section>
  );
}
