import { useEffect, useState } from "react";
import { Camera, Save } from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";

const statuses = [
  ["PENDING", "待確認"],
  ["DONATED", "已完成捐贈"],
  ["PROCESSING", "處理中"],
  ["SHIPPING", "配送中"],
  ["DELIVERED", "已送達"],
  ["ON_CHAIN", "已上鏈"],
  ["REWARDED", "已發送憑證"]
];

export default function ShelterDashboard() {
  const [donations, setDonations] = useState([]);
  const [notes, setNotes] = useState({});

  const load = () => api.get("/shelter/donations").then((response) => setDonations(response.data.donations));

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (donation, status) => {
    await api.patch(`/shelter/donations/${donation.id}/status`, {
      status,
      shelterNote: notes[donation.id] ?? donation.shelterNote
    });
    await load();
  };

  const uploadPhoto = async (donation, file) => {
    const form = new FormData();
    form.append("photo", file);
    form.append("shelterNote", notes[donation.id] ?? donation.shelterNote ?? "");
    await api.post(`/shelter/donations/${donation.id}/receipt-photo`, form);
    await load();
  };

  return (
    <section className="section-shell py-10">
      <div className="panel warm-band p-6">
        <h1 className="text-3xl font-black">收容所後台</h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#4e5b52]">查看收到的捐贈訂單、更新狀態、上傳收貨照片與填寫收貨備註。</p>
      </div>

      <div className="mt-6 grid gap-4">
        {donations.map((donation) => (
          <article key={donation.id} className="panel card-hover p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold">{donation.donationNo}</h2>
                  <StatusBadge status={donation.status} label={donation.statusLabel} />
                </div>
                <p className="mt-2 text-sm text-[#637168]">
                  {donation.feedItem?.name} · {donation.totalWeightKg} kg · 捐贈者 {donation.user?.name}
                </p>
              </div>
              <select className="input max-w-56" value={donation.status} onChange={(event) => updateStatus(donation, event.target.value)}>
                {statuses.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
              <label className="grid gap-2 text-sm font-semibold">
                收貨備註
                <input
                  className="input"
                  value={notes[donation.id] ?? donation.shelterNote ?? ""}
                  onChange={(event) => setNotes({ ...notes, [donation.id]: event.target.value })}
                  placeholder="例如：已收到並完成入庫"
                />
              </label>
              <button className="btn-secondary" type="button" onClick={() => updateStatus(donation, donation.status)}>
                <Save size={17} />
                儲存備註
              </button>
              <label className="btn-primary cursor-pointer">
                <Camera size={17} />
                上傳照片
                <input className="sr-only" type="file" accept="image/*" onChange={(event) => event.target.files?.[0] && uploadPhoto(donation, event.target.files[0])} />
              </label>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
