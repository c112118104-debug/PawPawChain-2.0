import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, ExternalLink, FileText, Hash, SearchCheck, ShieldCheck } from "lucide-react";
import FilterDropdown from "../components/FilterDropdown";
import PageHero from "../components/PageHero";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";
import { getDonationChainProof } from "../lib/chainProof";
import { donationSteps, getDonationStepLabel, getFeedItemName, getStatusLabel, shortText } from "../lib/labels";

const stepIndexByStatus = donationSteps.reduce((acc, step, index) => {
  acc[step.status] = index;
  return acc;
}, {});

function ProofTimeline({ donation }) {
  const { t } = useTranslation();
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
            {getDonationStepLabel(t, step, donation)}
          </div>
        );
      })}
    </div>
  );
}

function DonationProofCard({ donation }) {
  const { t } = useTranslation();
  const chainProof = getDonationChainProof(donation);

  return (
    <article className="panel card-hover overflow-hidden">
      <div className="grid gap-5 p-5 lg:grid-cols-[1fr_260px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-black">{donation.donationNo}</h2>
            <StatusBadge status={donation.status} label={getStatusLabel(t, donation.status, donation.statusLabel)} />
          </div>

          <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
            <p><span className="text-on-surface-variant">{t("transparency.donationDate")}</span>{donation.createdAt.slice(0, 10)}</p>
            <p><span className="text-on-surface-variant">{t("transparency.donationItem")}</span>{getFeedItemName(t, donation.feedItem)}</p>
            <p><span className="text-on-surface-variant">{t("transparency.donationWeight")}</span>{donation.totalWeightKg} kg</p>
            <p><span className="text-on-surface-variant">{t("transparency.shelter")}</span>{donation.shelter?.name ?? t("common.autoAssign")}</p>
          </div>

          <ProofTimeline donation={donation} />

          <div className="mt-4 grid gap-2 text-xs md:grid-cols-2">
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3">
              <div className="flex items-center gap-2 font-black text-on-surface">
                <Hash size={15} />
                {chainProof.label}
              </div>
              <p className="mt-2 break-all font-mono text-primary">{chainProof.shortHash ?? "-"}</p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-3">
              <div className="flex items-center gap-2 font-black text-on-surface">
                <FileText size={15} />
                {t("transparency.ipfsProof")}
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
            {chainProof.explorerUrl ? (
              <a className="btn-secondary" href={chainProof.explorerUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={17} />
                {chainProof.label.replace(" Hash", "")}
              </a>
            ) : null}
          </div>
        </div>

        <div className="h-56 w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container lg:h-64 lg:w-[260px]">
          {donation.receiptPhotoUrl ? (
            <img src={uploadUrl(donation.receiptPhotoUrl)} alt={t("transparency.receiptAlt")} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-5 text-center text-sm text-on-surface-variant">
              <Camera className="text-primary" size={36} />
              {t("transparency.waitingPhoto")}
            </div>
          )}
        </div>
      </div>

      {donation.shelterNote ? (
        <div className="border-t border-outline-variant bg-surface-container-low px-5 py-3 text-sm text-on-surface-variant">
          <span className="font-black text-on-surface">{t("transparency.shelterNote")}</span>{donation.shelterNote}
        </div>
      ) : null}
    </article>
  );
}

export default function TransparencyPage() {
  const { t } = useTranslation();
  const [data, setData] = useState({ stats: {}, donations: [] });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const statusOptions = useMemo(
    () => [
      { value: "", label: t("transparency.allStatus") },
      ...["DONATED", "ON_CHAIN", "PROCESSING", "SHIPPING", "DELIVERED", "REWARDED"].map((value) => ({
        value,
        label: getStatusLabel(t, value)
      }))
    ],
    [t]
  );

  useEffect(() => {
    api.get("/public/transparency").then((response) => setData(response.data));
  }, []);

  const donations = useMemo(() => {
    return data.donations.filter((donation) => {
      const keyword = query.trim().toLowerCase();
      const keywordMatch = keyword
        ? [donation.donationNo, donation.feedItem?.name, donation.shelter?.name, donation.xrplHash, donation.paymentTxHash, donation.metadataUri]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(keyword))
        : true;
      const statusMatch = status ? donation.status === status : true;
      return keywordMatch && statusMatch;
    });
  }, [data.donations, query, status]);

  return (
    <>
      <PageHero eyebrow={t("transparency.eyebrow")} icon={SearchCheck} title={t("transparency.heroTitle")} description={t("transparency.heroDescription")}>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatMini label={t("transparency.statsWeight")} value={data.stats.totalWeightKg ?? 0} />
          <StatMini label={t("transparency.statsOnChain")} value={data.stats.onChainCount ?? 0} />
          <StatMini label={t("transparency.statsPhotos")} value={data.stats.photoCount ?? 0} />
        </div>
      </PageHero>

      <section className="section-shell py-12">
        <div className="panel grid gap-3 p-4 md:grid-cols-[1fr_220px]">
          <label className="grid gap-2 text-sm font-bold">
            {t("transparency.searchLabel")}
            <input className="input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("transparency.searchPlaceholder")} />
          </label>
          <div className="grid gap-2 text-sm font-bold">
            {t("transparency.statusLabel")}
            <FilterDropdown label={t("transparency.statusLabel")} options={statusOptions} value={status} onChange={setStatus} />
          </div>
        </div>

        <div className="mt-6 grid gap-4">
          {donations.map((donation) => (
            <DonationProofCard key={donation.id} donation={donation} />
          ))}
          {donations.length === 0 ? <div className="panel p-8 text-center text-on-surface-variant">{t("transparency.noResults")}</div> : null}
        </div>

        <div className="mt-6 care-note pl-5">
          <div className="flex items-center gap-2 font-black">
            <ShieldCheck className="text-primary" size={18} />
            {t("transparency.privacyTitle")}
          </div>
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">{t("transparency.privacyBody")}</p>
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
