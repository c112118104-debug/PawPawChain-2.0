import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, ClipboardList, Save } from "lucide-react";
import PageHero from "../components/PageHero";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";
import { getFeedItemName, getStatusLabel } from "../lib/labels";

const editableStatuses = [
  "PROCESSING",
  "SHIPPING",
  "DELIVERED"
];

export default function ShelterDashboard() {
  const { t } = useTranslation();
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
      setNoteMessages((current) => ({ ...current, [donation.id]: t("shelterPage.noteSaved") }));
    } catch (error) {
      setNoteMessages((current) => ({
        ...current,
        [donation.id]: error.response?.data?.message ?? t("shelterPage.noteSaveFailed")
      }));
    } finally {
      setSavingNotes((current) => ({ ...current, [donation.id]: false }));
    }
  };

  return (
    <>
      <PageHero
        eyebrow={t("shelterPage.eyebrow")}
        icon={ClipboardList}
        title={t("shelterPage.heroTitle")}
        description={t("shelterPage.heroDescription")}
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
                      <StatusBadge status={donation.status} label={getStatusLabel(t, donation.status, donation.statusLabel)} />
                    </div>
                    <p className="mt-2 text-sm text-on-surface-variant">
                      {t("shelterPage.donorLine", { item: getFeedItemName(t, donation.feedItem), weight: donation.totalWeightKg, donor: donation.user?.name })}
                    </p>
                  </div>
                  <select
                    className="input max-w-56"
                    value={editableStatuses.includes(donation.status) ? donation.status : ""}
                    onChange={(event) => event.target.value && updateStatus(donation, event.target.value)}
                    aria-label={t("shelterPage.updateStatus")}
                  >
                    <option value="" disabled>{t("shelterPage.currentStatus", { status: getStatusLabel(t, donation.status, donation.status) })}</option>
                    {editableStatuses.map((value) => (
                      <option key={value} value={value}>{getStatusLabel(t, value)}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                  <label className="grid gap-2 text-sm font-bold">
                    {t("shelterPage.noteLabel")}
                    <input
                      className="input"
                      value={notes[donation.id] ?? donation.shelterNote ?? ""}
                      onChange={(event) => setNotes({ ...notes, [donation.id]: event.target.value })}
                      placeholder={t("shelterPage.notePlaceholder")}
                    />
                  </label>
                  <button className="btn-secondary" type="button" onClick={() => saveNote(donation)} disabled={savingNotes[donation.id]}>
                    <Save size={17} />
                    {savingNotes[donation.id] ? t("common.saving") : t("shelterPage.saveNote")}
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
                          alt={t("shelterPage.receiptAlt", { donationNo: donation.donationNo })}
                          className="h-full w-full object-cover"
                          onError={() => setPhotoErrors((current) => ({ ...current, [donation.id]: true }))}
                        />
                      ) : (
                        <div className="grid place-items-center gap-2 px-3 text-center text-xs font-bold text-on-surface-variant">
                          <Camera className="text-primary" size={28} />
                          {donation.receiptPhotoUrl ? t("shelterPage.photoLoadFailed") : t("shelterPage.photoNotUploaded")}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-black text-on-surface">{t("shelterPage.receiptPhoto")}</p>
                      <p className="mt-1 text-xs leading-5 text-on-surface-variant">
                        {t("shelterPage.receiptHelp")}
                      </p>
                      <label className="btn-primary mt-3 inline-flex cursor-pointer">
                        <Camera size={17} />
                        {photoErrors[donation.id] ? t("shelterPage.reuploadPhoto") : donation.receiptPhotoUrl ? t("shelterPage.replacePhoto") : t("shelterPage.uploadPhoto")}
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
          {donations.length === 0 ? <div className="panel p-8 text-center text-on-surface-variant">{t("shelterPage.empty")}</div> : null}
        </div>
      </section>
    </>
  );
}
