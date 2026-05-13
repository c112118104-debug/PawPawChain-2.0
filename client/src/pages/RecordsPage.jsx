import { useEffect, useState } from "react";
import { FileText, Hash, ShieldCheck } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";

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
          Public Proof
        </p>
        <h1 className="mt-4 text-3xl font-black">捐贈透明紀錄</h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#4e5b52]">查詢每筆飼料的狀態、收容所收貨照片、IPFS 收據、XRPL Hash 與回饋狀態。</p>
      </div>

      <div className="mt-6 grid gap-4">
        {donations.map((donation) => (
          <article key={donation.id} className="panel card-hover overflow-hidden">
            <div className="grid gap-4 p-5 lg:grid-cols-[1fr_260px]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black">{donation.donationNo}</h2>
                  <StatusBadge status={donation.status} label={donation.statusLabel} />
                </div>
                <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
                  <p><span className="text-[#637168]">捐贈日期：</span>{donation.createdAt.slice(0, 10)}</p>
                  <p><span className="text-[#637168]">捐贈品項：</span>{donation.feedItem?.name}</p>
                  <p><span className="text-[#637168]">捐贈數量：</span>{donation.totalWeightKg} kg</p>
                  <p><span className="text-[#637168]">接收單位：</span>{donation.shelter?.name ?? "平台分配"}</p>
                </div>
                <div className="mt-4 grid gap-2 text-sm">
                  <p className="break-all"><span className="text-[#637168]">IPFS 收據：</span>{donation.metadataUri}</p>
                  <p className="break-all"><span className="text-[#637168]">XRPL Hash：</span>{donation.xrplHash}</p>
                  <p><span className="text-[#637168]">回饋狀態：</span>{donation.rewards?.length ? "已發送 Token / NFT" : "待發送"}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {donation.ipfsGatewayUrl ? (
                    <a className="btn-secondary" href={donation.ipfsGatewayUrl} target="_blank" rel="noreferrer">
                      <FileText size={17} />
                      IPFS 收據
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
                  <div className="flex h-full min-h-48 items-center justify-center px-4 text-center text-sm text-[#637168]">
                    收容所尚未上傳收貨照片
                  </div>
                )}
              </div>
            </div>
            {donation.shelterNote ? (
              <div className="border-t border-[#e0dfd7] bg-[#fbfaf5] px-5 py-3 text-sm text-[#4e5b52]">
                收貨備註：{donation.shelterNote}
              </div>
            ) : null}
          </article>
        ))}
        {donations.length === 0 ? (
          <div className="panel p-8 text-center text-[#637168]">
            尚無捐贈紀錄。完成第一筆捐贈後，這裡會顯示完整追蹤資料。
          </div>
        ) : null}
      </div>
    </section>
  );
}
