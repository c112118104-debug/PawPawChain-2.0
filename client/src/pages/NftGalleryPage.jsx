import { useEffect, useMemo, useState } from "react";
import { Award, ExternalLink, HeartHandshake, Image, Sparkles } from "lucide-react";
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
    title: "補給英雄"
  },
  "PawPawChain 公益大使徽章": {
    accent: "from-[#ffe2d9] via-[#fff4d6] to-[#dff3e6]",
    ring: "border-coral",
    title: "公益大使"
  }
};

function DonationBadge({ nft }) {
  const style = badgeStyle[nft.nftName] ?? badgeStyle["初心愛心徽章"];
  const donation = nft.donation;
  const shortTxHash = nft.nftTxHash ? `${nft.nftTxHash.slice(0, 12)}...${nft.nftTxHash.slice(-8)}` : "-";
  const shortCid = nft.metadataCid ? `${nft.metadataCid.slice(0, 14)}...${nft.metadataCid.slice(-6)}` : "-";
  const imageUrl = nft.imageGatewayUrl || nft.localPreviewUrl;

  return (
    <article className="panel card-hover flex h-full min-h-[560px] flex-col overflow-hidden">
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
          <span className="rounded-md bg-mint px-2.5 py-1 text-xs font-black text-leaf">{nft.status}</span>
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
            <p className="font-bold text-[#637168]">NFT Tx</p>
            <p className="mt-1 font-mono text-ink">{shortTxHash}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-3 py-2">
            <p className="font-bold text-[#637168]">Metadata CID</p>
            <p className="mt-1 font-mono text-ink">{shortCid}</p>
          </div>
        </div>

        <div className="mt-auto pt-4">
          {nft.nftTxHash ? (
            <a className="btn-secondary w-full" href={`https://testnet.xrpl.org/transactions/${nft.nftTxHash}`} target="_blank" rel="noreferrer">
              <ExternalLink size={17} />
              查看 XRPL NFT 紀錄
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

  useEffect(() => {
    api.get("/rewards/me").then((response) => {
      setNfts(response.data.nfts);
      setTokens(response.data.tokens);
    });
  }, []);

  const tokenTotal = useMemo(() => tokens.reduce((sum, token) => sum + (token.amount ?? 0), 0), [tokens]);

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
            每次捐贈後獲得的感謝 NFT 會集中在這裡，作為你的公益參與證明，也能回查對應的捐贈內容與 XRPL 紀錄。
          </p>
        </div>
        <div className="grid min-w-72 gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">擁有 NFT</p>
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
            <DonationBadge key={nft.id} nft={nft} />
          ))}
        </div>
      ) : (
        <div className="panel mt-6 grid gap-5 p-8 text-center">
          <Image className="mx-auto text-coral" size={48} />
          <div>
            <h2 className="text-2xl font-black">尚未取得感謝 NFT</h2>
            <p className="mx-auto mt-2 max-w-xl leading-7 text-[#637168]">
              完成第一筆飼料捐贈後，系統會依累積重量發送感謝徽章，這裡就會出現你的 NFT 收藏。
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
