import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, HeartHandshake, PackagePlus, ReceiptText, ShieldCheck, Sparkles } from "lucide-react";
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
        message: error.response?.data?.message ?? "捐贈建立失敗，請確認錢包、TrustLine 或稍後再試。"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Donation Checkout"
        icon={PackagePlus}
        title="選擇一份今天就能抵達浪浪碗裡的心意"
        description="系統會把捐贈摘要寫入 IPFS 與 XRPL，並依物資重量發放 PAWPAW Token 與 NFT 徽章。"
      />

      <section className="section-shell grid gap-6 py-10 lg:grid-cols-[1.18fr_0.82fr]">
        <form className="panel overflow-hidden" onSubmit={submit}>
          <div className="p-6">
            <div className="grid gap-4 md:grid-cols-2">
              {feedItems.map((item) => (
                <label
                  key={item.id}
                  className={`card-hover relative cursor-pointer rounded-md border p-4 ${
                    selectedFeed === item.id ? "border-[#d8a64e] bg-[#fff8eb] shadow-[0_18px_36px_rgba(216,166,78,0.16)]" : "border-[#eadfce] bg-white/90"
                  }`}
                >
                  <input className="sr-only" type="radio" name="feedItem" checked={selectedFeed === item.id} onChange={() => setSelectedFeed(item.id)} />
                  <span className="flex items-start justify-between gap-3">
                    <span>
                      <span className="block font-black">{item.name}</span>
                      <span className="mt-1 block text-sm leading-6 text-[#637168]">{item.description}</span>
                    </span>
                    {selectedFeed === item.id ? <CheckCircle2 className="shrink-0 text-leaf" size={20} /> : null}
                  </span>
                  <span className="mt-4 inline-flex rounded-md bg-[#fff4d6] px-2.5 py-1 text-sm font-black text-[#8a5a00]">NT$ {item.unitPrice}</span>
                </label>
              ))}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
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
              <label className="grid gap-2 text-sm font-bold md:col-span-2">
                指定收容所
                <select className="input" value={shelterId} onChange={(event) => setShelterId(event.target.value)}>
                  <option value="">由系統自動分配</option>
                  {shelters.map((shelter) => (
                    <option key={shelter.id} value={shelter.id}>
                      {shelter.name} / {shelter.city}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <button className="btn-primary mt-6 w-full sm:w-auto" type="submit" disabled={loading}>
              <HeartHandshake size={18} />
              {loading ? "正在建立捐贈..." : "送出捐贈並建立鏈上憑證"}
            </button>
          </div>
        </form>

        <aside className="grid h-fit gap-4">
          <div className="panel p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-ink text-white">
                <ReceiptText size={22} />
              </div>
              <div>
                <h2 className="text-2xl font-black">捐贈摘要</h2>
                <p className="text-sm text-[#637168]">送出前快速確認</p>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 text-sm">
              <div className="flex justify-between gap-4 rounded-md bg-[#fff8eb] px-3 py-2">
                <dt className="text-[#637168]">品項</dt>
                <dd className="font-bold">{feedItem?.name}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-md bg-[#fff8eb] px-3 py-2">
                <dt className="text-[#637168]">重量</dt>
                <dd className="font-bold">{weight} kg</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-md bg-[#fff8eb] px-3 py-2">
                <dt className="text-[#637168]">金額</dt>
                <dd className="font-bold">NT$ {total}</dd>
              </div>
              <div className="flex justify-between gap-4 rounded-md bg-mint px-3 py-2">
                <dt className="text-leaf">預估 Token</dt>
                <dd className="font-black text-leaf">{tokenAmount} PAWPAW</dd>
              </div>
              <p className="text-xs leading-5 text-[#637168]">每 1 kg 捐贈約可獲得 10 PAWPAW，自訂金額以 NT$100 估算 1 kg。</p>
            </dl>
          </div>

          <div className="panel warm-band p-6">
            <div className="flex items-center gap-2 text-sm font-black text-coral">
              <ShieldCheck size={17} />
              透明流程
            </div>
            <ol className="mt-4 grid gap-3 text-sm text-[#6c5c48]">
              <li className="flex gap-3"><span className="font-black text-ink">01</span> 建立捐贈摘要與紀錄 Hash</li>
              <li className="flex gap-3"><span className="font-black text-ink">02</span> Metadata 保存至 Pinata/IPFS</li>
              <li className="flex gap-3"><span className="font-black text-ink">03</span> 摘要寫入 XRPL Testnet</li>
              <li className="flex gap-3"><span className="font-black text-ink">04</span> 發放 PAWPAW Token 與 NFT 徽章</li>
            </ol>
          </div>

          {result && !result.error ? (
            <div className="panel border-leaf bg-mint p-5">
              <div className="flex items-center gap-2 font-black text-leaf">
                <Sparkles size={19} />
                捐贈建立成功
              </div>
              <p className="mt-3 break-all text-sm text-[#4e5b52]">捐贈編號：{result.donationNo}</p>
              <p className="mt-2 break-all text-sm text-[#4e5b52]">XRPL Hash：{result.xrplHash}</p>
              <p className="mt-2 break-all text-sm text-[#4e5b52]">IPFS：{result.metadataUri}</p>
            </div>
          ) : null}

          {result?.error ? (
            <div className="panel border-coral bg-[#ffe2d9] p-5">
              <div className="flex items-center gap-2 font-black text-coral">
                <Sparkles size={19} />
                捐贈建立失敗
              </div>
              <p className="mt-3 text-sm leading-6 text-[#6c5c48]">{result.message}</p>
            </div>
          ) : null}
        </aside>
      </section>
    </>
  );
}
