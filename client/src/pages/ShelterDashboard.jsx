import { useEffect, useState } from "react";
import { Camera, ClipboardList, Save } from "lucide-react";
import PageHero from "../components/PageHero";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";

const statuses = [
  ["PENDING", "等待處理"],
  ["DONATED", "已捐贈"],
  ["PROCESSING", "整理中"],
  ["SHIPPING", "運送中"],
  ["DELIVERED", "已送達"],
  ["ON_CHAIN", "已上鏈"],
  ["REWARDED", "已獎勵"]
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
    <>
      <PageHero
        eyebrow="Shelter Console"
        icon={ClipboardList}
        title="收容所管理後台"
        description="更新物資狀態、補上簽收照片與備註，讓捐贈者可以從透明帳本看到實際送達進度。"
      />

      <section className="section-shell py-12">
        <div className="grid gap-4">
          {donations.map((donation) => (
            <article key={donation.id} className="panel card-hover p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-black">{donation.donationNo}</h2>
                    <StatusBadge status={donation.status} label={donation.statusLabel} />
                  </div>
                  <p className="mt-2 text-sm text-on-surface-variant">
                    {donation.feedItem?.name} / {donation.totalWeightKg} kg / 捐贈者 {donation.user?.name}
                  </p>
                </div>
                <select className="input max-w-56" value={donation.status} onChange={(event) => updateStatus(donation, event.target.value)}>
                  {statuses.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
                <label className="grid gap-2 text-sm font-bold">
                  收容所備註
                  <input
                    className="input"
                    value={notes[donation.id] ?? donation.shelterNote ?? ""}
                    onChange={(event) => setNotes({ ...notes, [donation.id]: event.target.value })}
                    placeholder="例如：已收貨，物資已入庫"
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
          {donations.length === 0 ? <div className="panel p-8 text-center text-on-surface-variant">目前沒有需要處理的捐贈紀錄。</div> : null}
        </div>
      </section>
    </>
  );
}
