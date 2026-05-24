import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, HeartHandshake, PackagePlus, QrCode, ReceiptText, ShieldCheck, Sparkles } from "lucide-react";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";

export default function DonatePage() {
  const [feedItems, setFeedItems] = useState([]);
  const [shelters, setShelters] = useState([]);
  const [selectedFeed, setSelectedFeed] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [shelterId, setShelterId] = useState("");
  const [customAmount, setCustomAmount] = useState(300);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/catalog/feed-items"), api.get("/catalog/shelters")]).then(([feedResponse, shelterResponse]) => {
      setFeedItems(feedResponse.data.feedItems);
      setShelters(shelterResponse.data.shelters);
      setSelectedFeed(feedResponse.data.feedItems[0]?.id ?? "");
    });
  }, []);

  const feedItem = useMemo(() => feedItems.find((item) => item.id === selectedFeed), [feedItems, selectedFeed]);
  const total = feedItem?.id === "feed-custom" ? Number(customAmount) : (feedItem?.unitPrice ?? 0) * Number(quantity);
  const weight = feedItem?.id === "feed-custom" ? Math.round((Number(customAmount) / 100) * 10) / 10 : (feedItem?.weightKg ?? 0) * Number(quantity);
  const tokenAmount = Math.max(1, Math.round(weight * 10));

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const response = await api.post("/donations", {
        feedItemId: selectedFeed,
        quantity,
        shelterId: shelterId || null,
        customAmount
      });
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
                  <span className="mt-5 inline-flex rounded-full bg-secondary-container px-3 py-1 text-xs font-bold text-on-secondary-container">
                    NT$ {item.unitPrice}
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

          <button className="btn-primary w-full md:w-fit" type="submit" disabled={loading}>
            <HeartHandshake size={18} />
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
                <dd className="font-bold">{weight} kg</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3">
                <dt className="text-on-surface-variant">金額</dt>
                <dd className="font-bold">NT$ {total}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-xl bg-primary-container/35 px-4 py-3">
                <dt className="text-primary">預估 Token</dt>
                <dd className="font-black text-primary">{tokenAmount} PAWPAW</dd>
              </div>
            </dl>
          </div>

          <div className="panel warm-band p-6">
            <div className="flex items-center gap-2 text-sm font-black text-primary">
              <ShieldCheck size={17} />
              透明流程
            </div>
            <ol className="mt-4 grid gap-3 text-sm text-on-surface-variant">
              <li className="flex gap-3"><span className="font-black text-on-surface">01</span> 建立捐贈紀錄與 Hash</li>
              <li className="flex gap-3"><span className="font-black text-on-surface">02</span> Metadata 保存至 Pinata/IPFS</li>
              <li className="flex gap-3"><span className="font-black text-on-surface">03</span> 寫入 XRPL Testnet</li>
              <li className="flex gap-3"><span className="font-black text-on-surface">04</span> 發放 PAWPAW Token 與 NFT</li>
            </ol>
          </div>

          {result && !result.error ? (
            <div className="panel border-primary bg-primary-container/20 p-5">
              <div className="flex items-center gap-2 font-black text-primary">
                <Sparkles size={19} />
                捐贈已建立
              </div>
              <p className="mt-3 break-all text-sm text-on-surface-variant">捐贈編號：{result.donationNo}</p>
              <p className="mt-2 break-all text-sm text-on-surface-variant">XRPL Hash：{result.xrplHash ?? "鏈上紀錄處理中"}</p>
              <p className="mt-2 break-all text-sm text-on-surface-variant">IPFS：{result.metadataUri ?? "IPFS metadata 處理中"}</p>
              {result.metadataError || result.chainError || result.rewardError ? (
                <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-primary">
                  捐贈已建立，部分鏈上或獎勵流程正在等待重試。
                </p>
              ) : null}
            </div>
          ) : null}

          {result?.error ? (
            <div className="panel border-error bg-error-container p-5">
              <div className="flex items-center gap-2 font-black text-error">
                <QrCode size={19} />
                捐贈建立失敗
              </div>
              <p className="mt-3 text-sm leading-6 text-on-surface-variant">{result.message}</p>
            </div>
          ) : null}
        </aside>
      </section>
    </>
  );
}
