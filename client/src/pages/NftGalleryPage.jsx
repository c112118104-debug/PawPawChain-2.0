import { useEffect, useMemo, useState } from "react";
import { Award, CheckCircle2, ExternalLink, HeartHandshake, Image, QrCode, Sparkles, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

const badgeStyle = {
  "初心愛心徽章": {
    accent: "from-[#fff4d6] via-[#ffe2d9] to-[#dff3e6]",
    ring: "border-[#f4bd4a]",
    title: "初心愛心"
  },
  "浪浪守護者徽章": {
    accent: "from-[#dff3e6] via-[#fff8eb] to-[#d8ebf6]",
    ring: "border-leaf",
    title: "浪浪守護者"
  },
  "飼料補給英雄徽章": {
    accent: "from-[#d8ebf6] via-[#fff4d6] to-[#ffe2d9]",
    ring: "border-[#3152a0]",
    title: "飼料補給英雄"
  },
  "PawPawChain 公益大使徽章": {
    accent: "from-[#ffe2d9] via-[#fff4d6] to-[#dff3e6]",
    ring: "border-coral",
    title: "公益大使"
  }
};

function shortText(value, head = 12, tail = 8) {
  if (!value) return "-";
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

function claimLabel(status) {
  if (status === "CLAIMED") return "已轉入 Xaman";
  if (status === "WAITING_SIGNATURE") return "等待 Xaman 簽名";
  if (status === "EXPIRED") return "簽名已過期";
  if (status === "CANCELLED") return "已取消領取";
  if (status === "PENDING") return "等待 NFT 鑄造";
  return "可領取";
}

function DonationBadge({ nft, claimState, onRequestClaim, onVerifyClaim }) {
  const style = badgeStyle[nft.nftName] ?? badgeStyle["初心愛心徽章"];
  const donation = nft.donation;
  const imageUrl = nft.imageGatewayUrl || nft.localPreviewUrl;
  const isClaimed = nft.claimStatus === "CLAIMED";
  const canRequestClaim = nft.status === "SENT" && !isClaimed;
  const payload = claimState?.payload;
  const busy = claimState?.loading;

  return (
    <article className="panel card-hover flex h-full min-h-[650px] flex-col overflow-hidden">
      <div className={`relative bg-gradient-to-br ${style.accent} p-4`}>
        <div className="absolute right-4 top-4 rounded-md bg-white/65 px-2.5 py-1 text-xs font-black text-leaf shadow-sm backdrop-blur">
          NFT
        </div>
        <div className={`mx-auto aspect-square max-w-72 overflow-hidden rounded-md border-2 ${style.ring} bg-white/72 shadow-soft backdrop-blur`}>
          {imageUrl ? (
            <img src={imageUrl} alt={nft.nftName} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-5 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#fff8eb] text-leaf shadow-sm">
                <Award size={38} />
              </div>
              <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-[#6c5c48]">PawPawChain</p>
              <h2 className="mt-1 text-3xl font-black leading-tight text-ink">{style.title}</h2>
              <p className="mt-3 rounded-md bg-white px-3 py-1 text-xs font-bold text-coral">Donation Badge</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-black">{nft.nftName}</h3>
            <p className="mt-1 text-sm text-[#637168]">{donation?.donationNo ?? "Donation Certificate"}</p>
          </div>
          <span className={`rounded-md px-2.5 py-1 text-xs font-black ${isClaimed ? "bg-mint text-leaf" : "bg-[#fff4d6] text-[#8a5a00]"}`}>
            {claimLabel(nft.claimStatus)}
          </span>
        </div>

        <dl className="mt-4 grid gap-2 rounded-md border border-[#eadfce] bg-[#fffaf0] p-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[#637168]">捐贈品項</dt>
            <dd className="text-right font-bold">{donation?.feedItem?.name ?? "-"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#637168]">捐贈重量</dt>
            <dd className="font-bold">{donation?.totalWeightKg ?? 0} kg</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#637168]">接收單位</dt>
            <dd className="text-right font-bold">{donation?.shelter?.name ?? "平台分配"}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#637168]">取得日期</dt>
            <dd className="font-bold">{nft.createdAt.slice(0, 10)}</dd>
          </div>
        </dl>

        <div className="mt-4 grid gap-2 text-xs">
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-3 py-2">
            <p className="font-bold text-[#637168]">NFT Mint Tx</p>
            <p className="mt-1 font-mono text-ink">{shortText(nft.nftTxHash)}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-3 py-2">
            <p className="font-bold text-[#637168]">NFT Token ID</p>
            <p className="mt-1 break-all font-mono text-ink">{shortText(nft.nftTokenId ?? nft.tokenId, 16, 10)}</p>
          </div>
          {nft.nftAcceptTxHash ? (
            <div className="rounded-md border border-[#eadfce] bg-white/80 px-3 py-2">
              <p className="font-bold text-[#637168]">Xaman Claim Tx</p>
              <p className="mt-1 font-mono text-ink">{shortText(nft.nftAcceptTxHash)}</p>
            </div>
          ) : null}
        </div>

        {payload ? (
          <div className="mt-4 grid gap-4 rounded-md border border-[#eadfce] bg-white/75 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <img src={payload.qrPng} alt="Xaman NFT Claim QR Code" className="h-32 w-32 rounded-md border border-[#eadfce] bg-white object-cover" />
            <div className="text-sm text-[#6c5c48]">
              <p className="font-black text-ink">請使用 Xaman App 掃描</p>
              <p className="mt-1 break-all text-xs">Payload：{payload.uuid}</p>
              <button className="btn-primary mt-3" type="button" onClick={() => onVerifyClaim(nft.id, payload.uuid)} disabled={busy}>
                <CheckCircle2 size={17} />
                我已完成簽名
              </button>
            </div>
          </div>
        ) : null}

        {claimState?.message ? (
          <p className={`mt-3 rounded-md px-3 py-2 text-sm font-semibold ${claimState.error ? "bg-[#ffe2d9] text-coral" : "bg-mint text-leaf"}`}>
            {claimState.message}
          </p>
        ) : null}

        <div className="mt-auto grid gap-2 pt-4">
          {canRequestClaim ? (
            <button className="btn-primary w-full" type="button" onClick={() => onRequestClaim(nft.id)} disabled={busy}>
              <QrCode size={17} />
              {busy ? "建立領取請求中..." : "領取到 Xaman 錢包"}
            </button>
          ) : null}
          {isClaimed ? (
            <div className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-mint px-4 py-2 text-sm font-black text-leaf">
              <WalletCards size={17} />
              已完成錢包領取
            </div>
          ) : null}
          {nft.nftTxHash ? (
            <a className="btn-secondary w-full" href={`https://testnet.xrpl.org/transactions/${nft.nftTxHash}`} target="_blank" rel="noreferrer">
              <ExternalLink size={17} />
              查看 Mint 交易
            </a>
          ) : null}
          {nft.nftAcceptTxHash ? (
            <a className="btn-secondary w-full" href={`https://testnet.xrpl.org/transactions/${nft.nftAcceptTxHash}`} target="_blank" rel="noreferrer">
              <ExternalLink size={17} />
              查看領取交易
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function NftGalleryPage() {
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
        updateClaimState(id, { loading: false, error: false, message: "這張 NFT 已經領取完成。" });
        await loadRewards();
        return;
      }
      updateClaimState(id, {
        loading: false,
        error: false,
        payload: response.data.payload,
        message: "請使用 Xaman App 掃描 QR Code 並確認領取。"
      });
      await loadRewards();
    } catch (error) {
      updateClaimState(id, {
        loading: false,
        error: true,
        message: error.response?.data?.message ?? "建立 NFT 領取請求失敗"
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
        message: response.data.message ?? "NFT 已轉入 Xaman 錢包"
      });
      await loadRewards();
    } catch (error) {
      updateClaimState(id, {
        loading: false,
        error: true,
        message: error.response?.data?.message ?? "驗證 NFT 領取狀態失敗"
      });
    }
  };

  return (
    <section className="section-shell py-10">
      <div className="panel warm-band grid gap-5 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="eyebrow w-fit">
            <Sparkles size={14} />
            Donation Badge Gallery
          </p>
          <h1 className="mt-4 text-3xl font-black">我的感謝 NFT</h1>
          <p className="mt-2 max-w-2xl leading-7 text-[#6c5c48]">
            這裡顯示平台已為你鑄造的感謝 NFT。若想在 Xaman 錢包中看到 NFT，請按下「領取到 Xaman 錢包」並完成簽名。
          </p>
        </div>
        <div className="grid min-w-72 gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">感謝 NFT</p>
            <p className="mt-1 text-3xl font-black text-ink">{nfts.length}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">PAWPAW Token</p>
            <p className="mt-1 text-3xl font-black text-leaf">{tokenTotal}</p>
          </div>
        </div>
      </div>

      {nfts.length > 0 ? (
        <div className="mt-6 grid auto-rows-fr gap-5 md:grid-cols-2 xl:grid-cols-3">
          {nfts.map((nft) => (
            <DonationBadge
              key={nft.id}
              nft={nft}
              claimState={claimStates[nft.id]}
              onRequestClaim={requestClaim}
              onVerifyClaim={verifyClaim}
            />
          ))}
        </div>
      ) : (
        <div className="panel mt-6 grid gap-5 p-8 text-center">
          <Image className="mx-auto text-coral" size={48} />
          <div>
            <h2 className="text-2xl font-black">尚未取得感謝 NFT</h2>
            <p className="mx-auto mt-2 max-w-xl leading-7 text-[#637168]">
              完成第一筆捐贈後，平台會依照捐贈累積重量建立感謝 NFT，這裡會顯示你的公益徽章。
            </p>
          </div>
          <Link className="btn-primary mx-auto" to="/donate">
            <HeartHandshake size={18} />
            前往捐贈
          </Link>
        </div>
      )}
    </section>
  );
}
