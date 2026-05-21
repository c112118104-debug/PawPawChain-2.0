import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BadgeCheck, CheckCircle2, Coins, QrCode, RefreshCw, ShieldCheck, WalletCards } from "lucide-react";
import StatCard from "../components/StatCard";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";
import { useAuthStore } from "../store/authStore";

export default function ProfilePage() {
  const { user, bindWallet } = useAuthStore();
  const [summary, setSummary] = useState(null);
  const [walletAddress, setWalletAddress] = useState(user?.walletAddress ?? "");
  const [trustLine, setTrustLine] = useState(null);
  const [trustPayload, setTrustPayload] = useState(null);
  const [trustMessage, setTrustMessage] = useState("");
  const [trustLoading, setTrustLoading] = useState(false);

  useEffect(() => {
    api.get("/donations/summary/me").then((response) => setSummary(response.data.summary));
    loadTrustLineStatus();
  }, []);

  const saveWallet = async (event) => {
    event.preventDefault();
    await bindWallet(walletAddress);
    await loadTrustLineStatus();
  };

  const loadTrustLineStatus = async () => {
    try {
      const response = await api.get("/wallet/trustline/status");
      setTrustLine(response.data);
      setTrustMessage(response.data.exists ? "PAWPAW TrustLine 已建立，可以接收 Token。" : response.data.message ?? "尚未建立 PAWPAW TrustLine。");
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "讀取 TrustLine 狀態失敗。");
    }
  };

  const createTrustLine = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/trustline/request");
      setTrustPayload(response.data);
      setTrustMessage("請用 Xaman App 掃描 QR Code 並簽署 TrustSet。");
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "建立 TrustLine 請求失敗。");
    } finally {
      setTrustLoading(false);
    }
  };

  const verifyTrustLine = async () => {
    if (!trustPayload?.uuid) return;
    setTrustLoading(true);
    try {
      const response = await api.post("/wallet/trustline/verify", { uuid: trustPayload.uuid });
      if (response.status === 202 || response.data.signed === false) {
        setTrustMessage(response.data.message ?? "尚未完成 Xaman 簽署。");
      } else {
        setTrustLine(response.data.trustLine);
        setTrustPayload(null);
        setTrustMessage(response.data.message ?? (response.data.trustLine?.exists ? "PAWPAW TrustLine 已建立。" : "簽署已完成，等待鏈上狀態更新。"));
      }
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "驗證 TrustLine 失敗。");
    } finally {
      setTrustLoading(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Wallet Center"
        icon={WalletCards}
        title="錢包中心"
        description="管理個人資料、XRPL / Xaman 錢包與 PAWPAW TrustLine，確認你能接收 Token 與 NFT。"
      />

      <section className="section-shell py-10">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="panel overflow-hidden">
            <div className="p-6">
              <div className="grid gap-2 text-sm">
                <p><span className="text-[#637168]">姓名：</span>{user?.name}</p>
                <p><span className="text-[#637168]">Email：</span>{user?.email}</p>
                <p><span className="text-[#637168]">電話：</span>{user?.phone || "未填寫"}</p>
                <p><span className="text-[#637168]">角色：</span>{user?.role}</p>
              </div>

              <form className="mt-6 grid gap-3" onSubmit={saveWallet}>
                <label className="grid gap-2 text-sm font-bold">
                  XRPL / Xaman 錢包地址
                  <input className="input" value={walletAddress} onChange={(event) => setWalletAddress(event.target.value)} placeholder="r..." />
                </label>
                <button className="btn-primary" type="submit">儲存錢包地址</button>
              </form>

              <div className="mt-6 rounded-md border border-[#eadfce] bg-[#fff8eb] p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 font-black text-ink">
                      <ShieldCheck className="text-leaf" size={19} />
                      PAWPAW TrustLine
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[#6c5c48]">TrustLine 是 XRPL 接收自訂 Token 的必要設定，可透過 Xaman 簽署建立。</p>
                  </div>
                  {trustLine?.exists ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-mint px-2.5 py-1 text-xs font-black text-leaf">
                      <CheckCircle2 size={14} />
                      已建立
                    </span>
                  ) : (
                    <span className="rounded-md bg-[#fff4d6] px-2.5 py-1 text-xs font-black text-[#8a5a00]">未建立</span>
                  )}
                </div>

                {trustMessage ? <p className="mt-3 text-sm font-bold text-[#6c5c48]">{trustMessage}</p> : null}

                {trustLine?.accountNotFound ? (
                  <div className="mt-3 rounded-md border border-[#f0c28f] bg-[#fff4d6] p-3 text-sm leading-6 text-[#7a5418]">
                    這個帳號尚未在 XRPL Testnet 啟用，請先用 Xaman Testnet 錢包領取測試 XRP。
                  </div>
                ) : null}

                {trustLine?.issuer ? (
                  <div className="mt-3 grid gap-2 rounded-md bg-white/70 p-3 text-xs text-[#637168]">
                    <p className="break-all">Issuer：{trustLine.issuer}</p>
                    <p>Currency：{trustLine.currency}</p>
                    {trustLine.chainCurrency ? <p className="break-all">XRPL Code：{trustLine.chainCurrency}</p> : null}
                    <p>Limit：{trustLine.limit}</p>
                    <p>Balance：{trustLine.balance}</p>
                  </div>
                ) : null}

                {trustPayload ? (
                  <div className="mt-4 grid gap-4 rounded-md border border-[#eadfce] bg-white/75 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
                    <img src={trustPayload.qrPng} alt="Xaman TrustLine QR Code" className="h-32 w-32 rounded-md border border-[#eadfce] bg-white object-cover" />
                    <div className="text-sm text-[#6c5c48]">
                      <p className="font-black text-ink">請使用 Xaman App 掃描</p>
                      <p className="mt-1 break-all text-xs">Payload：{trustPayload.uuid}</p>
                      <button className="btn-primary mt-3" type="button" onClick={verifyTrustLine} disabled={trustLoading}>
                        確認簽署
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-secondary" type="button" onClick={loadTrustLineStatus} disabled={trustLoading}>
                    <RefreshCw size={17} />
                    重新檢查
                  </button>
                  {!trustLine?.exists ? (
                    <button className="btn-primary" type="button" onClick={createTrustLine} disabled={trustLoading || !walletAddress}>
                      <QrCode size={17} />
                      建立 TrustLine
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="grid auto-rows-fr gap-4 md:grid-cols-2">
            <StatCard icon={BadgeCheck} label="累計捐贈重量" value={`${summary?.totalWeightKg ?? 0} kg`} hint="所有完成捐贈的物資重量。" />
            <StatCard icon={Coins} label="PAWPAW Token" value={summary?.tokenBalance ?? 0} hint="捐贈獎勵累計數量。" />
            <Link to="/nfts" className="block h-full">
              <StatCard icon={Award} label="NFT 徽章" value={summary?.nftCount ?? 0} hint="查看你的公益徽章收藏。" />
            </Link>
            <StatCard icon={WalletCards} label="捐贈筆數" value={summary?.donationCount ?? 0} hint={`累計金額 NT$ ${summary?.totalAmount ?? 0}`} />
          </div>
        </div>
      </section>
    </>
  );
}
