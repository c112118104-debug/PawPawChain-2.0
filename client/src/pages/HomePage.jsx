import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Blocks,
  CheckCircle2,
  DatabaseZap,
  HeartHandshake,
  PackageCheck,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Warehouse
} from "lucide-react";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";
import { shortText } from "../lib/labels";

const heroImage = "/images/dashboard_bg.png";

const web3Features = [
  {
    icon: DatabaseZap,
    title: "XRPL Testnet 透明帳本",
    body: "每筆捐贈產生可追蹤的交易雜湊，讓捐贈流程從付款到送達都有鏈上線索。"
  },
  {
    icon: Blocks,
    title: "Pinata / IPFS 憑證保存",
    body: "捐贈 metadata 與收容所回報被保存成不可任意竄改的公益憑證。"
  },
  {
    icon: Award,
    title: "PAWPAW Token 與 NFT 徽章",
    body: "完成捐贈後回饋 PAWPAW Token，重要里程碑會獲得可收藏的感謝 NFT。"
  }
];

export default function HomePage() {
  const [data, setData] = useState({ stats: {}, latestDonations: [] });
  const heroMediaRef = useRef(null);

  useEffect(() => {
    api.get("/public/stats").then((response) => setData(response.data));
  }, []);

  const moveHeroMedia = (event) => {
    if (
      !heroMediaRef.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(max-width: 767px)").matches
    ) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 18;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 14;
    heroMediaRef.current.style.setProperty("--hero-parallax-x", `${x}px`);
    heroMediaRef.current.style.setProperty("--hero-parallax-y", `${y}px`);
  };

  const resetHeroMedia = () => {
    if (!heroMediaRef.current) return;
    heroMediaRef.current.style.setProperty("--hero-parallax-x", "0px");
    heroMediaRef.current.style.setProperty("--hero-parallax-y", "0px");
  };

  return (
    <div>
      <section
        className="relative flex min-h-[86vh] items-center overflow-hidden pt-24"
        onPointerMove={moveHeroMedia}
        onPointerLeave={resetHeroMedia}
      >
        <div ref={heroMediaRef} className="absolute inset-0">
          <img src={heroImage} alt="溫暖的浪浪救援背景" className="home-hero-image h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/58 to-background/8" />
        </div>
        <div className="section-shell relative z-10 w-full py-16">
          <div className="max-w-2xl space-y-6">
            <p className="eyebrow hero-reveal" style={{ "--reveal-delay": "0.1s" }}>
              <ShieldCheck size={14} />
              XRPL Verified Impact
            </p>
            <h1 className="font-display text-5xl font-black leading-tight text-on-background md:text-7xl">
              <span className="hero-reveal block" style={{ "--reveal-delay": "0.28s" }}>
                每一份愛心
              </span>
              <span className="hero-reveal block text-primary" style={{ "--reveal-delay": "0.44s" }}>
                都有跡可循。
              </span>
            </h1>
            <p className="hero-reveal max-w-xl text-lg leading-8 text-on-surface-variant" style={{ "--reveal-delay": "0.62s" }}>
              PawPawChain 把浪浪飼料捐贈、收容所簽收、IPFS 憑證與 XRPL 鏈上紀錄整合在同一個流程，讓善意可驗證、可追蹤、可被看見。
            </p>
            <div className="hero-reveal flex flex-wrap gap-3" style={{ "--reveal-delay": "0.8s" }}>
              <Link className="btn-primary" to="/donate">
                <HeartHandshake size={18} />
                開始捐贈
                <ArrowRight size={17} />
              </Link>
              <Link className="btn-secondary" to="/transparency">
                <SearchCheck size={18} />
                查看透明帳本
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell relative z-20 -mt-12">
        <div className="panel grid overflow-hidden md:grid-cols-3 md:divide-x md:divide-outline-variant">
          <div className="p-8 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">累計捐贈</p>
            <p className="mt-2 font-display text-5xl font-black text-primary">
              <AnimatedNumber value={data.stats.totalWeightKg ?? 0} />
            </p>
            <p className="mt-1 text-sm text-on-surface-variant">kg 飼料</p>
          </div>
          <div className="p-8 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">愛心會員</p>
            <p className="mt-2 font-display text-5xl font-black text-primary">
              <AnimatedNumber value={data.stats.donorCount ?? 0} />
            </p>
            <p className="mt-1 text-sm text-on-surface-variant">位參與者</p>
          </div>
          <div className="p-8 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">合作收容所</p>
            <p className="mt-2 font-display text-5xl font-black text-primary">
              <AnimatedNumber value={data.stats.shelterCount ?? 0} />
            </p>
            <p className="mt-1 text-sm text-on-surface-variant">個站點</p>
          </div>
        </div>
      </section>

      <section className="section-shell py-16">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label="交易證明" value="XRPL Hash" hint="每筆公開捐贈都可以透過交易雜湊回查。" />
          <StatCard icon={DatabaseZap} label="憑證保存" value="IPFS CID" hint="metadata 與回報資訊以 IPFS 方式留存。" />
          <StatCard icon={Sparkles} label="公益獎勵" value="Token / NFT" hint="完成捐贈後回饋平台公益里程碑。" />
        </div>
      </section>

      <section className="soft-band border-y border-outline-variant/50">
        <div className="section-shell grid gap-5 py-16 lg:grid-cols-3">
          {web3Features.map((feature) => (
            <article key={feature.title} className="panel card-hover p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <feature.icon size={24} />
              </div>
              <h2 className="mt-5 font-display text-2xl font-black">{feature.title}</h2>
              <p className="mt-3 leading-7 text-on-surface-variant">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell py-16">
        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="eyebrow">
              <SearchCheck size={14} />
              Impact Ledger
            </p>
            <h2 className="mt-4 font-display text-4xl font-black">近期鏈上紀錄</h2>
            <p className="mt-4 leading-8 text-on-surface-variant">
              公開帳本保留捐贈摘要、XRPL Hash 與 IPFS metadata，方便捐贈者與收容所一起查核。
            </p>
            <Link className="btn-secondary mt-6" to="/transparency">
              前往透明帳本
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="table-shell">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>捐贈編號</th>
                  <th>物資</th>
                  <th>收容所</th>
                  <th>狀態</th>
                  <th>XRPL Hash</th>
                </tr>
              </thead>
              <tbody>
                {data.latestDonations.map((donation) => (
                  <tr key={donation.id}>
                    <td className="font-mono font-bold">{donation.donationNo}</td>
                    <td>{donation.feedItem?.name} / {donation.totalWeightKg} kg</td>
                    <td>{donation.shelter?.name ?? "自動分配"}</td>
                    <td><StatusBadge status={donation.status} label={donation.statusLabel} /></td>
                    <td className="font-mono text-primary">{shortText(donation.xrplHash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section-shell pb-16">
        <div className="panel warm-band grid gap-5 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-black text-primary">
              <CheckCircle2 size={17} />
              Demo Ready
            </div>
            <h2 className="mt-2 font-display text-2xl font-black text-on-surface">準備好體驗 Web3 公益捐贈了嗎？</h2>
            <p className="mt-2 text-on-surface-variant">使用 demo 帳號或 Xaman 流程登入，即可試走完整捐贈與憑證流程。</p>
          </div>
          <Link className="btn-primary" to="/auth">
            登入體驗
          </Link>
        </div>
      </section>
    </div>
  );
}

function AnimatedNumber({ value }) {
  const numberRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [displayValue, setDisplayValue] = useState(0);
  const targetValue = Number(value) || 0;

  useEffect(() => {
    const node = numberRef.current;
    if (!node) return undefined;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      setIsVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.45 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return undefined;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayValue(targetValue);
      return undefined;
    }

    let frameId = 0;
    const startedAt = performance.now();
    const duration = 1100;

    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(targetValue * easedProgress);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(targetValue);
      }
    };

    setDisplayValue(0);
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isVisible, targetValue]);

  const formatterOptions = Number.isInteger(targetValue)
    ? { maximumFractionDigits: 0 }
    : { minimumFractionDigits: 1, maximumFractionDigits: 1 };

  return (
    <span ref={numberRef}>
      {displayValue.toLocaleString("zh-TW", formatterOptions)}
    </span>
  );
}
