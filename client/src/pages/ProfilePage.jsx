import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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
import { getBadgeTitle, getStatusLabel } from "../lib/labels";
import { useAuthStore } from "../store/authStore";

const accountTabs = [
  { id: "profile", labelKey: "profile.tabs.profile", icon: UserRound },
  { id: "wallet", labelKey: "profile.tabs.wallet", icon: WalletCards },
  { id: "preferences", labelKey: "profile.tabs.preferences", icon: SlidersHorizontal },
  { id: "securityExport", labelKey: "profile.tabs.securityExport", icon: LockKeyhole }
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
  const { i18n, t } = useTranslation();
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
      setProfileMessage(t("profile.profileSaved"));
    } catch (error) {
      setProfileMessage(error.response?.data?.message ?? error.message ?? t("profile.profileSaveFailed"));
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
      setTrustMessage(response.data.exists ? t("profile.trustlineReady") : response.data.message ?? t("profile.trustlineMissing"));
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? t("profile.trustlineLoadFailed"));
    }
  };

  const createTrustLine = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/trustline/request");
      setTrustPayload({ ...response.data, type: "create", title: t("profile.createTrustline") });
      setTrustMessage(t("profile.scanTrustline"));
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? t("profile.createTrustlineFailed"));
    } finally {
      setTrustLoading(false);
    }
  };

  const createReturnTokenRequest = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/pawpaw/return/request");
      setTrustPayload({ ...response.data, type: "return", title: t("profile.returnToken") });
      setTrustMessage(t("profile.returnTokenMessage", { amount: response.data.amount }));
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? t("profile.returnTokenFailed"));
    } finally {
      setTrustLoading(false);
    }
  };

  const createRemoveTrustLineRequest = async () => {
    setTrustLoading(true);
    setTrustMessage("");
    try {
      const response = await api.post("/wallet/trustline/remove/request");
      setTrustPayload({ ...response.data, type: "remove", title: t("profile.removeTrustline") });
      setTrustMessage(t("profile.removeTrustlineMessage"));
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? t("profile.removeTrustlineFailed"));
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
        setTrustMessage(response.data.message ?? t("profile.waitingSignature"));
      } else {
        setTrustLine(response.data.trustLine);
        setTrustPayload(null);
        setTrustMessage(response.data.message ?? (response.data.trustLine?.exists ? t("profile.trustlineCreated") : t("profile.trustlineSignedNotDetected")));
      }
    } catch (error) {
      setTrustMessage(error.response?.data?.message ?? t("profile.trustlineVerifyFailed"));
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
    setSettingsSavedAt(new Date().toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" }));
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
          error: error.response?.data?.message ?? t("profile.exportTrustlineFailed")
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
      setExportMessage(type === "profile" ? t("profile.profileExported") : t("profile.impactExported"));
    } catch (error) {
      setExportMessage(error.response?.data?.message ?? t("profile.exportFailed"));
    } finally {
      setExporting(null);
    }
  };

  const initials = user?.name?.slice(0, 1) ?? "P";
  const isXamanAccount = user?.email?.endsWith("@xaman.pawpaw");
  const activeLabelKey = accountTabs.find((tab) => tab.id === activeTab)?.labelKey ?? "profile.tabs.profile";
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
            <h2 className="font-display text-2xl font-black text-primary">{t("profile.sidebarTitle")}</h2>
          </div>
          <AccountNav activeTab={activeTab} onChange={setActiveTab} />
        </aside>

        <main className="min-w-0">
          <header className="mb-6">
            <p className="eyebrow">
              <WalletCards size={14} />
              {t("profile.eyebrow")}
            </p>
            <h1 className="mt-4 font-display text-4xl font-black leading-tight text-on-surface md:text-5xl">{t("profile.title")}</h1>
            <p className="mt-3 max-w-3xl text-lg leading-8 text-on-surface-variant">
              {t("profile.currentManaging", { label: t(activeLabelKey) })}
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
                    <h2 className="font-display text-2xl font-black text-on-surface">{user?.name ?? t("profile.defaultUser")}</h2>
                    <p className="mt-1 text-sm font-bold text-primary">{roleLabel(t, user?.role)}</p>
                  </div>
                </div>

                <form className="mt-6 grid gap-2" onSubmit={saveProfile}>
                  <label className="grid gap-2 text-sm font-bold">
                    {t("profile.displayName")}
                    <input
                      className="input"
                      maxLength={40}
                      value={displayName}
                      onChange={(event) => setDisplayName(event.target.value)}
                      placeholder={t("profile.defaultUser")}
                    />
                  </label>
                  <button
                    className="btn-primary w-fit"
                    type="submit"
                    disabled={profileSaving || !trimmedDisplayName || profileNameUnchanged}
                  >
                    <CheckCircle2 size={17} />
                    {profileSaving ? t("common.saving") : t("profile.saveName")}
                  </button>
                  {profileMessage ? <p className="text-sm font-bold text-primary">{profileMessage}</p> : null}
                </form>

                <div className="mt-6 grid gap-3">
                  {isXamanAccount ? (
                    <>
                      <ProfileRow label={t("profile.loginMethod")} value={t("profile.xamanWallet")} />
                      <ProfileRow label={t("profile.walletAddress")} value={shortAddress(t, user?.walletAddress)} />
                    </>
                  ) : (
                    <>
                      <ProfileRow label={t("profile.email")} value={user?.email} />
                      <ProfileRow label={t("profile.phone")} value={user?.phone || t("profile.notSet")} />
                    </>
                  )}
                  <ProfileRow
                    label={t("profile.accountStatus")}
                    value={
                      <span className="rounded-full bg-primary-container px-3 py-1 text-xs font-bold text-on-primary-container">
                        {t("profile.verified")}
                      </span>
                    }
                  />
                </div>
              </article>

              <article className="panel flex flex-col bg-white p-5 shadow-[0_18px_55px_rgba(31,54,36,0.12)] xl:col-span-7">
                <div>
                  <h2 className="font-display text-2xl font-black text-on-surface">{t("profile.impactOverview")}</h2>
                </div>
                <div className="grid flex-1 auto-rows-fr gap-3 pt-5 md:grid-cols-2">
                  <ImpactMetric icon={Leaf} label={t("profile.totalWeight")} value={summary?.totalWeightKg ?? 0} unit="kg" />
                  <ImpactMetric icon={Award} label={t("profile.nftBadges")} value={summary?.nftCount ?? 0} unit="NFT" />
                  <ImpactMetric className="md:col-span-2" icon={Coins} label={t("profile.tokenEarned")} value={summary?.tokenBalance ?? 0} unit="PAW" />
                </div>
              </article>

              <article className="panel p-5 xl:col-span-12">
                <div className="mb-6 flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-black text-on-surface">{t("profile.recentBadges")}</h2>
                  <Link className="text-sm font-bold text-primary underline" to="/nfts">{t("common.viewGallery")}</Link>
                </div>
                {!accountSettings.showNftBadges ? (
                  <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
                    <ShieldCheck className="mx-auto text-primary" size={34} />
                    <p className="mt-3 font-bold text-on-surface">{t("profile.badgesHidden")}</p>
                    <p className="mt-1 text-sm text-on-surface-variant">{t("profile.badgesHiddenBody")}</p>
                  </div>
                ) : earnedNfts.length > 0 ? (
                    <div className="flex gap-3 overflow-x-auto pb-2">
                    {earnedNfts.map((nft) => (
                      <NftPreview
                        key={nft.id}
                        src={nft.imageGatewayUrl || nft.localPreviewUrl}
                        title={getBadgeTitle(t, nft.nftName, nft.nftName)}
                        status={nft.claimStatus}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-6 text-center">
                    <Award className="mx-auto text-primary" size={34} />
                    <p className="mt-3 font-bold text-on-surface">{t("profile.noBadges")}</p>
                    <p className="mt-1 text-sm text-on-surface-variant">{t("profile.noBadgesBody")}</p>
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
                  <h2 className="font-display text-2xl font-black text-on-surface">{t("profile.walletSettings")}</h2>
                </div>
                <span className="flex items-center gap-1 text-xs font-bold text-tertiary">
                  <span className="h-2 w-2 rounded-full bg-tertiary" />
                  {walletAddress ? t("profile.connected") : t("profile.notConnected")}
                </span>
              </div>

              <form className="grid gap-3" onSubmit={saveWallet}>
                <label className="grid gap-2 text-sm font-bold">
                  {t("profile.walletAddressXrpl")}
                  <input className="input font-mono" value={walletAddress} onChange={(event) => setWalletAddress(event.target.value)} placeholder="r..." />
                </label>
                <button className="btn-secondary w-fit" type="submit">{t("profile.saveWallet")}</button>
              </form>

              <div className="mt-5 rounded-xl bg-surface-container-low p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 font-black text-on-surface">
                      <ShieldCheck className="text-primary" size={18} />
                      PAWPAW TrustLine
                    </div>
                    <p className="mt-2 text-sm leading-6 text-on-surface-variant">{t("profile.trustlineHelp")}</p>
                  </div>
                  {trustLine?.exists ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-on-primary">
                      <CheckCircle2 size={14} />
                      {t("profile.created")}
                    </span>
                  ) : (
                    <span className="rounded-full bg-secondary-container px-3 py-1 text-xs font-bold text-on-secondary-container">{t("profile.notCreated")}</span>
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
                      <p className="font-black text-on-surface">{trustPayload.title ?? t("profile.scanXaman")}</p>
                      <p className="mt-1 break-all font-mono text-xs">Payload：{trustPayload.uuid}</p>
                      {trustPayload.amount ? <p className="mt-1 text-xs">Amount：{trustPayload.amount} PAWPAW</p> : null}
                      <button className="btn-primary mt-3" type="button" onClick={verifyTrustLine} disabled={trustLoading}>
                        {t("profile.verifySignature")}
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="btn-secondary" type="button" onClick={loadTrustLineStatus} disabled={trustLoading}>
                    <RefreshCw size={17} />
                    {t("common.refresh")}
                  </button>
                  {!trustLine?.exists ? (
                    <button className="btn-primary" type="button" onClick={createTrustLine} disabled={trustLoading || !walletAddress}>
                      <QrCode size={17} />
                      {t("profile.createTrustlineAction")}
                    </button>
                  ) : null}
                  {trustLine?.exists && hasPawpawBalance ? (
                    <button className="btn-secondary" type="button" onClick={createReturnTokenRequest} disabled={trustLoading || !walletAddress}>
                      <RefreshCw size={17} />
                      {t("profile.returnTokenAction")}
                    </button>
                  ) : null}
                  {trustLine?.exists && !hasPawpawBalance ? (
                    <button className="btn-secondary" type="button" onClick={createRemoveTrustLineRequest} disabled={trustLoading || !walletAddress}>
                      <QrCode size={17} />
                      {t("profile.removeTrustlineAction")}
                    </button>
                  ) : null}
                </div>
                {trustLine?.exists && hasPawpawBalance ? (
                  <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-xs font-bold text-on-surface-variant">
                    {t("profile.removeTrustlineHint")}
                  </p>
                ) : null}
              </div>
            </article>
          ) : null}

          {activeTab === "preferences" ? (
            <article className="panel p-5">
              <div className="mb-8 flex items-center gap-2 border-b border-outline-variant pb-4">
                <ShieldCheck className="text-primary" size={22} />
                <h2 className="font-display text-2xl font-black text-on-surface">{t("profile.preferencesTitle")}</h2>
              </div>
              <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
                <SettingsGroup title={t("profile.privacySettings")}>
                  <ToggleRow
                    title={t("profile.publicImpact")}
                    body={t("profile.publicImpactBody")}
                    checked={accountSettings.publicImpact}
                    onChange={(checked) => updateAccountSetting("publicImpact", checked)}
                  />
                  <ToggleRow
                    title={t("profile.showNftBadges")}
                    body={t("profile.showNftBadgesBody")}
                    checked={accountSettings.showNftBadges}
                    icon={Award}
                    onChange={(checked) => updateAccountSetting("showNftBadges", checked)}
                  />
                </SettingsGroup>
                <SettingsGroup title={t("profile.notificationPrefs")}>
                  <ToggleRow
                    title={t("profile.donationNotifications")}
                    body={t("profile.donationNotificationsBody")}
                    checked={accountSettings.donationProgressNotifications}
                    icon={Bell}
                    onChange={(checked) => updateAccountSetting("donationProgressNotifications", checked)}
                  />
                  <ToggleRow
                    title={t("profile.xamanReminders")}
                    body={t("profile.xamanRemindersBody")}
                    checked={accountSettings.xamanSignatureReminders}
                    icon={WalletCards}
                    onChange={(checked) => updateAccountSetting("xamanSignatureReminders", checked)}
                  />
                </SettingsGroup>
              </div>
              {settingsSavedAt ? (
                <p className="mt-6 rounded-xl bg-primary-container/40 px-4 py-3 text-sm font-bold text-primary">
                  {t("profile.settingsSaved", { time: settingsSavedAt })}
                </p>
              ) : null}
            </article>
          ) : null}

          {activeTab === "securityExport" ? (
            <div className="grid gap-4 xl:grid-cols-2">
              <article className="panel p-5">
                <div className="mb-6 flex items-center gap-2">
                  <LockKeyhole className="text-primary" size={22} />
                  <h2 className="font-display text-2xl font-black text-on-surface">{t("profile.securityTitle")}</h2>
                </div>
                <div className="grid gap-5">
                  <ToggleRow
                    title={t("profile.loginProtection")}
                    body={t("profile.loginProtectionBody")}
                    checked={accountSettings.loginProtectionAlerts}
                    icon={ShieldCheck}
                    onChange={(checked) => updateAccountSetting("loginProtectionAlerts", checked)}
                  />
                  <ToggleRow
                    title={t("profile.walletChange")}
                    body={t("profile.walletChangeBody")}
                    checked={accountSettings.walletChangeConfirmation}
                    icon={WalletCards}
                    onChange={(checked) => updateAccountSetting("walletChangeConfirmation", checked)}
                  />
                </div>
                {settingsSavedAt ? (
                  <p className="mt-6 rounded-xl bg-primary-container/40 px-4 py-3 text-sm font-bold text-primary">
                    {t("profile.securitySaved", { time: settingsSavedAt })}
                  </p>
                ) : null}
              </article>

              <article className="panel p-5">
                <div className="mb-6 flex items-center gap-2">
                  <Download className="text-primary" size={22} />
                  <h2 className="font-display text-2xl font-black text-on-surface">{t("profile.dataExport")}</h2>
                </div>
                <p className="text-sm leading-7 text-on-surface-variant">
                  {t("profile.exportBody")}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button className="btn-secondary" type="button" onClick={() => exportAccountData("profile")} disabled={Boolean(exporting)}>
                    <Database size={17} />
                    {exporting === "profile" ? t("profile.exporting") : t("profile.exportProfile")}
                  </button>
                  <button className="btn-secondary" type="button" onClick={() => exportAccountData("impact")} disabled={Boolean(exporting)}>
                    <Leaf size={17} />
                    {exporting === "impact" ? t("profile.exporting") : t("profile.exportImpact")}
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
  const { t } = useTranslation();

  return (
    <nav className={compact ? "grid gap-2 sm:grid-cols-2" : "grid gap-1"} aria-label={t("profile.sidebarTitle")}>
      {accountTabs.map((item) => (
        <AccountNavItem
          key={item.id}
          icon={item.icon}
          label={t(item.labelKey)}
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
  const { t } = useTranslation();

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
      {status ? <p className="mt-1 text-center text-[11px] font-bold text-on-surface-variant">{getStatusLabel(t, status, status)}</p> : null}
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

function roleLabel(t, role) {
  if (role === "ADMIN") return t("profile.roles.ADMIN");
  if (role === "SHELTER_ADMIN") return t("profile.roles.SHELTER_ADMIN");
  return t("profile.roles.USER");
}

function shortAddress(t, address) {
  if (!address) return t("profile.notConnected");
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
