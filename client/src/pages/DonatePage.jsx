import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, HeartHandshake, LoaderCircle, QrCode, ReceiptText, ShieldCheck, Sparkles } from "lucide-react";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";

const credentialSteps = [
  { label: "建立捐贈紀錄", body: "建立捐贈編號與公開摘要 Hash。" },
  { label: "保存 IPFS metadata", body: "將憑證 metadata 送至 Pinata/IPFS。" },
  { label: "寫入 XRPL Testnet", body: "把捐贈摘要與 Hash 寫入測試網。" },
  { label: "發放 PAWPAW Token", body: "依捐贈重量建立 Token 獎勵紀錄。" },
  { label: "檢查 NFT 里程碑", body: "達成新門檻時建立對應 NFT 徽章。" }
];

const formatNumber = (value, options) => Number(value || 0).toLocaleString("zh-TW", options);
const formatMoney = (value) => formatNumber(value, { maximumFractionDigits: 0 });
const formatWeight = (value) => formatNumber(value, { maximumFractionDigits: 1 });

export default function DonatePage() {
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
        message: error.response?.data?.message ?? "捐贈建立失敗，請確認錢包或 TrustLine 設定。"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Donation Checkout"
        icon={HeartHandshake}
        title="選擇物資，讓每一份捐贈被完整記錄。"
        description="依照 Stitch 的捐贈結帳設計，流程拆成收容所、物資、數量與鏈上憑證摘要，送出後自動建立 IPFS 與 XRPL 測試網紀錄。"
      />

      <section className="section-shell grid gap-8 py-12 lg:grid-cols-[1.15fr_0.85fr]">
        <form className="grid gap-8" onSubmit={submit}>
          <section className="panel p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container font-bold text-on-primary-container">1</span>
              <h2 className="font-display text-2xl font-black">選擇收容所</h2>
            </div>
            <label className="mt-5 block">
              <span className="sr-only">收容所</span>
              <select className="input h-14" value={shelterId} onChange={(event) => setShelterId(event.target.value)}>
                <option value="">由平台自動分配最適合的收容所</option>
                {shelters.map((shelter) => (
                  <option key={shelter.id} value={shelter.id}>
                    {shelter.name} / {shelter.city}
                  </option>
                ))}
              </select>
            </label>
          </section>

          <section className="panel p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container font-bold text-on-primary-container">2</span>
              <h2 className="font-display text-2xl font-black">選擇捐贈物資</h2>
            </div>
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
                      <span className="block font-display text-xl font-black">{item.name}</span>
                      <span className="mt-2 block text-sm leading-6 text-on-surface-variant">{item.description}</span>
                    </span>
                    {selectedFeed === item.id ? <CheckCircle2 className="shrink-0 text-primary" size={22} /> : null}
                  </span>
                  <span className="mt-5 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className="inline-flex rounded-full bg-secondary-container px-3 py-1 text-on-secondary-container">
                      NT$ {formatMoney(item.unitPrice)}
                    </span>
                    <span className="inline-flex rounded-full bg-surface-container-high px-3 py-1 text-on-surface-variant">
                      {item.id === "feed-custom" ? "NT$100 = 1 kg" : `${formatWeight(item.weightKg)} kg / 組`}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="panel p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container font-bold text-on-primary-container">3</span>
              <h2 className="font-display text-2xl font-black">確認數量</h2>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {feedItem?.id === "feed-custom" ? (
                <label className="grid gap-2 text-sm font-bold">
                  自訂金額
                  <input className="input" type="number" min="100" value={customAmount} onChange={(event) => setCustomAmount(event.target.value)} />
                </label>
              ) : (
                <label className="grid gap-2 text-sm font-bold">
                  數量
                  <input className="input" type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
                </label>
              )}
            </div>
          </section>

          <button className="btn-primary w-full md:w-fit disabled:cursor-not-allowed disabled:opacity-75" type="submit" disabled={loading}>
            {loading ? <LoaderCircle className="animate-spin" size={18} /> : <HeartHandshake size={18} />}
            {loading ? "建立鏈上捐贈中..." : "送出捐贈並建立憑證"}
          </button>
        </form>

        <aside className="grid h-fit gap-4 lg:sticky lg:top-28">
          <div className="panel p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <ReceiptText size={22} />
              </div>
              <div>
                <h2 className="font-display text-2xl font-black">捐贈摘要</h2>
                <p className="text-sm text-on-surface-variant">送出前快速確認</p>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 text-sm">
              <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
                <dt className="text-on-surface-variant">品項</dt>
                <dd className="text-right font-bold">{feedItem?.name ?? "-"}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
                <dt className="text-on-surface-variant">重量</dt>
                <dd className="text-right font-bold">{formatWeight(weight)} kg</dd>
              </div>
              {feedItem && feedItem.id !== "feed-custom" ? (
                <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
                  <dt className="text-on-surface-variant">數量</dt>
                  <dd className="text-right font-bold">
                    {selectedQuantity} 組，每組 {formatWeight(feedItem.weightKg)} kg
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
                <dt className="text-on-surface-variant">單價</dt>
                <dd className="text-right font-bold">
                  {feedItem
                    ? feedItem.id === "feed-custom"
                      ? "NT$100 / kg"
                      : `NT$ ${formatMoney(feedItem.unitPrice)} / 組`
                    : "-"}
                </dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
                <dt className="text-on-surface-variant">金額</dt>
                <dd className="text-right font-bold">NT$ {formatMoney(total)}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-primary-container/35 px-4 py-3">
                <dt className="text-primary">預估 Token</dt>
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

function CredentialPreviewCard() {
  return (
    <div className="panel warm-band p-6">
      <div className="flex items-center gap-2 text-sm font-black text-primary">
        <ShieldCheck size={17} />
        透明流程
      </div>
      <ol className="mt-4 grid gap-3 text-sm text-on-surface-variant">
        {credentialSteps.map((step, index) => (
          <li key={step.label} className="flex gap-3">
            <span className="font-black text-on-surface">{String(index + 1).padStart(2, "0")}</span>
            {step.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

function CredentialProgressCard({ activeStep }) {
  return (
    <div className="panel border-primary bg-primary-container/15 p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-primary">
        <LoaderCircle className="animate-spin" size={19} />
        正在建立捐贈憑證
      </div>
      <p className="mt-2 text-sm leading-6 text-on-surface-variant">
        系統正在處理 IPFS、XRPL 與獎勵流程，這通常需要幾秒鐘。請先不要重複送出。
      </p>
      <ol className="mt-4 grid gap-3">
        {credentialSteps.map((step, index) => {
          const done = index < activeStep;
          const active = index === activeStep;
          return (
            <li key={step.label} className="flex gap-3 rounded-xl bg-white/70 px-3 py-3">
              <span
                className={[
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black",
                  done ? "bg-primary text-on-primary" : active ? "bg-secondary-container text-on-secondary-container" : "bg-surface-container text-on-surface-variant"
                ].join(" ")}
              >
                {done ? <CheckCircle2 size={15} /> : String(index + 1)}
              </span>
              <span>
                <span className="block text-sm font-black text-on-surface">{step.label}</span>
                <span className="mt-1 block text-xs leading-5 text-on-surface-variant">
                  {active ? "處理中..." : step.body}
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
  const tokenReward = result.rewards?.find((reward) => reward.type === "TOKEN");
  const nftRewards = result.rewards?.filter((reward) => reward.type === "NFT") ?? [];

  return (
    <div className="panel border-primary bg-primary-container/20 p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-primary">
        <Sparkles size={19} />
        捐贈已建立
      </div>
      <div className="mt-3 grid gap-2 text-sm text-on-surface-variant">
        <p className="break-all">捐贈編號：{result.donationNo}</p>
        <p className="break-all">XRPL Hash：{result.xrplHash ?? "鏈上紀錄處理中"}</p>
        <p className="break-all">IPFS：{result.metadataUri ?? "IPFS metadata 處理中"}</p>
      </div>
      <div className="mt-4 grid gap-2 rounded-xl bg-white/70 p-3 text-xs text-on-surface-variant">
        <p className="font-black text-on-surface">獎勵狀態</p>
        <p>PAWPAW Token：{tokenReward ? `${tokenReward.amount} PAWPAW / ${tokenReward.status}` : "處理中"}</p>
        <p>NFT 里程碑：{nftRewards.length ? nftRewards.map((reward) => reward.nftName).join("、") : "本次未達成新里程碑"}</p>
      </div>
      {result.metadataError || result.chainError || result.rewardError ? (
        <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-primary">
          捐贈已建立，部分鏈上或獎勵流程正在等待重試。
        </p>
      ) : null}
    </div>
  );
}

function DonationErrorCard({ message }) {
  return (
    <div className="panel border-error bg-error-container p-5" aria-live="polite">
      <div className="flex items-center gap-2 font-black text-error">
        <QrCode size={19} />
        捐贈建立失敗
      </div>
      <p className="mt-3 text-sm leading-6 text-on-surface-variant">{message}</p>
    </div>
  );
}
