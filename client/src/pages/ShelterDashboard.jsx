import { useEffect, useState } from "react";
import { Camera, ClipboardList, Save } from "lucide-react";
import PageHero from "../components/PageHero";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";

const statusLabels = {
  PENDING: "等待處理",
  DONATED: "已捐贈",
  PROCESSING: "整理中",
  SHIPPING: "運送中",
  DELIVERED: "已送達",
  ON_CHAIN: "已上鏈",
  REWARDED: "已獎勵"
};

const editableStatuses = [
  ["PROCESSING", "整理中"],
  ["SHIPPING", "運送中"],
  ["DELIVERED", "已送達"]
];

export default function ShelterDashboard() {
  const [donations, setDonations] = useState([]);
  const [notes, setNotes] = useState({});
  const [photoErrors, setPhotoErrors] = useState({});
  const [savingNotes, setSavingNotes] = useState({});
  const [noteMessages, setNoteMessages] = useState({});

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
    setPhotoErrors((current) => ({ ...current, [donation.id]: false }));
    await load();
  };

  const saveNote = async (donation) => {
    setSavingNotes((current) => ({ ...current, [donation.id]: true }));
    setNoteMessages((current) => ({ ...current, [donation.id]: "" }));

    try {
      await updateStatus(donation, donation.status);
      setNoteMessages((current) => ({ ...current, [donation.id]: "備註已儲存。" }));
    } catch (error) {
      setNoteMessages((current) => ({
        ...current,
        [donation.id]: error.response?.data?.message ?? "備註儲存失敗，請稍後再試。"
      }));
    } finally {
      setSavingNotes((current) => ({ ...current, [donation.id]: false }));
    }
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
          {donations.map((donation) => {
            const canUploadReceipt = donation.status === "DELIVERED";
            const hasPhoto = Boolean(donation.receiptPhotoUrl) && !photoErrors[donation.id];

            return (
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
                  <select
                    className="input max-w-56"
                    value={editableStatuses.some(([value]) => value === donation.status) ? donation.status : ""}
                    onChange={(event) => event.target.value && updateStatus(donation, event.target.value)}
                    aria-label="更新物資狀態"
                  >
                    <option value="" disabled>目前狀態：{statusLabels[donation.status] ?? donation.status}</option>
                    {editableStatuses.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                  <label className="grid gap-2 text-sm font-bold">
                    收容所備註
                    <input
                      className="input"
                      value={notes[donation.id] ?? donation.shelterNote ?? ""}
                      onChange={(event) => setNotes({ ...notes, [donation.id]: event.target.value })}
                      placeholder="例如：已收貨，物資已入庫"
                    />
                  </label>
                  <button className="btn-secondary" type="button" onClick={() => saveNote(donation)} disabled={savingNotes[donation.id]}>
                    <Save size={17} />
                    {savingNotes[donation.id] ? "儲存中..." : "儲存備註"}
                  </button>
                </div>
                {noteMessages[donation.id] ? (
                  <p className="mt-2 text-sm font-bold text-primary">
                    {noteMessages[donation.id]}
                  </p>
                ) : null}

                {canUploadReceipt ? (
                  <div className="mt-4 grid gap-3 rounded-xl border border-outline-variant bg-surface-container-low p-3 md:grid-cols-[160px_1fr] md:items-center">
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-outline-variant bg-white">
                      {hasPhoto ? (
                        <img
                          src={uploadUrl(donation.receiptPhotoUrl)}
                          alt={`${donation.donationNo} 簽收照片`}
                          className="h-full w-full object-cover"
                          onError={() => setPhotoErrors((current) => ({ ...current, [donation.id]: true }))}
                        />
                      ) : (
                        <div className="grid place-items-center gap-2 px-3 text-center text-xs font-bold text-on-surface-variant">
                          <Camera className="text-primary" size={28} />
                          {donation.receiptPhotoUrl ? "照片載入失敗，請重新上傳" : "尚未上傳照片"}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-black text-on-surface">簽收照片</p>
                      <p className="mt-1 text-xs leading-5 text-on-surface-variant">
                        物資送達後上傳照片，捐贈者會在捐贈紀錄中看到這張證明。
                      </p>
                      <label className="btn-primary mt-3 inline-flex cursor-pointer">
                        <Camera size={17} />
                        {photoErrors[donation.id] ? "重新上傳照片" : donation.receiptPhotoUrl ? "更換照片" : "上傳照片"}
                        <input
                          className="sr-only"
                          type="file"
                          accept="image/*"
                          onChange={(event) => event.target.files?.[0] && uploadPhoto(donation, event.target.files[0])}
                        />
                      </label>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
          {donations.length === 0 ? <div className="panel p-8 text-center text-on-surface-variant">目前沒有需要處理的捐贈紀錄。</div> : null}
        </div>
      </section>
    </>
  );
}
