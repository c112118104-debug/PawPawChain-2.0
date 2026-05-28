import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, HeartHandshake, LoaderCircle, QrCode, ReceiptText, ShieldCheck, Sparkles } from "lucide-react";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";
import { getBadgeTitle, getFeedItemDescription, getFeedItemName, getStatusLabel } from "../lib/labels";

const credentialSteps = [
  { labelKey: "donate.steps.createRecord", bodyKey: "donate.steps.createRecordBody" },
  { labelKey: "donate.steps.saveIpfs", bodyKey: "donate.steps.saveIpfsBody" },
  { labelKey: "donate.steps.writeXrpl", bodyKey: "donate.steps.writeXrplBody" },
  { labelKey: "donate.steps.sendToken", bodyKey: "donate.steps.sendTokenBody" },
  { labelKey: "donate.steps.checkNft", bodyKey: "donate.steps.checkNftBody" }
];

const formatNumber = (value, locale, options) => Number(value || 0).toLocaleString(locale, options);
const formatMoney = (value, locale) => formatNumber(value, locale, { maximumFractionDigits: 0 });
const formatWeight = (value, locale) => formatNumber(value, locale, { maximumFractionDigits: 1 });

export default function DonatePage() {
  const { i18n, t } = useTranslation();
  const [feedItems, setFeedItems] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [selectedFeed, setSelectedFeed] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [shelterId, setShelterId] = useState("");
  const [customAmount, setCustomAmount] = useState(300);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);

  useEffect(() => {
    Promise.all([api.get("/catalog/feed-items"), api.get("/catalog/shelters")]).then(([feedResponse, shelterResponse]) => {
      setFeedItems(feedResponse.data.feedItems);
      setShelters(shelterResponse.data.shelters);
      setSelectedFeed(feedResponse.data.feedItems[0]?.id ?? "");
    });
  }, []);

  useEffect(() => {
    if (!loading) return undefined;

    const timer = window.setInterval(() => {
      setProgressStep((current) => Math.min(current + 1, credentialSteps.length - 1));
    }, 1600);

    return () => window.clearInterval(timer);
  }, [loading]);

  const feedItem = useMemo(() => feedItems.find((item) => item.id === selectedFeed), [feedItems, selectedFeed]);
  const selectedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
  const selectedCustomAmount = Math.max(100, Number(customAmount) || 100);
  const total = feedItem?.id === "feed-custom" ? selectedCustomAmount : (feedItem?.unitPrice ?? 0) * selectedQuantity;
  const weight = feedItem?.id === "feed-custom" ? Math.round((selectedCustomAmount / 100) * 10) / 10 : (feedItem?.weightKg ?? 0) * selectedQuantity;
  const tokenAmount = Math.max(1, Math.round(weight * 10));
  const locale = i18n.language;

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    setProgressStep(0);
    try {
      const response = await api.post("/donations", {
        feedItemId: selectedFeed,
        quantity: selectedQuantity,
        shelterId: shelterId || null,
        customAmount: selectedCustomAmount
      });
      setProgressStep(credentialSteps.length - 1);
      setResult(response.data.donation);
    } catch (error) {
      setResult({
        error: true,
        message: error.response?.data?.message ?? t("donate.errorFallback")
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero eyebrow={t("donate.eyebrow")} icon={HeartHandshake} title={t("donate.heroTitle")} description={t("donate.heroDescription")} />

      <section className="section-shell grid gap-8 py-12 lg:grid-cols-[1.15fr_0.85fr]">
        <form className="grid gap-8" onSubmit={submit}>
          <section className="panel p-6">
            <SectionTitle number="1" title={t("donate.selectShelter")} />
            <label className="mt-5 block">
              <span className="sr-only">{t("common.shelter")}</span>
              <select className="input h-14" value={shelterId} onChange={(event) => setShelterId(event.target.value)}>
                <option value="">{t("donate.shelterAuto")}</option>
                {shelters.map((shelter) => (
                  <option key={shelter.id} value={shelter.id}>
                    {shelter.name} / {shelter.city}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="panel p-6">
            <SectionTitle number="2" title={t("donate.selectItems")} />
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {feedItems.map((item) => (
                <label
                  key={item.id}
                  className={`card-hover relative cursor-pointer rounded-xl border-2 p-5 ${
                    selectedFeed === item.id ? "border-primary bg-primary-container/15" : "border-transparent bg-surface-container-lowest"
                  }`}
                >
                  <input className="sr-only" type="radio" name="feedItem" checked={selectedFeed === item.id} onChange={() => setSelectedFeed(item.id)} />
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="block font-display text-xl font-black">{getFeedItemName(t, item)}</span>
                      <span className="mt-2 block text-sm leading-6 text-on-surface-variant">{getFeedItemDescription(t, item)}</span>
                    </span>
                    {selectedFeed === item.id ? <CheckCircle2 className="shrink-0 text-primary" size={22} /> : null}
                  </span>
                  <span className="mt-5 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="inline-flex rounded-full bg-secondary-container px-3 py-1 text-on-secondary-container">
                      NT$ {formatMoney(item.unitPrice, locale)}
                    </span>
                    <span className="inline-flex rounded-full bg-surface-container-high px-3 py-1 text-on-surface-variant">
                      {item.id === "feed-custom" ? t("donate.customRate") : t("donate.weightPerSet", { weight: formatWeight(item.weightKg, locale) })}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="panel p-6">
            <SectionTitle number="3" title={t("donate.confirmQuantity")} />
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {feedItem?.id === "feed-custom" ? (
                <label className="grid gap-2 text-sm font-bold">
                  {t("donate.customAmount")}
                  <input className="input" type="number" min="100" value={customAmount} onChange={(event) => setCustomAmount(event.target.value)} />
                </label>
              ) : (
                <label className="grid gap-2 text-sm font-bold">
                  {t("donate.quantity")}
                  <input className="input" type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
                </label>
              )}
            </div>
          </section>

          <button className="btn-primary w-full md:w-fit disabled:cursor-not-allowed disabled:opacity-75" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" size={18} /> : <HeartHandshake size={18} />}
            {loading ? t("donate.submitting") : t("donate.submit")}
          </button>
        </form>

        <aside className="grid h-fit gap-4 lg:sticky lg:top-28">
          <div className="panel p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <ReceiptText size={22} />
              </div>
              <div>
                <h2 className="font-display text-2xl font-black">{t("donate.summary")}</h2>
                <p className="text-sm text-on-surface-variant">{t("donate.summaryHint")}</p>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 text-sm">
              <SummaryRow label={t("common.item")} value={feedItem ? getFeedItemName(t, feedItem) : "-"} />
              <SummaryRow label={t("common.weight")} value={`${formatWeight(weight, locale)} kg`} />
              {feedItem && feedItem.id !== "feed-custom" ? (
                <SummaryRow
                  label={t("common.quantity")}
                  value={t("donate.quantityLine", { quantity: selectedQuantity, weight: formatWeight(feedItem.weightKg, locale) })}
                />
              ) : null}
              <SummaryRow
                label={t("donate.unitPrice")}
                value={feedItem ? (feedItem.id === "feed-custom" ? t("donate.pricePerKg") : t("donate.pricePerSet", { price: formatMoney(feedItem.unitPrice, locale) })) : "-"}
              />
              <SummaryRow label={t("common.amount")} value={`NT$ ${formatMoney(total, locale)}`} />
              <div className="flex justify-between gap-4 rounded-xl bg-primary-container/35 px-4 py-3">
                <dt className="text-primary">{t("donate.estimatedToken")}</dt>
                <dd className="font-black text-primary">{tokenAmount} PAWPAW</dd>
              </div>
            </dl>
          </div>

          {loading ? (
            <CredentialProgressCard activeStep={progressStep} />
          ) : result && !result.error ? (
            <DonationResultCard result={result} />
          ) : result?.error ? (
            <DonationErrorCard message={result.message} />
          ) : (
            <CredentialPreviewCard />
          )}
        </aside>
      </section>
    </>
  );
}

function SectionTitle({ number, title }) {
  return (
    <div className="flex items-center gap-4">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container font-bold text-on-primary-container">{number}</span>
      <h2 className="font-display text-2xl font-black">{title}</h2>
    </div>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}

function CredentialPreviewCard() {
  const { t } = useTranslation();

  return (
    <div className="panel warm-band p-6">
      <div className="flex items-center gap-2 text-sm font-black text-primary">
        <ShieldCheck size={17} />
        {t("donate.transparentFlow")}
      </div>
      <ol className="mt-4 grid gap-3 text-sm text-on-surface-variant">
        {credentialSteps.map((step, index) => (
          <li key={step.labelKey} className="flex gap-3">
            <span className="font-black text-on-surface">{String(index + 1).padStart(2, "0")}</span>
            {t(step.labelKey)}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CredentialProgressCard({ activeStep }) {
  const { t } = useTranslation();

  return (
    <div className="panel border-primary bg-primary-container/15 p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-primary">
        <LoaderCircle className="animate-spin" size={19} />
        {t("donate.progressTitle")}
      </div>
      <p className="mt-2 text-sm leading-6 text-on-surface-variant">{t("donate.progressBody")}</p>
      <ol className="mt-4 grid gap-3">
        {credentialSteps.map((step, index) => {
          const done = index < activeStep;
          const active = index === activeStep;
          return (
            <li key={step.labelKey} className="flex gap-3 rounded-xl bg-white/70 px-3 py-3">
              <span
                className={[
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black",
                  done ? "bg-primary text-on-primary" : active ? "bg-secondary-container text-on-secondary-container" : "bg-surface-container text-on-surface-variant"
                ].join(" ")}
              >
                {done ? <CheckCircle2 size={15} /> : String(index + 1)}
              </span>
              <span>
                <span className="block text-sm font-black text-on-surface">{t(step.labelKey)}</span>
                <span className="mt-1 block text-xs leading-5 text-on-surface-variant">
                  {active ? t("donate.activeStep") : t(step.bodyKey)}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DonationResultCard({ result }) {
  const { t } = useTranslation();
  const tokenReward = result.rewards?.find((reward) => reward.type === "TOKEN");
  const nftRewards = result.rewards?.filter((reward) => reward.type === "NFT") ?? [];

  return (
    <div className="panel border-primary bg-primary-container/20 p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-primary">
        <Sparkles size={19} />
        {t("donate.successTitle")}
      </div>
      <div className="mt-3 grid gap-2 text-sm text-on-surface-variant">
        <p className="break-all">{t("donate.donationNo")}：{result.donationNo}</p>
        <p className="break-all">XRPL Hash：{result.xrplHash ?? t("donate.xrplPending")}</p>
        <p className="break-all">IPFS：{result.metadataUri ?? t("donate.ipfsPending")}</p>
      </div>
      <div className="mt-4 grid gap-2 rounded-xl bg-white/70 p-3 text-xs text-on-surface-variant">
        <p className="font-black text-on-surface">{t("donate.rewardStatus")}</p>
        <p>PAWPAW Token：{tokenReward ? `${tokenReward.amount} PAWPAW / ${getStatusLabel(t, tokenReward.status, tokenReward.status)}` : t("donate.tokenPending")}</p>
        <p>{t("donate.nftMilestone")}：{nftRewards.length ? nftRewards.map((reward) => getBadgeTitle(t, reward.nftName, reward.nftName)).join("、") : t("donate.noNewMilestone")}</p>
      </div>
      {result.metadataError || result.chainError || result.rewardError ? (
        <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-primary">{t("donate.partialPending")}</p>
      ) : null}
    </div>
  );
}

function DonationErrorCard({ message }) {
  const { t } = useTranslation();

  return (
    <div className="panel border-error bg-error-container p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-error">
        <QrCode size={19} />
        {t("donate.errorTitle")}
      </div>
      <p className="mt-3 text-sm leading-6 text-on-surface-variant">{message}</p>
    </div>
  );
}
