import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Bell,
  CheckCircle2,
  Coins,
  Database,
  Download,
  Leaf,
  LockKeyhole,
  QrCode,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  WalletCards
} from "lucide-react";
import { api } from "../lib/api";
import { badgeTitles, statusLabels } from "../lib/labels";
import { useAuthStore } from "../store/authStore";

const accountTabs = [
  { id: "profile", label: "個人資料", icon: UserRound },
  { id: "wallet", label: "錢包設定", icon: WalletCards },
  { id: "preferences", label: "隱私與通知設定", icon: SlidersHorizontal },
  { id: "securityExport", label: "安全與資料匯出", icon: LockKeyhole }
];

const defaultAccountSettings = {
  publicImpact: true,
  showNftBadges: true,
  donationProgressNotifications: true,
  xamanSignatureReminders: false,
  loginProtectionAlerts: true,
  walletChangeConfirmation: true
};

export default function ProfilePage() {
  const { user, bindWallet, updateProfile } = useAuthStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [summary, setSummary] = useState(null);
  const [recentNfts, setRecentNfts] = useState([]);
  const [displayName, setDisplayName] = useState(user?.name ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [walletAddress, setWalletAddress] = useState(user?.walletAddress ?? "");
  const [trustLine, setTrustLine] = useState(null);
  const [trustPayload, setTrustPayload] = useState(null);
  const [trustMessage, setTrustMessage] = useState("");
  const [trustLoading, setTrustLoading] = useState(false);
  const [accountSettings, setAccountSettings] = useState(() => loadAccountSettings(user?.id));
  const [settingsSavedAt, setSettingsSavedAt] = useState("");
  const [exporting, setExporting] = useState(null);
  const [exportMessage, setExportMessage] = useState("");

  useEffect(() => {
    api.get("/donations/summary/me").then((response) => setSummary(response.data.summary));
    api.get("/rewards/me").then((response) => setRecentNfts(response.data.nfts ?? []));
    loadTrustLineStatus();
  }, []);

  useEffect(() => {
    setAccountSettings(loadAccountSettings(user?.id));
    setSettingsSavedAt("");
  }, [user?.id]);

  useEffect(() => {
    setDisplayName(user?.name ?? "");
    setProfileMessage("");
  }, [user?.name]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setProfileSaving(true);
    setProfileMessage("");

    try {
      await updateProfile({ name: displayName });
      setProfileMessage("顯示名稱已更新。");
    } catch (error) {
      setProfileMessage(error.response?.data?.message ?? error.message ?? "更新失敗，請稍後再試。");
    } finally {
      setProfileSaving(false);
    }
  };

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
      setTrustMessage(error.response?.data?.message ?? "無法讀取 TrustLine 狀態。");
    }
  };

  const createTrustLine = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/trustline/request");
      setTrustPayload({ ...response.data, type: "create", title: "建立 PAWPAW TrustLine" });
      setTrustMessage("請使用 Xaman App 掃描 QR Code 並簽署 TrustSet。");
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "建立 TrustLine 請求失敗。");
    } finally {
      setTrustLoading(false);
    }
  };

  const createReturnTokenRequest = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/pawpaw/return/request");
      setTrustPayload({ ...response.data, type: "return", title: "退回 PAWPAW Token" });
      setTrustMessage(`請使用 Xaman App 簽署，將 ${response.data.amount} PAWPAW 退回 issuer。`);
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "建立 PAWPAW 退回請求失敗。");
    } finally {
      setTrustLoading(false);
    }
  };

  const createRemoveTrustLineRequest = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/trustline/remove/request");
      setTrustPayload({ ...response.data, type: "remove", title: "解除 PAWPAW TrustLine" });
      setTrustMessage("請使用 Xaman App 簽署，將 PAWPAW TrustLine limit 設為 0。");
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "建立 TrustLine 解除請求失敗。");
    } finally {
      setTrustLoading(false);
    }
  };

  const verifyTrustLine = async () => {
    if (!trustPayload?.uuid) return;
    setTrustLoading(true);
    try {
      const endpoint = trustPayload.type === "return"
        ? "/wallet/pawpaw/return/verify"
        : trustPayload.type === "remove"
          ? "/wallet/trustline/remove/verify"
          : "/wallet/trustline/verify";
      const response = await api.post(endpoint, { uuid: trustPayload.uuid });
      if (response.status === 202 || response.data.signed === false) {
        setTrustMessage(response.data.message ?? "仍在等待 Xaman 簽署。");
      } else {
        setTrustLine(response.data.trustLine);
        setTrustPayload(null);
        setTrustMessage(response.data.message ?? (response.data.trustLine?.exists ? "PAWPAW TrustLine 已建立。" : "簽署完成，但尚未偵測到 TrustLine。"));
      }
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? "驗證 TrustLine 失敗。");
    } finally {
      setTrustLoading(false);
    }
  };

  const updateAccountSetting = (key, value) => {
    setAccountSettings((current) => {
      const next = { ...current, [key]: value };
      localStorage.setItem(accountSettingsStorageKey(user?.id), JSON.stringify(next));
      return next;
    });
    setSettingsSavedAt(new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }));
  };

  const exportAccountData = async (type) => {
    setExporting(type);
    setExportMessage("");

    try {
      const [summaryResponse, donationsResponse, rewardsResponse, trustLineResult] = await Promise.all([
        api.get("/donations/summary/me"),
        api.get("/donations"),
        api.get("/rewards/me"),
        api.get("/wallet/trustline/status").then((response) => response.data).catch((error) => ({
          error: error.response?.data?.message ?? "無法讀取 TrustLine 狀態。"
        }))
      ]);
      const exportedAt = new Date().toISOString();
      const basePayload = {
        exportedAt,
        account: {
          id: user?.id,
          name: user?.name,
          role: user?.role,
          loginType: isXamanAccount ? "Xaman" : "email",
          walletAddress: user?.walletAddress ?? null
        },
        settings: accountSettings
      };
      const payload = type === "profile"
        ? {
            ...basePayload,
            contact: isXamanAccount ? null : { email: user?.email ?? null, phone: user?.phone ?? null },
            trustLine: trustLineResult
          }
        : {
            ...basePayload,
            summary: summaryResponse.data.summary,
            donations: donationsResponse.data.donations,
            rewards: rewardsResponse.data.rewards
          };

      downloadJson(`pawpawchain-${type}-${exportedAt.slice(0, 10)}.json`, payload);
      setExportMessage(type === "profile" ? "個人資料已匯出。" : "影響力摘要已匯出。");
    } catch (error) {
      setExportMessage(error.response?.data?.message ?? "資料匯出失敗，請稍後再試。");
    } finally {
      setExporting(null);
    }
  };

  const initials = user?.name?.slice(0, 1) ?? "P";
  const isXamanAccount = user?.email?.endsWith("@xaman.pawpaw");
  const activeLabel = accountTabs.find((tab) => tab.id === activeTab)?.label ?? "個人資料";
  const trimmedDisplayName = displayName.trim();
  const profileNameUnchanged = trimmedDisplayName === (user?.name ?? "");
  const pawpawBalance = Number(trustLine?.balance ?? 0);
  const hasPawpawBalance = pawpawBalance > 0;
  const earnedNfts = [...recentNfts]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3);

  return (
    <section className="min-h-screen bg-background pt-28">
      <div className="section-shell grid gap-6 pb-16 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden h-fit rounded-xl border border-outline-variant bg-surface-container-low p-4 shadow-soft lg:sticky lg:top-28 lg:block">
          <div className="mb-6 px-4 pt-2">
            <h2 className="font-display text-2xl font-black text-primary">帳號導覽</h2>
          </div>
          <AccountNav activeTab={activeTab} onChange={setActiveTab} />
        </aside>

        <main className="min-w-0">
          <header className="mb-6">
            <p className="eyebrow">
              <WalletCards size={14} />
              Account Settings
            </p>
            <h1 className="mt-4 font-display text-4xl font-black leading-tight text-on-surface md:text-5xl">個人檔案與錢包中心</h1>
            <p className="mt-3 max-w-3xl text-lg leading-8 text-on-surface-variant">
              目前正在管理：{activeLabel}
            </p>
          </header>

          <div className="mb-6 rounded-xl border border-outline-variant bg-surface-container-low p-3 lg:hidden">
            <AccountNav activeTab={activeTab} onChange={setActiveTab} compact />
          </div>

          {activeTab === "profile" ? (
            <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
              <article className="panel h-full p-5 xl:col-span-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-primary-container bg-primary text-3xl font-black text-on-primary">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-black text-on-surface">{user?.name ?? "PawPawChain User"}</h2>
                    <p className="mt-1 text-sm font-bold text-primary">{roleLabel(user?.role)}</p>
                  </div>
                </div>

                <form className="mt-6 grid gap-2" onSubmit={saveProfile}>
                  <label className="grid gap-2 text-sm font-bold">
                    顯示名稱
                    <input
                      className="input"
                      maxLength={40}
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      placeholder="PawPawChain User"
                    />
                  </label>
                  <button
                    className="btn-primary w-fit"
                    type="submit"
                    disabled={profileSaving || !trimmedDisplayName || profileNameUnchanged}
                  >
                    <CheckCircle2 size={17} />
                    {profileSaving ? "儲存中..." : "儲存名稱"}
                  </button>
                  {profileMessage ? <p className="text-sm font-bold text-primary">{profileMessage}</p> : null}
                </form>

                <div className="mt-6 grid gap-3">
                  {isXamanAccount ? (
                    <>
                      <ProfileRow label="登入方式" value="Xaman 錢包" />
                      <ProfileRow label="錢包地址" value={shortAddress(user?.walletAddress)} />
                    </>
                  ) : (
                    <>
                      <ProfileRow label="電子郵件" value={user?.email} />
                      <ProfileRow label="手機號碼" value={user?.phone || "尚未設定"} />
                    </>
                  )}
                  <ProfileRow
                    label="帳號狀態"
                    value={
                      <span className="rounded-full bg-primary-container px-3 py-1 text-xs font-bold text-on-primary-container">
                        已驗證
                      </span>
                    }
                  />
                </div>
              </article>

              <article className="panel flex flex-col bg-white p-5 shadow-[0_18px_55px_rgba(31,54,36,0.12)] xl:col-span-7">
                <div>
                  <h2 className="font-display text-2xl font-black text-on-surface">個人公益概覽</h2>
                </div>
                <div className="grid flex-1 auto-rows-fr gap-3 pt-5 md:grid-cols-2">
                  <ImpactMetric icon={Leaf} label="累積捐贈重量" value={summary?.totalWeightKg ?? 0} unit="kg" />
                  <ImpactMetric icon={Award} label="NFT 徽章" value={summary?.nftCount ?? 0} unit="枚" />
                  <ImpactMetric className="md:col-span-2" icon={Coins} label="已獲得 Token" value={summary?.tokenBalance ?? 0} unit="PAW" />
                </div>
              </article>

              <article className="panel p-5 xl:col-span-12">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-black text-on-surface">最近獲得的徽章</h2>
                  <Link className="text-sm font-bold text-primary underline" to="/nfts">查看畫廊</Link>
                </div>
                {!accountSettings.showNftBadges ? (
                  <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
                    <ShieldCheck className="mx-auto text-primary" size={34} />
                    <p className="mt-3 font-bold text-on-surface">NFT 徽章已隱藏</p>
                    <p className="mt-1 text-sm text-on-surface-variant">可在隱私與通知設定中重新開啟顯示。</p>
                  </div>
                ) : earnedNfts.length > 0 ? (
                    <div className="flex gap-3 overflow-x-auto pb-2">
                    {earnedNfts.map((nft) => (
                      <NftPreview
                        key={nft.id}
                        src={nft.imageGatewayUrl || nft.localPreviewUrl}
                        title={badgeTitles[nft.nftName] ?? nft.nftName ?? "公益徽章"}
                        status={nft.claimStatus}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
                    <Award className="mx-auto text-primary" size={34} />
                    <p className="mt-3 font-bold text-on-surface">尚未獲得 NFT 徽章</p>
                    <p className="mt-1 text-sm text-on-surface-variant">達成捐贈里程碑後，這裡會顯示真實建立的徽章。</p>
                  </div>
                )}
              </article>
            </div>
          ) : null}

          {activeTab === "wallet" ? (
            <article className="panel max-w-4xl border-2 border-primary/20 p-5">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <WalletCards className="text-primary" size={22} />
                  <h2 className="font-display text-2xl font-black text-on-surface">Xaman 錢包設定</h2>
                </div>
                <span className="flex items-center gap-1 text-xs font-bold text-tertiary">
                  <span className="h-2 w-2 rounded-full bg-tertiary" />
                  {walletAddress ? "已連結" : "未連結"}
                </span>
              </div>

              <form className="grid gap-3" onSubmit={saveWallet}>
                <label className="grid gap-2 text-sm font-bold">
                  錢包地址 (XRPL)
                  <input className="input font-mono" value={walletAddress} onChange={(event) => setWalletAddress(event.target.value)} placeholder="r..." />
                </label>
                <button className="btn-secondary w-fit" type="submit">儲存錢包</button>
              </form>

              <div className="mt-5 rounded-xl bg-surface-container-low p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-black text-on-surface">
                      <ShieldCheck className="text-primary" size={18} />
                      PAWPAW TrustLine
                    </div>
                    <p className="mt-2 text-sm leading-6 text-on-surface-variant">TrustLine 是 XRPL 接收 PAWPAW Token 的必要設定。</p>
                  </div>
                  {trustLine?.exists ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-on-primary">
                      <CheckCircle2 size={14} />
                      已建立
                    </span>
                  ) : (
                    <span className="rounded-full bg-secondary-container px-3 py-1 text-xs font-bold text-on-secondary-container">未建立</span>
                  )}
                </div>

                {trustMessage ? <p className="mt-3 text-sm font-bold text-on-surface-variant">{trustMessage}</p> : null}

                {trustLine?.issuer ? (
                  <div className="mt-3 grid gap-2 rounded-xl bg-white/70 p-3 text-xs text-on-surface-variant">
                    <p className="break-all">Issuer：{trustLine.issuer}</p>
                    <p>Currency：{trustLine.currency}</p>
                    {trustLine.chainCurrency ? <p className="break-all">XRPL Code：{trustLine.chainCurrency}</p> : null}
                    <p>Limit：{trustLine.limit}</p>
                    <p>Balance：{trustLine.balance}</p>
                  </div>
                ) : null}

                {trustPayload ? (
                  <div className="mt-4 grid gap-4 rounded-xl border border-outline-variant bg-white/75 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
                    <img src={trustPayload.qrPng} alt="Xaman TrustLine QR Code" className="h-32 w-32 rounded-xl border border-outline-variant bg-white object-cover" />
                    <div className="text-sm text-on-surface-variant">
                      <p className="font-black text-on-surface">{trustPayload.title ?? "使用 Xaman App 掃描"}</p>
                      <p className="mt-1 break-all font-mono text-xs">Payload：{trustPayload.uuid}</p>
                      {trustPayload.amount ? <p className="mt-1 text-xs">Amount：{trustPayload.amount} PAWPAW</p> : null}
                      <button className="btn-primary mt-3" type="button" onClick={verifyTrustLine} disabled={trustLoading}>
                        驗證簽署
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-secondary" type="button" onClick={loadTrustLineStatus} disabled={trustLoading}>
                    <RefreshCw size={17} />
                    重新整理
                  </button>
                  {!trustLine?.exists ? (
                    <button className="btn-primary" type="button" onClick={createTrustLine} disabled={trustLoading || !walletAddress}>
                      <QrCode size={17} />
                      建立 TrustLine
                    </button>
                  ) : null}
                  {trustLine?.exists && hasPawpawBalance ? (
                    <button className="btn-secondary" type="button" onClick={createReturnTokenRequest} disabled={trustLoading || !walletAddress}>
                      <RefreshCw size={17} />
                      退回 PAWPAW Token
                    </button>
                  ) : null}
                  {trustLine?.exists && !hasPawpawBalance ? (
                    <button className="btn-secondary" type="button" onClick={createRemoveTrustLineRequest} disabled={trustLoading || !walletAddress}>
                      <QrCode size={17} />
                      解除 TrustLine
                    </button>
                  ) : null}
                </div>
                {trustLine?.exists && hasPawpawBalance ? (
                  <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-on-surface-variant">
                    解除 TrustLine 前，需要先把 PAWPAW 餘額退回或轉走。
                  </p>
                ) : null}
              </div>
            </article>
          ) : null}

          {activeTab === "preferences" ? (
            <article className="panel p-5">
              <div className="mb-8 flex items-center gap-2 border-b border-outline-variant pb-4">
                <ShieldCheck className="text-primary" size={22} />
                <h2 className="font-display text-2xl font-black text-on-surface">隱私與通知設定</h2>
              </div>
              <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
                <SettingsGroup title="隱私設定">
                  <ToggleRow
                    title="公開個人影響力"
                    body="允許其他使用者在公開頁面看到你的累積公益數據。"
                    checked={accountSettings.publicImpact}
                    onChange={(checked) => updateAccountSetting("publicImpact", checked)}
                  />
                  <ToggleRow
                    title="顯示 NFT 徽章"
                    body="在個人公益身份中公開展示已獲得的 NFT 徽章。"
                    checked={accountSettings.showNftBadges}
                    icon={Award}
                    onChange={(checked) => updateAccountSetting("showNftBadges", checked)}
                  />
                </SettingsGroup>
                <SettingsGroup title="通知偏好">
                  <ToggleRow
                    title="捐贈進度通知"
                    body="當物資入庫、上鏈或完成發放時接收通知。"
                    checked={accountSettings.donationProgressNotifications}
                    icon={Bell}
                    onChange={(checked) => updateAccountSetting("donationProgressNotifications", checked)}
                  />
                  <ToggleRow
                    title="Xaman 簽署提醒"
                    body="TrustLine 或 NFT 發送需要錢包確認時提醒你。"
                    checked={accountSettings.xamanSignatureReminders}
                    icon={WalletCards}
                    onChange={(checked) => updateAccountSetting("xamanSignatureReminders", checked)}
                  />
                </SettingsGroup>
              </div>
              {settingsSavedAt ? (
                <p className="mt-6 rounded-xl bg-primary-container/40 px-4 py-3 text-sm font-bold text-primary">
                  設定已保存於這台裝置：{settingsSavedAt}
                </p>
              ) : null}
            </article>
          ) : null}

          {activeTab === "securityExport" ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <article className="panel p-5">
                <div className="mb-6 flex items-center gap-2">
                  <LockKeyhole className="text-primary" size={22} />
                  <h2 className="font-display text-2xl font-black text-on-surface">安全設定</h2>
                </div>
                <div className="grid gap-5">
                  <ToggleRow
                    title="登入保護提醒"
                    body="當帳號在新裝置登入時通知你確認是否為本人操作。"
                    checked={accountSettings.loginProtectionAlerts}
                    icon={ShieldCheck}
                    onChange={(checked) => updateAccountSetting("loginProtectionAlerts", checked)}
                  />
                  <ToggleRow
                    title="錢包異動確認"
                    body="重新綁定或移除 Xaman 錢包前，需要再次確認帳號身份。"
                    checked={accountSettings.walletChangeConfirmation}
                    icon={WalletCards}
                    onChange={(checked) => updateAccountSetting("walletChangeConfirmation", checked)}
                  />
                </div>
                {settingsSavedAt ? (
                  <p className="mt-6 rounded-xl bg-primary-container/40 px-4 py-3 text-sm font-bold text-primary">
                    安全設定已保存於這台裝置：{settingsSavedAt}
                  </p>
                ) : null}
              </article>

              <article className="panel p-5">
                <div className="mb-6 flex items-center gap-2">
                  <Download className="text-primary" size={22} />
                  <h2 className="font-display text-2xl font-black text-on-surface">資料匯出</h2>
                </div>
                <p className="text-sm leading-7 text-on-surface-variant">
                  匯出個人資料、錢包綁定紀錄與公益影響力摘要，方便保存或提供給會計與報稅流程使用。
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button className="btn-secondary" type="button" onClick={() => exportAccountData("profile")} disabled={Boolean(exporting)}>
                    <Database size={17} />
                    {exporting === "profile" ? "匯出中..." : "匯出個人資料"}
                  </button>
                  <button className="btn-secondary" type="button" onClick={() => exportAccountData("impact")} disabled={Boolean(exporting)}>
                    <Leaf size={17} />
                    {exporting === "impact" ? "匯出中..." : "匯出影響力摘要"}
                  </button>
                </div>
                {exportMessage ? (
                  <p className="mt-4 rounded-xl bg-surface-container-low px-4 py-3 text-sm font-bold text-on-surface-variant">
                    {exportMessage}
                  </p>
                ) : null}
              </article>
            </div>
          ) : null}
        </main>
      </div>
    </section>
  );
}

function AccountNav({ activeTab, onChange, compact }) {
  return (
    <nav className={compact ? "grid gap-2 sm:grid-cols-2" : "grid gap-1"} aria-label="帳號導覽">
      {accountTabs.map((item) => (
        <AccountNavItem
          key={item.id}
          icon={item.icon}
          label={item.label}
          active={activeTab === item.id}
          onClick={() => onChange(item.id)}
        />
      ))}
    </nav>
  );
}

function AccountNavItem({ icon: Icon, label, active, onClick }) {
  return (
    <button
      className={[
        "flex w-full items-center gap-3 rounded-full px-4 py-2 text-left text-sm font-bold transition",
        active ? "bg-primary-container text-on-primary-container" : "text-on-surface-variant hover:bg-surface-variant/50 hover:text-primary"
      ].join(" ")}
      type="button"
      onClick={onClick}
    >
      <Icon size={18} />
      <span>{label}</span>
    </button>
  );
}

function ProfileRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-surface-container-low px-4 py-3 text-sm">
      <span className="text-on-surface-variant">{label}</span>
      <span className="min-w-0 truncate text-right font-bold text-on-surface">{value}</span>
    </div>
  );
}

function ImpactMetric({ icon: Icon, label, value, unit, className = "" }) {
  return (
    <div className={`flex h-full min-h-[150px] flex-col rounded-xl border border-outline-variant bg-white p-4 shadow-[0_10px_28px_rgba(31,54,36,0.07)] ${className}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Icon size={21} strokeWidth={2.2} />
        </span>
        <span className="text-sm font-black text-on-surface">
          {label}
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <span className="block whitespace-nowrap text-center font-display text-3xl font-black leading-none text-primary md:text-4xl">
          {value}
          <small className="ml-1 text-base md:text-lg">{unit}</small>
        </span>
      </div>
    </div>
  );
}

function NftPreview({ src, title, status }) {
  return (
    <div className="min-w-[112px] max-w-[112px]">
      {src ? (
        <img src={src} alt={title} className="aspect-square w-full rounded-xl border border-outline-variant object-cover shadow-sm" />
      ) : (
        <div className="flex aspect-square w-full items-center justify-center rounded-xl border border-outline-variant bg-primary-fixed text-primary shadow-sm">
          <Award size={40} />
        </div>
      )}
      <p className="mt-2 truncate text-center text-xs font-bold text-on-surface">{title}</p>
      {status ? <p className="mt-1 text-center text-[11px] font-bold text-on-surface-variant">{statusLabels[status] ?? status}</p> : null}
    </div>
  );
}

function SettingsGroup({ title, children }) {
  return (
    <div className="space-y-6">
      <h3 className="border-l-4 border-primary pl-3 text-lg font-bold text-on-surface">{title}</h3>
      {children}
    </div>
  );
}

function ToggleRow({ title, body, checked, icon: Icon = UserRound, onChange }) {
  return (
    <div className="flex items-center justify-between gap-5">
      <div className="flex gap-3">
        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-primary">
          <Icon size={18} />
        </div>
        <div>
          <p className="font-bold text-on-surface">{title}</p>
          <p className="mt-1 text-sm leading-6 text-on-surface-variant">{body}</p>
        </div>
      </div>
      <label className="relative inline-flex cursor-pointer items-center">
        <input className="peer sr-only" type="checkbox" checked={checked} onChange={(event) => onChange?.(event.target.checked)} />
        <span className="h-6 w-11 rounded-full bg-outline-variant after:absolute after:left-[2px] after:top-0.5 after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white" />
      </label>
    </div>
  );
}

function roleLabel(role) {
  if (role === "ADMIN") return "平台管理員";
  if (role === "SHELTER_ADMIN") return "收容所管理員";
  return "公益守護者";
}

function shortAddress(address) {
  if (!address) return "尚未連結";
  if (address.length <= 18) return address;
  return `${address.slice(0, 8)}...${address.slice(-6)}`;
}

function accountSettingsStorageKey(userId) {
  return `pawpaw-account-settings:${userId ?? "guest"}`;
}

function loadAccountSettings(userId) {
  try {
    const raw = localStorage.getItem(accountSettingsStorageKey(userId));
    return raw ? { ...defaultAccountSettings, ...JSON.parse(raw) } : defaultAccountSettings;
  } catch {
    return defaultAccountSettings;
  }
}

function downloadJson(fileName, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
