import { useEffect, useState } from "react";
import { Camera, CheckCircle2, FileText, Hash, ShieldCheck } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";

const timeline = [
  { status: "DONATED", label: "完成捐贈" },
  { status: "ON_CHAIN", label: "寫入 XRPL" },
  { status: "PROCESSING", label: "平台處理" },
  { status: "SHIPPING", label: "配送中" },
  { status: "DELIVERED", label: "收容所收貨" },
  { status: "REWARDED", label: "發送 Token / NFT" }
];

const timelineIndexByStatus = timeline.reduce((acc, item, index) => {
  acc[item.status] = index;
  return acc;
}, {});

function DonationTimeline({ donation }) {
  const currentIndex = timelineIndexByStatus[donation.status] ?? 0;

  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      {timeline.map((item, index) => {
        const done = index <= currentIndex;
        return (
          <div
            key={item.status}
            className={`rounded-md border px-3 py-2 text-xs font-bold ${
              done ? "border-leaf bg-mint text-leaf" : "border-[#eadfce] bg-white/70 text-[#7b857e]"
            }`}
          >
            <div className="mb-1 text-[11px] opacity-75">STEP {String(index + 1).padStart(2, "0")}</div>
            <div className="flex items-center gap-1">
              {done ? <CheckCircle2 size={14} /> : <span className="h-3.5 w-3.5 rounded-full border border-current" />}
              {item.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function RecordsPage() {
  const [donations, setDonations] = useState([]);

  useEffect(() => {
    api.get("/donations").then((response) => setDonations(response.data.donations));
  }, []);

  return (
    <section className="section-shell py-10">
      <div className="panel warm-band p-6">
        <p className="eyebrow w-fit">
          <ShieldCheck size={14} />
          My Donation Proof
        </p>
        <h1 className="mt-4 text-3xl font-black">我的捐贈紀錄</h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#4e5b52]">
          追蹤每一筆飼料從捐贈、上鏈、配送到收容所收貨的進度，也能查看 IPFS 收據、XRPL Hash、Token 與感謝 NFT 回饋。
        </p>
      </div>

      <div className="mt-6 grid gap-4">
        {donations.map((donation) => (
          <article key={donation.id} className="panel card-hover overflow-hidden">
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

                <DonationTimeline donation={donation} />

                <div className="mt-4 grid gap-2 text-sm">
                  <p className="break-all"><span className="text-[#637168]">IPFS 收據：</span>{donation.metadataUri ?? "尚未產生"}</p>
                  <p className="break-all"><span className="text-[#637168]">XRPL Hash：</span>{donation.xrplHash ?? "尚未上鏈"}</p>
                  <p>
                    <span className="text-[#637168]">回饋狀態：</span>
                    {donation.rewards?.length ? "已建立 Token / NFT 回饋紀錄" : "尚未建立回饋"}
                  </p>
                </div>

                {donation.rewards?.length ? (
                  <div className="mt-4 grid gap-2 md:grid-cols-2">
                    {donation.rewards.map((reward) => (
                      <div key={reward.id} className="rounded-md border border-[#eadfce] bg-[#fffaf0] p-3 text-sm">
                        <p className="font-black text-ink">{reward.type === "TOKEN" ? `PAWPAW Token ${reward.amount}` : reward.nftName}</p>
                        <p className="mt-1 text-xs text-[#637168]">狀態：{reward.status}</p>
                        {reward.errorMessage ? <p className="mt-1 text-xs text-coral">錯誤：{reward.errorMessage}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  {donation.ipfsGatewayUrl ? (
                    <a className="btn-secondary" href={donation.ipfsGatewayUrl} target="_blank" rel="noreferrer">
                      <FileText size={17} />
                      查看 IPFS 收據
                    </a>
                  ) : null}
                  {donation.xrplHash ? (
                    <a className="btn-secondary" href={`https://testnet.xrpl.org/transactions/${donation.xrplHash}`} target="_blank" rel="noreferrer">
                      <Hash size={17} />
                      XRPL Explorer
                    </a>
                  ) : null}
                </div>
              </div>

              <div className="min-h-48 overflow-hidden rounded-md border border-[#e0dfd7] bg-[#f2f1ea]">
                {donation.receiptPhotoUrl ? (
                  <img src={uploadUrl(donation.receiptPhotoUrl)} alt="收容所收貨照片" className="h-full min-h-48 w-full object-cover" />
                ) : (
                  <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 px-4 text-center text-sm text-[#637168]">
                    <Camera className="text-[#d8a64e]" size={34} />
                    收容所尚未上傳收貨照片
                  </div>
                )}
              </div>
            </div>
            {donation.shelterNote ? (
              <div className="border-t border-[#e0dfd7] bg-[#fbfaf5] px-5 py-3 text-sm text-[#4e5b52]">
                <span className="font-black text-ink">收貨備註：</span>{donation.shelterNote}
              </div>
            ) : null}
          </article>
        ))}
        {donations.length === 0 ? (
          <div className="panel p-8 text-center text-[#637168]">
            目前還沒有捐贈紀錄。完成第一筆捐贈後，這裡會顯示完整追蹤與鏈上證明。
          </div>
        ) : null}
      </div>
    </section>
  );
}
