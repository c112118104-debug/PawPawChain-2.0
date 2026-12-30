import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Award, CheckCircle2, ExternalLink, HeartHandshake, Image, QrCode, Sparkles, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";
import { getBadgeTitle, getFeedItemName, getStatusLabel, shortText } from "../lib/labels";

function DonationBadge({ nft, claimState, onRequestClaim, onVerifyClaim }) {
  const { t } = useTranslation();
  const donation = nft.donation;
  const imageUrl = nft.imageGatewayUrl || nft.localPreviewUrl;
  const isClaimed = nft.claimStatus === "CLAIMED";
  const canRequestClaim = nft.status === "SENT" && !isClaimed;
  const payload = claimState?.payload;
  const busy = claimState?.loading;

  return (
    <article className="panel card-hover flex h-full min-h-[620px] flex-col overflow-hidden">
      <div className="relative bg-gradient-to-br from-primary-container/45 via-surface-container-low to-secondary-container/50 p-5">
        <div className="absolute right-4 top-4 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-primary shadow-sm backdrop-blur">NFT</div>
        <div className="mx-auto aspect-square max-w-72 overflow-hidden rounded-2xl border border-outline-variant bg-white/80 shadow-soft backdrop-blur">
          {imageUrl ? (
            <img src={imageUrl} alt={nft.nftName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-fixed text-primary shadow-sm">
                <Award size={38} />
              </div>
              <p className="mt-4 text-xs font-black uppercase text-on-surface-variant">PawPawChain</p>
              <h2 className="mt-1 font-display text-3xl font-black leading-tight text-on-surface">{getBadgeTitle(t, nft.nftName, t("nft.defaultBadge"))}</h2>
              <p className="mt-3 rounded-full bg-white px-3 py-1 text-xs font-bold text-primary">{t("nft.donationBadge")}</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-black">{getBadgeTitle(t, nft.nftName, nft.nftName)}</h3>
            <p className="mt-1 text-sm text-on-surface-variant">{donation?.donationNo ?? t("nft.certificate")}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${isClaimed ? "bg-primary text-on-primary" : "bg-secondary-container text-on-secondary-container"}`}>
            {getStatusLabel(t, nft.claimStatus, t("nft.unclaimed"))}
          </span>
        </div>

        <dl className="mt-4 grid gap-2 rounded-xl border border-outline-variant bg-surface-container-low p-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">{t("nft.donationItem")}</dt>
            <dd className="text-right font-bold">{donation?.feedItem ? getFeedItemName(t, donation.feedItem) : "-"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">{t("nft.donationWeight")}</dt>
            <dd className="font-bold">{donation?.totalWeightKg ?? 0} kg</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">{t("nft.shelter")}</dt>
            <dd className="text-right font-bold">{donation?.shelter?.name ?? t("common.autoAssign")}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-on-surface-variant">{t("nft.createdAt")}</dt>
            <dd className="font-bold">{nft.createdAt.slice(0, 10)}</dd>
          </div>
        </dl>

        <div className="mt-4 grid gap-2 text-xs">
          <HashBox label="NFT Mint Tx" value={shortText(nft.nftTxHash)} />
          <HashBox label="NFT Token ID" value={shortText(nft.nftTokenId ?? nft.tokenId, 16, 10)} />
          {nft.nftAcceptTxHash ? <HashBox label="Xaman Claim Tx" value={shortText(nft.nftAcceptTxHash)} /> : null}
        </div>

        {payload ? (
          <div className="mt-4 grid gap-4 rounded-xl border border-outline-variant bg-white/75 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <img src={payload.qrPng} alt="Xaman NFT Claim QR Code" className="h-32 w-32 rounded-xl border border-outline-variant bg-white object-cover" />
            <div className="text-sm text-on-surface-variant">
              <p className="font-black text-on-surface">{t("nft.scanXaman")}</p>
              <p className="mt-1 break-all font-mono text-xs">Payload：{payload.uuid}</p>
              <button className="btn-primary mt-3" type="button" onClick={() => onVerifyClaim(nft.id, payload.uuid)} disabled={busy}>
                <CheckCircle2 size={17} />
                {t("auth.verifySignature")}
              </button>
            </div>
          </div>
        ) : null}

        {claimState?.message ? (
          <p className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${claimState.error ? "bg-error-container text-error" : "bg-primary-container/35 text-primary"}`}>
            {claimState.message}
          </p>
        ) : null}

        <div className="mt-auto grid gap-2 pt-4">
          {canRequestClaim ? (
            <button className="btn-primary w-full" type="button" onClick={() => onRequestClaim(nft.id)} disabled={busy}>
              <QrCode size={17} />
              {busy ? t("nft.claiming") : t("nft.claimWithXaman")}
            </button>
          ) : null}
          {isClaimed ? (
            <div className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-on-primary">
              <WalletCards size={17} />
              {t("nft.inWallet")}
            </div>
          ) : null}
          {nft.nftTxHash ? (
            <a className="btn-secondary w-full" href={`https://testnet.xrpl.org/transactions/${nft.nftTxHash}`} target="_blank" rel="noreferrer">
              <ExternalLink size={17} />
              {t("nft.viewMintTx")}
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function HashBox({ label, value }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-white/80 px-3 py-2">
      <p className="font-bold text-on-surface-variant">{label}</p>
      <p className="mt-1 break-all font-mono text-on-surface">{value}</p>
    </div>
  );
}

export default function NftGalleryPage() {
  const { t } = useTranslation();
  const [nfts, setNfts] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [claimStates, setClaimStates] = useState({});

  const loadRewards = async () => {
    const response = await api.get("/rewards/me");
    setNfts(response.data.nfts);
    setTokens(response.data.tokens);
  };

  useEffect(() => {
    loadRewards();
  }, []);

  const tokenTotal = useMemo(() => tokens.reduce((sum, token) => sum + (token.amount ?? 0), 0), [tokens]);

  const updateClaimState = (id, patch) => {
    setClaimStates((current) => ({
      ...current,
      [id]: {
        ...(current[id] ?? {}),
        ...patch
      }
    }));
  };

  const requestClaim = async (id) => {
    updateClaimState(id, { loading: true, error: false, message: "" });
    try {
      const response = await api.post(`/rewards/${id}/nft-claim/request`);
      if (response.data.alreadyClaimed) {
        updateClaimState(id, { loading: false, error: false, message: t("nft.alreadyClaimed") });
        await loadRewards();
        return;
      }
      updateClaimState(id, {
        loading: false,
        error: false,
        payload: response.data.payload,
        message: t("nft.scanAndSign")
      });
      await loadRewards();
    } catch (error) {
      updateClaimState(id, {
        loading: false,
        error: true,
        message: error.response?.data?.message ?? t("nft.requestFailed")
      });
    }
  };

  const verifyClaim = async (id, uuid) => {
    updateClaimState(id, { loading: true, error: false, message: "" });
    try {
      const response = await api.post(`/rewards/${id}/nft-claim/verify`, { uuid });
      updateClaimState(id, {
        loading: false,
        error: response.status === 202,
        payload: response.status === 202 ? claimStates[id]?.payload : null,
        message: response.data.message ?? t("nft.claimedToWallet")
      });
      await loadRewards();
    } catch (error) {
      updateClaimState(id, {
        loading: false,
        error: true,
        message: error.response?.data?.message ?? t("nft.verifyFailed")
      });
    }
  };

  return (
    <>
      <PageHero
        eyebrow={t("nft.eyebrow")}
        icon={Sparkles}
        title={t("nft.heroTitle")}
        description={t("nft.heroDescription")}
      >
        <div className="grid min-w-72 gap-3 sm:grid-cols-2">
          <MiniStat label={t("nft.statBadges")} value={nfts.length} />
          <MiniStat label="PAWPAW Token" value={tokenTotal} />
        </div>
      </PageHero>

      <section className="section-shell py-12">
        {nfts.length > 0 ? (
          <div className="grid auto-rows-fr gap-5 md:grid-cols-2 xl:grid-cols-3">
            {nfts.map((nft) => (
              <DonationBadge key={nft.id} nft={nft} claimState={claimStates[nft.id]} onRequestClaim={requestClaim} onVerifyClaim={verifyClaim} />
            ))}
          </div>
        ) : (
          <div className="panel grid gap-5 p-8 text-center">
            <Image className="mx-auto text-primary" size={48} />
            <div>
              <h2 className="font-display text-2xl font-black">{t("nft.emptyTitle")}</h2>
              <p className="mx-auto mt-2 max-w-xl leading-7 text-on-surface-variant">{t("nft.emptyBody")}</p>
            </div>
            <Link className="btn-primary mx-auto" to="/donate">
              <HeartHandshake size={18} />
              {t("common.goDonate")}
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-white/80 px-4 py-3 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.08em] text-on-surface-variant">{label}</p>
      <p className="mt-1 font-display text-3xl font-black text-primary">{value}</p>
    </div>
  );
}
