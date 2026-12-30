import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, CheckCircle2, FileText, Hash, RefreshCw, ShieldCheck } from "lucide-react";
import PageHero from "../components/PageHero";
import StatusBadge from "../components/StatusBadge";
import { api, uploadUrl } from "../lib/api";
import { getDonationChainProof } from "../lib/chainProof";
import { donationSteps, getDonationStepLabel, getFeedItemName, getStatusLabel } from "../lib/labels";

const timelineIndexByStatus = donationSteps.reduce((acc, item, index) => {
  acc[item.status] = index;
  return acc;
}, {});

function DonationTimeline({ donation }) {
  const { t } = useTranslation();
  const currentIndex = timelineIndexByStatus[donation.status] ?? 0;

  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {donationSteps.map((item, index) => {
        const done = index <= currentIndex;
        return (
          <div
            key={item.status}
            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
              done ? "border-primary bg-primary-container/30 text-primary" : "border-outline-variant bg-white text-on-surface-variant"
            }`}
          >
            <div className="mb-1 text-[11px] opacity-75">STEP {String(index + 1).padStart(2, "0")}</div>
            <div className="flex items-center gap-1">
              {done ? <CheckCircle2 size={14} /> : <span className="h-3.5 w-3.5 rounded-full border border-current" />}
              {getDonationStepLabel(t, item, donation)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DonationRecordCard({ donation, busyRewardId, retryErrors, onRetryReward }) {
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
            <p><span className="text-on-surface-variant">{t("records.donationDate")}</span>{donation.createdAt.slice(0, 10)}</p>
            <p><span className="text-on-surface-variant">{t("records.item")}</span>{getFeedItemName(t, donation.feedItem)}</p>
            <p><span className="text-on-surface-variant">{t("records.weight")}</span>{donation.totalWeightKg} kg</p>
            <p><span className="text-on-surface-variant">{t("records.shelter")}</span>{donation.shelter?.name ?? t("common.autoAssign")}</p>
          </div>

          <DonationTimeline donation={donation} />

          <div className="mt-4 grid gap-2 text-sm">
            <p className="break-all">
              <span className="text-on-surface-variant">{t("records.ipfsProof")}</span>
              {donation.metadataUri ?? t("common.notCreated")}
            </p>
            <p className="break-all">
              <span className="text-on-surface-variant">{chainProof.label}: </span>
              {chainProof.hash ?? t("common.notOnChain")}
            </p>
            <p>
              <span className="text-on-surface-variant">{t("records.rewardStatus")}</span>
              {donation.rewards?.length ? t("records.rewardCreated") : t("records.rewardNotCreated")}
            </p>
          </div>

          {donation.rewards?.length ? (
            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {donation.rewards.map((reward) => (
                <div key={reward.id} className="rounded-xl border border-outline-variant bg-surface-container-low p-3 text-sm">
                  <p className="font-black text-on-surface">{reward.type === "TOKEN" ? `PAWPAW Token ${reward.amount}` : reward.nftName}</p>
                  <p className="mt-1 text-xs text-on-surface-variant">{t("records.rewardStatusLine", { status: getStatusLabel(t, reward.status, reward.status) })}</p>
                  {reward.errorMessage ? <p className="mt-1 text-xs text-error">{t("records.errorLine", { message: reward.errorMessage })}</p> : null}
                  {retryErrors[reward.id] ? <p className="mt-1 text-xs text-error">{retryErrors[reward.id]}</p> : null}
                  {reward.status === "PENDING" || reward.errorMessage ? (
                    <button
                      className="btn-secondary mt-3 px-3 py-1.5 text-xs"
                      type="button"
                      disabled={busyRewardId === reward.id}
                      onClick={() => onRetryReward(reward.id)}
                    >
                      <RefreshCw size={14} />
                      {busyRewardId === reward.id ? t("common.retrying") : t("common.retry")}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap gap-2">
            {donation.ipfsGatewayUrl ? (
              <a className="btn-secondary" href={donation.ipfsGatewayUrl} target="_blank" rel="noreferrer">
                <FileText size={17} />
                IPFS
              </a>
            ) : null}
            {chainProof.explorerUrl ? (
              <a className="btn-secondary" href={chainProof.explorerUrl} target="_blank" rel="noreferrer">
                <Hash size={17} />
                {chainProof.label.replace(" Hash", "")} Explorer
              </a>
            ) : null}
          </div>
        </div>

        <div className="h-56 w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container lg:h-64 lg:w-[260px]">
          {donation.receiptPhotoUrl ? (
            <img src={uploadUrl(donation.receiptPhotoUrl)} alt={t("records.receiptAlt")} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4 text-center text-sm text-on-surface-variant">
              <Camera className="text-primary" size={34} />
              {t("records.waitingPhoto")}
            </div>
          )}
        </div>
      </div>

      {donation.shelterNote ? (
        <div className="border-t border-outline-variant bg-surface-container-low px-5 py-3 text-sm text-on-surface-variant">
          <span className="font-black text-on-surface">{t("records.shelterNote")}</span>{donation.shelterNote}
        </div>
      ) : null}
    </article>
  );
}

export default function RecordsPage() {
  const { t } = useTranslation();
  const [donations, setDonations] = useState([]);
  const [busyRewardId, setBusyRewardId] = useState(null);
  const [retryErrors, setRetryErrors] = useState({});

  const loadDonations = () =>
    api.get("/donations").then((response) => setDonations(response.data.donations));

  useEffect(() => {
    loadDonations();
  }, []);

  const handleRetryReward = async (rewardId) => {
    setBusyRewardId(rewardId);
    setRetryErrors((current) => ({ ...current, [rewardId]: null }));

    try {
      await api.post(`/rewards/${rewardId}/retry`);
      await loadDonations();
    } catch (error) {
      setRetryErrors((current) => ({
        ...current,
        [rewardId]: error.response?.data?.message ?? t("records.retryFailed")
      }));
    } finally {
      setBusyRewardId(null);
    }
  };

  return (
    <>
      <PageHero eyebrow={t("records.eyebrow")} icon={ShieldCheck} title={t("records.heroTitle")} description={t("records.heroDescription")} />

      <section className="section-shell py-12">
        <div className="grid gap-4">
          {donations.map((donation) => (
            <DonationRecordCard
              key={donation.id}
              donation={donation}
              busyRewardId={busyRewardId}
              retryErrors={retryErrors}
              onRetryReward={handleRetryReward}
            />
          ))}
          {donations.length === 0 ? <div className="panel p-8 text-center text-on-surface-variant">{t("records.empty")}</div> : null}
        </div>
      </section>
    </>
  );
}
