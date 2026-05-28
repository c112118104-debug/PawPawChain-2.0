import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Coins, Copy, HeartHandshake, LoaderCircle, QrCode, ReceiptText, ShieldCheck, Sparkles, WalletCards, X } from "lucide-react";
import PageHero from "../components/PageHero";
import ShelterDropdown from "../components/ShelterDropdown";
import { api } from "../lib/api";
import { getDonationChainProof } from "../lib/chainProof";
import { getBadgeTitle, getFeedItemDescription, getFeedItemName, getStatusLabel } from "../lib/labels";

const credentialSteps = [
  { labelKey: "donate.steps.createRecord", bodyKey: "donate.steps.createRecordBody" },
  { labelKey: "donate.steps.saveIpfs", bodyKey: "donate.steps.saveIpfsBody" },
  { labelKey: "donate.steps.writeXrpl", bodyKey: "donate.steps.writeXrplBody" },
  { labelKey: "donate.steps.sendToken", bodyKey: "donate.steps.sendTokenBody" },
  { labelKey: "donate.steps.checkNft", bodyKey: "donate.steps.checkNftBody" }
];

function getCredentialSteps(payment) {
  if (!payment) return credentialSteps;

  return credentialSteps.map((step, index) => {
    if (index !== 2) return step;

    const chainLabel = [payment.asset, payment.network].filter(Boolean).join(" ");
    return {
      ...step,
      label: `驗證 ${chainLabel} 鏈上付款`,
      body: "確認已收到對應幣種與鏈上的轉帳。"
    };
  });
}

function getStepLabel(t, step) {
  return step.label ?? t(step.labelKey);
}

function getStepBody(t, step) {
  return step.body ?? t(step.bodyKey);
}

const formatNumber = (value, locale, options) => Number(value || 0).toLocaleString(locale, options);
const formatMoney = (value, locale) => formatNumber(value, locale, { maximumFractionDigits: 0 });
const formatWeight = (value, locale) => formatNumber(value, locale, { maximumFractionDigits: 1 });
const cryptoAssets = ["USDT", "USDC", "BTC", "ETH", "DOGE", "XRP"];
const walletNetworks = {
  USDT: ["TRC20", "ERC20", "BSC", "POLYGON"],
  USDC: ["ERC20", "POLYGON", "SOLANA"],
  BTC: ["BITCOIN"],
  ETH: ["ETHEREUM"],
  DOGE: ["DOGECOIN"],
  XRP: ["XRPL"]
};
const paymentNotFoundMessage = "這個 QR Code 已過期或付款請求已失效，請重新產生新的錢包收款 QR Code。";

function getWalletPaymentErrorMessage(error, fallback) {
  const message = error.response?.data?.message;
  if (error.response?.status === 404 || message === "Crypto payment request not found.") {
    return paymentNotFoundMessage;
  }
  return message ?? fallback;
}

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
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [cryptoLoading, setCryptoLoading] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [cryptoPayment, setCryptoPayment] = useState(null);
  const [cryptoError, setCryptoError] = useState("");
  const [walletAsset, setWalletAsset] = useState("");
  const [walletNetwork, setWalletNetwork] = useState("");
  const [walletPayment, setWalletPayment] = useState(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");
  const walletFinalizeTimerRef = useRef(null);
  const [progressStep, setProgressStep] = useState(0);
  const [credentialPayment, setCredentialPayment] = useState(null);
  const activeCredentialSteps = useMemo(() => getCredentialSteps(credentialPayment), [credentialPayment]);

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
      setProgressStep((current) => Math.min(current + 1, activeCredentialSteps.length - 1));
    }, 1600);

    return () => window.clearInterval(timer);
  }, [activeCredentialSteps.length, loading]);

  const feedItem = useMemo(() => feedItems.find((item) => item.id === selectedFeed), [feedItems, selectedFeed]);
  const selectedQuantity = Math.max(1, Math.floor(Number(quantity) || 1));
  const selectedCustomAmount = Math.max(100, Number(customAmount) || 100);
  const total = feedItem?.id === "feed-custom" ? selectedCustomAmount : (feedItem?.unitPrice ?? 0) * selectedQuantity;
  const weight = feedItem?.id === "feed-custom" ? Math.round((selectedCustomAmount / 100) * 10) / 10 : (feedItem?.weightKg ?? 0) * selectedQuantity;
  const tokenAmount = Math.max(1, Math.round(weight * 10));
  const locale = i18n.language;

  const donationPayload = {
    feedItemId: selectedFeed,
    quantity: selectedQuantity,
    shelterId: shelterId || null,
    customAmount: selectedCustomAmount
  };

  const openPaymentModal = (event) => {
    event.preventDefault();
    setPaymentModalOpen(true);
    setCredentialPayment(null);
    setCryptoPayment(null);
    setCryptoError("");
    setSelectedAsset("");
    setWalletAsset("");
    setWalletNetwork("");
    setWalletPayment(null);
    setWalletError("");
    if (walletFinalizeTimerRef.current) {
      window.clearTimeout(walletFinalizeTimerRef.current);
      walletFinalizeTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!walletPayment?.id || ["PAID", "EXPIRED"].includes(walletPayment.status)) return undefined;

    const timer = window.setInterval(async () => {
      try {
        const response = await api.get(`/payments/crypto/${walletPayment.id}/status`);
        setWalletPayment(response.data.payment);
      } catch (error) {
        setWalletError(getWalletPaymentErrorMessage(error, "鏈上付款狀態查詢失敗。"));
      }
    }, 8000);

    return () => window.clearInterval(timer);
  }, [walletPayment?.id, walletPayment?.status]);

  const submitWithXaman = async () => {
    setPaymentModalOpen(false);
    setCredentialPayment(null);
    setLoading(true);
    setResult(null);
    setProgressStep(0);
    try {
      const response = await api.post("/donations", donationPayload);
      setProgressStep(activeCredentialSteps.length - 1);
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

  const createDonationAfterWalletPayment = async (payment) => {
    setPaymentModalOpen(false);
    setCredentialPayment({ asset: payment.asset, network: payment.network });
    setLoading(true);
    setResult(null);
    setProgressStep(0);
    try {
      const response = await api.post("/donations", {
        ...donationPayload,
        paymentMethod: "DIRECT_WALLET",
        paymentId: payment.id,
        paymentTxHash: payment.chainTxHash,
        paymentAsset: payment.asset,
        paymentNetwork: payment.network,
        skipXrplRecord: true
      });
      setProgressStep(getCredentialSteps(payment).length - 1);
      setResult(response.data.donation);
    } catch (error) {
      setResult({
        error: true,
        message: error.response?.data?.message ?? t("donate.errorFallback")
      });
    } finally {
      setLoading(false);
      walletFinalizeTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (walletPayment?.status !== "PAID") {
      if (walletFinalizeTimerRef.current) {
        window.clearTimeout(walletFinalizeTimerRef.current);
        walletFinalizeTimerRef.current = null;
      }
      return undefined;
    }

    if (walletFinalizeTimerRef.current) return undefined;

    walletFinalizeTimerRef.current = window.setTimeout(() => {
      createDonationAfterWalletPayment(walletPayment);
    }, 10000);

    return undefined;
  }, [walletPayment]);

  const startCryptoPayment = async () => {
    if (!selectedAsset) {
      setCryptoError("請先選擇付款幣種。");
      return;
    }

    if (!walletNetwork) {
      setCryptoError("請先選擇付款網路。");
      return;
    }

    setCryptoLoading(true);
    setCryptoError("");
    try {
      const response = await api.post("/payments/wallet/create", {
        asset: selectedAsset,
        network: walletNetwork,
        amountTwd: total,
        donation: donationPayload
      });
      setWalletPayment(response.data.payment);
      setCryptoPayment(null);
    } catch (error) {
      setCryptoError(error.response?.data?.message ?? "錢包收款 QR 建立失敗。");
    } finally {
      setCryptoLoading(false);
    }
  };

  const startWalletPayment = async () => {
    if (!walletAsset || !walletNetwork) {
      setWalletError("請先選擇收款幣種與網路。");
      return;
    }

    setWalletLoading(true);
    setWalletError("");
    try {
      const response = await api.post("/payments/wallet/create", {
        asset: walletAsset,
        network: walletNetwork,
        amountTwd: total,
        donation: donationPayload
      });
      setWalletPayment(response.data.payment);
      setCryptoPayment(null);
    } catch (error) {
      setWalletError(error.response?.data?.message ?? "我的錢包收款 QR 建立失敗。");
    } finally {
      setWalletLoading(false);
    }
  };

  return (
    <>
      <PageHero eyebrow={t("donate.eyebrow")} icon={HeartHandshake} title={t("donate.heroTitle")} description={t("donate.heroDescription")} />

      <section className="section-shell grid gap-8 py-12 lg:grid-cols-[1.15fr_0.85fr]">
        <form className="grid gap-8" onSubmit={openPaymentModal}>
          <section className="panel p-6">
            <SectionTitle number="1" title={t("donate.selectShelter")} />
            <ShelterDropdown
              className="mt-5"
              label={t("common.shelter")}
              autoLabel={t("donate.shelterAuto")}
              shelters={shelters}
              value={shelterId}
              onChange={setShelterId}
            />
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
            <CredentialProgressCard activeStep={progressStep} steps={activeCredentialSteps} />
          ) : result && !result.error ? (
            <DonationResultCard result={result} />
          ) : result?.error ? (
            <DonationErrorCard message={result.message} />
          ) : (
            <CredentialPreviewCard steps={credentialSteps} />
          )}
        </aside>
      </section>

      {paymentModalOpen ? (
        <PaymentMethodModal
          amount={total}
          locale={locale}
          selectedAsset={selectedAsset}
          cryptoPayment={cryptoPayment}
          cryptoLoading={cryptoLoading}
          cryptoError={cryptoError}
          walletAsset={walletAsset}
          walletNetwork={walletNetwork}
          walletPayment={walletPayment}
          walletLoading={walletLoading}
          walletError={walletError}
          onClose={() => setPaymentModalOpen(false)}
          onXaman={submitWithXaman}
          onAssetChange={(asset) => {
            setSelectedAsset(asset);
            setWalletNetwork("");
            setWalletPayment(null);
            setCryptoPayment(null);
          }}
          onCreateCryptoPayment={startCryptoPayment}
          onWalletAssetChange={(asset) => {
            setWalletAsset(asset);
            setWalletNetwork("");
            setWalletPayment(null);
          }}
          onWalletNetworkChange={setWalletNetwork}
          onCreateWalletPayment={startWalletPayment}
        />
      ) : null}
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
    <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 rounded-xl bg-surface-container-low px-4 py-3">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 break-all text-right font-bold">{value}</dd>
    </div>
  );
}

function formatHashPreview(value) {
  const text = String(value ?? "");
  if (text.length <= 14) return text;
  return `${text.slice(0, 6)}...${text.slice(-6)}`;
}

function formatAddressPreview(value) {
  const text = String(value ?? "");
  if (text.length <= 24) return text;
  return `${text.slice(0, 10)}...${text.slice(-10)}`;
}

function CopyableSummaryRow({ label, value, displayValue = value }) {
  const [copied, setCopied] = useState(false);

  const copyValue = async () => {
    await navigator.clipboard?.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="grid grid-cols-[5rem_minmax(0,1fr)_2.25rem] items-center gap-3 rounded-xl bg-surface-container-low px-4 py-3">
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 break-all text-right text-sm font-bold leading-5">{displayValue}</dd>
      <button
        className={[
          "focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition",
          copied ? "border-primary bg-primary text-on-primary" : "border-outline-variant bg-white text-primary hover:border-primary hover:bg-primary-container/20"
        ].join(" ")}
        type="button"
        onClick={copyValue}
        aria-label={copied ? `${label}已複製` : `複製${label}`}
      >
        {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
      </button>
    </div>
  );
}

function PaymentGroupTitle({ step, label }) {
  return (
    <div className="flex items-center gap-2 text-xs font-black uppercase text-primary">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] text-on-primary">{step}</span>
      <span>{label}</span>
    </div>
  );
}

function PaymentVerificationPanel({ payment }) {
  const isPaid = payment.status === "PAID";
  const checkedAt = payment.checkedAt ? new Date(payment.checkedAt).toLocaleTimeString() : null;

  return (
    <div className={["rounded-xl border px-4 py-3", isPaid ? "border-primary bg-primary-container/25" : "border-outline-variant bg-surface-container-low"].join(" ")}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={["grid h-9 w-9 place-items-center rounded-full", isPaid ? "bg-primary text-on-primary" : "bg-white text-primary"].join(" ")}>
            {isPaid ? <CheckCircle2 size={20} /> : <LoaderCircle className="animate-spin" size={19} />}
          </span>
          <div>
            <p className="text-sm font-black text-on-surface">{isPaid ? "付款已驗證" : "正在自動驗證付款"}</p>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              {isPaid ? "已偵測到符合金額的鏈上轉入，10 秒後會建立捐贈憑證。" : "系統會定期掃描鏈上轉入紀錄。"}
            </p>
          </div>
        </div>
        {checkedAt ? <span className="text-xs font-bold text-on-surface-variant">{checkedAt}</span> : null}
      </div>
      {!isPaid ? (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
      ) : null}
    </div>
  );
}

function VerificationDebugCard({ debug }) {
  return (
    <details className="rounded-xl bg-surface-container-low px-4 py-3 text-xs text-on-surface-variant">
      <summary className="cursor-pointer font-black text-on-surface">鏈上查詢 Debug</summary>
      <div className="mt-3 grid gap-2">
        <p>Provider: {debug.provider}</p>
        {debug.contract ? <p>合約: {debug.contract}</p> : null}
        <p>查到轉帳筆數: {debug.transferCount}</p>
        <p>期望金額: {debug.expectedAmount}</p>
        <p>查詢時間: {debug.checkedAt ? new Date(debug.checkedAt).toLocaleString() : "-"}</p>
        {debug.samples?.length ? (
          <div className="grid gap-2">
            {debug.samples.map((sample, index) => (
              <div key={`${sample.hash}-${index}`} className="rounded-lg bg-white px-3 py-2">
                <p>to: {sample.to}</p>
                <p>amount: {sample.amount} {sample.token}</p>
                <p>hash: {sample.hash}</p>
                <p>time: {sample.timestamp ?? "-"}</p>
              </div>
            ))}
          </div>
        ) : (
          <p>目前 API 沒有回傳可比對的近期轉帳。</p>
        )}
      </div>
    </details>
  );
}

function PaymentMethodModal({
  amount,
  locale,
  selectedAsset,
  cryptoPayment,
  cryptoLoading,
  cryptoError,
  walletAsset,
  walletNetwork,
  walletPayment,
  walletLoading,
  walletError,
  onClose,
  onXaman,
  onAssetChange,
  onCreateCryptoPayment,
  onWalletAssetChange,
  onWalletNetworkChange,
  onCreateWalletPayment
}) {
  const shownPayment = walletPayment ?? cryptoPayment;
  const shownQrPng = shownPayment?.qrPng;
  const isPaid = shownPayment?.status === "PAID";
  const missingWalletAddress = Boolean(shownPayment?.missingWalletAddress);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 px-4 py-6 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-lift">
        <div className="sticky top-0 z-20 flex items-start justify-between gap-4 border-b border-outline-variant/70 bg-surface-container-lowest px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">Payment</p>
            <h2 className="mt-1 font-display text-2xl font-black">選擇付款方式</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="關閉付款方式">
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[0.92fr_1.08fr]">
          <section className="grid content-start gap-4">
            <button
              className="card-hover rounded-xl border border-outline-variant bg-white p-4 text-left hover:border-primary hover:bg-primary-container/15"
              type="button"
              onClick={onXaman}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                  <WalletCards size={19} />
                </span>
                <span>
                  <span className="block font-display text-lg font-black">Xaman 錢包</span>
                  <span className="mt-0.5 block text-sm leading-5 text-on-surface-variant">原本的捐贈憑證流程</span>
                </span>
              </span>
            </button>

            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                  <Coins size={19} />
                </span>
                <div>
                  <h3 className="font-display text-lg font-black">虛擬貨幣支付</h3>
                  <p className="mt-0.5 text-sm leading-5 text-on-surface-variant">選幣種與網路，產生你的錢包收款 QR。</p>
                </div>
              </div>

              <div className="mt-4 grid gap-4">
                <PaymentGroupTitle step="1" label="幣種" />
                <div className="grid grid-cols-3 gap-2">
                  {cryptoAssets.map((asset) => (
                    <button
                      key={asset}
                      className={[
                        "rounded-xl border px-3 py-2 text-sm font-black transition",
                        selectedAsset === asset ? "border-primary bg-primary text-on-primary" : "border-outline-variant bg-white text-on-surface"
                      ].join(" ")}
                      type="button"
                      onClick={() => onAssetChange(asset)}
                    >
                      {asset}
                    </button>
                  ))}
                </div>

                <PaymentGroupTitle step="2" label="網路" />
                <div className="grid grid-cols-2 gap-2">
                  {(walletNetworks[selectedAsset] ?? []).map((network) => (
                    <button
                      key={network}
                      className={[
                        "rounded-xl border px-3 py-2 text-sm font-black transition",
                        walletNetwork === network ? "border-primary bg-primary-container/35 text-primary shadow-soft" : "border-outline-variant bg-white text-on-surface"
                      ].join(" ")}
                      type="button"
                      onClick={() => onWalletNetworkChange(network)}
                    >
                      {network}
                    </button>
                  ))}
                </div>
                {!selectedAsset ? (
                  <p className="rounded-xl bg-white px-3 py-2 text-center text-xs font-bold text-on-surface-variant">
                    請先選擇幣種，系統會顯示可用網路。
                  </p>
                ) : null}

                <button className="btn-secondary w-full" type="button" onClick={onCreateCryptoPayment} disabled={cryptoLoading || !selectedAsset || !walletNetwork}>
                  {cryptoLoading ? <LoaderCircle className="animate-spin" size={18} /> : <QrCode size={18} />}
                  建立錢包收款 QR Code
                </button>
                {!selectedAsset || !walletNetwork ? (
                  <p className="rounded-xl bg-white px-3 py-2 text-center text-xs font-bold text-on-surface-variant">
                    尚未完成選擇：需要幣種與網路。
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-outline-variant bg-white p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-on-surface-variant">付款金額</p>
                <p className="mt-1 font-display text-3xl font-black text-primary">NT$ {formatMoney(amount, locale)}</p>
              </div>
              <ShieldCheck className="text-primary" size={28} />
            </div>

            {cryptoError ? <p className="mt-4 rounded-xl bg-error-container px-3 py-2 text-sm font-bold text-error">{cryptoError}</p> : null}
            {walletError ? <p className="mt-4 rounded-xl bg-error-container px-3 py-2 text-sm font-bold text-error">{walletError}</p> : null}

            {shownPayment ? (
              <div className="mt-5 grid gap-4">
                <div className="relative mx-auto overflow-hidden rounded-2xl border border-outline-variant bg-white p-3 shadow-soft">
                  {shownQrPng ? (
                    <img className="h-44 w-44 rounded-xl sm:h-52 sm:w-52" src={shownQrPng} alt={`${shownPayment.providerName} payment QR Code`} />
                  ) : (
                    <div className="grid h-44 w-44 place-items-center rounded-xl bg-error-container px-4 text-center sm:h-52 sm:w-52">
                      <div>
                        <QrCode className="mx-auto text-error" size={42} />
                        <p className="mt-3 text-sm font-black text-error">無法產生 QR Code</p>
                        <p className="mt-2 text-xs leading-5 text-on-surface-variant">
                          {shownPayment.configurationMessage ?? "\u6b64\u5e63\u7a2e\u8207\u7db2\u8def\u5c1a\u672a\u8a2d\u5b9a\u6536\u6b3e\u5730\u5740\u3002"}
                        </p>
                      </div>
                    </div>
                  )}
                  {isPaid ? (
                    <div className="absolute inset-0 grid place-items-center bg-white/82 backdrop-blur-[1px]">
                      <div className="grid h-20 w-20 place-items-center rounded-full bg-primary text-on-primary shadow-lift">
                        <CheckCircle2 size={42} />
                      </div>
                    </div>
                  ) : null}
                </div>
                {shownPayment.provider === "DIRECT_WALLET" && shownPayment.autoVerify ? (
                  <PaymentVerificationPanel payment={shownPayment} />
                ) : null}
                <dl className="grid gap-2 text-sm">
                  <SummaryRow label="幣種" value={shownPayment.asset} />
                  {shownPayment.networkName ? <SummaryRow label="網路" value={shownPayment.networkName} /> : null}
                  <SummaryRow label="需支付" value={`${shownPayment.payAmount} ${shownPayment.asset}`} />
                  {shownPayment.address ? <CopyableSummaryRow label="收款地址" value={shownPayment.address} displayValue={formatAddressPreview(shownPayment.address)} /> : null}
                  <SummaryRow label="狀態" value={shownPayment.status} />
                  <SummaryRow label="有效期限" value={new Date(shownPayment.expiresAt).toLocaleString(locale)} />
                </dl>
                {shownPayment.provider === "DIRECT_WALLET" ? (
                  <div className="grid gap-3">
                    {missingWalletAddress ? (
                      <p className="rounded-xl bg-error-container px-4 py-3 text-sm font-bold text-error">
                        {shownPayment.configurationMessage ?? "尚未設定此幣種與網路的收款地址，請先在 server/.env 填入對應的 WALLET_*_ADDRESS。"}
                      </p>
                    ) : null}
                    {false && missingWalletAddress ? (
                      <p className="rounded-xl bg-error-container px-4 py-3 text-sm font-bold text-error">
                        目前使用 demo 地址。正式收款前請先在 server/.env 填入你的錢包地址。
                      </p>
                    ) : null}
                    <p className={["rounded-xl bg-primary-container/25 px-4 py-3 text-sm leading-6 text-on-surface-variant", missingWalletAddress ? "hidden" : ""].join(" ")}>
                      {shownPayment.autoVerify
                        ? "系統會自動掃描鏈上轉入紀錄，付款完成後狀態會自動更新。"
                        : "這個網路尚未設定自動掃鏈 provider，暫時無法自動更新付款狀態。"}
                    </p>
                    {shownPayment.chainTxHash ? (
                      <CopyableSummaryRow label="交易 Hash" value={shownPayment.chainTxHash} displayValue={formatHashPreview(shownPayment.chainTxHash)} />
                    ) : null}
                    {/* Keep this debug panel for future troubleshooting.
                    {shownPayment.verificationDebug ? <VerificationDebugCard debug={shownPayment.verificationDebug} /> : null}
                    */}
                  </div>
                ) : (
                  <p className="rounded-xl bg-primary-container/25 px-4 py-3 text-sm leading-6 text-on-surface-variant">
                    目前是支付請求介面與後端 adapter，接上 Binance Pay / OKX Pay 正式商戶 API 與 webhook 後，付款確認才會建立正式捐贈憑證。
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-8 grid min-h-72 place-items-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-6 text-center">
                <div>
                  <QrCode className="mx-auto text-primary" size={46} />
                  <p className="mt-4 font-black">選擇支付商、幣種與網路後建立 QR Code</p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function CredentialPreviewCard({ steps }) {
  const { t } = useTranslation();

  return (
    <div className="panel warm-band p-6">
      <div className="flex items-center gap-2 text-sm font-black text-primary">
        <ShieldCheck size={17} />
        {t("donate.transparentFlow")}
      </div>
      <ol className="mt-4 grid gap-3 text-sm text-on-surface-variant">
        {steps.map((step, index) => (
          <li key={step.labelKey} className="flex gap-3">
            <span className="font-black text-on-surface">{String(index + 1).padStart(2, "0")}</span>
            {getStepLabel(t, step)}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CredentialProgressCard({ activeStep, steps }) {
  const { t } = useTranslation();

  return (
    <div className="panel border-primary bg-primary-container/15 p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-primary">
        <LoaderCircle className="animate-spin" size={19} />
        {t("donate.progressTitle")}
      </div>
      <p className="mt-2 text-sm leading-6 text-on-surface-variant">{t("donate.progressBody")}</p>
      <ol className="mt-4 grid gap-3">
        {steps.map((step, index) => {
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
                <span className="block text-sm font-black text-on-surface">{getStepLabel(t, step)}</span>
                <span className="mt-1 block text-xs leading-5 text-on-surface-variant">
                  {active ? t("donate.activeStep") : getStepBody(t, step)}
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
  const chainProof = getDonationChainProof(result);

  return (
    <div className="panel border-primary bg-primary-container/20 p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-primary">
        <Sparkles size={19} />
        {t("donate.successTitle")}
      </div>
      <div className="mt-3 grid gap-2 text-sm text-on-surface-variant">
        <p className="break-all">{t("donate.donationNo")}：{result.donationNo}</p>
        <p className="break-all">{chainProof.label}：{chainProof.hash ?? t("donate.xrplPending")}</p>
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
