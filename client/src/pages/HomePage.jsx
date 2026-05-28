import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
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
  Sparkles
} from "lucide-react";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";
import { getFeedItemName, getStatusLabel, shortText } from "../lib/labels";

const heroImage = "/images/dashboard_bg.png";

const web3Features = [
  { icon: DatabaseZap, titleKey: "home.features.ledgerTitle", bodyKey: "home.features.ledgerBody" },
  { icon: Blocks, titleKey: "home.features.ipfsTitle", bodyKey: "home.features.ipfsBody" },
  { icon: Award, titleKey: "home.features.rewardTitle", bodyKey: "home.features.rewardBody" }
];

export default function HomePage() {
  const { i18n, t } = useTranslation();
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
      <section className="relative flex min-h-[86vh] items-center overflow-hidden pt-24" onPointerMove={moveHeroMedia} onPointerLeave={resetHeroMedia}>
        <div ref={heroMediaRef} className="absolute inset-0">
          <img src={heroImage} alt={t("home.heroAlt")} className="home-hero-image h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/58 to-background/8" />
        </div>
        <div className="section-shell relative z-10 w-full py-16">
          <div className="max-w-2xl space-y-6">
            <p className="eyebrow hero-reveal" style={{ "--reveal-delay": "0.1s" }}>
              <ShieldCheck size={14} />
              {t("home.eyebrow")}
            </p>
            <h1 className="font-display text-5xl font-black leading-tight text-on-background md:text-7xl">
              <span className="hero-reveal block" style={{ "--reveal-delay": "0.28s" }}>
                {t("home.headline1")}
              </span>
              <span className="hero-reveal block text-primary" style={{ "--reveal-delay": "0.44s" }}>
                {t("home.headline2")}
              </span>
            </h1>
            <p className="hero-reveal max-w-xl text-lg leading-8 text-on-surface-variant" style={{ "--reveal-delay": "0.62s" }}>
              {t("home.description")}
            </p>
            <div className="hero-reveal flex flex-wrap gap-3" style={{ "--reveal-delay": "0.8s" }}>
              <Link className="btn-primary" to="/donate">
                <HeartHandshake size={18} />
                {t("home.startDonate")}
                <ArrowRight size={17} />
              </Link>
              <Link className="btn-secondary" to="/transparency">
                <SearchCheck size={18} />
                {t("home.viewLedger")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell relative z-20 -mt-12">
        <div className="panel grid overflow-hidden md:grid-cols-3 md:divide-x md:divide-outline-variant">
          <HomeStat label={t("home.stats.totalDonation")} value={data.stats.totalWeightKg ?? 0} unit={t("home.stats.feedKg")} locale={i18n.language} />
          <HomeStat label={t("home.stats.members")} value={data.stats.donorCount ?? 0} unit={t("home.stats.participants")} locale={i18n.language} />
          <HomeStat label={t("home.stats.shelters")} value={data.stats.shelterCount ?? 0} unit={t("home.stats.sites")} locale={i18n.language} />
        </div>
      </section>

      <section className="section-shell py-16">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label={t("home.cards.txProof")} value="XRPL Hash" hint={t("home.cards.txProofHint")} />
          <StatCard icon={DatabaseZap} label={t("home.cards.proofStorage")} value="IPFS CID" hint={t("home.cards.proofStorageHint")} />
          <StatCard icon={Sparkles} label={t("home.cards.impactReward")} value="Token / NFT" hint={t("home.cards.impactRewardHint")} />
        </div>
      </section>

      <section className="soft-band border-y border-outline-variant/50">
        <div className="section-shell grid gap-5 py-16 lg:grid-cols-3">
          {web3Features.map((feature) => (
            <article key={feature.titleKey} className="panel card-hover p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <feature.icon size={24} />
              </div>
              <h2 className="mt-5 font-display text-2xl font-black">{t(feature.titleKey)}</h2>
              <p className="mt-3 leading-7 text-on-surface-variant">{t(feature.bodyKey)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section-shell py-16">
        <div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
          <div>
            <p className="eyebrow">
              <SearchCheck size={14} />
              {t("home.ledgerEyebrow")}
            </p>
            <h2 className="mt-4 font-display text-4xl font-black">{t("home.recentTitle")}</h2>
            <p className="mt-4 leading-8 text-on-surface-variant">{t("home.recentDescription")}</p>
            <Link className="btn-secondary mt-6" to="/transparency">
              {t("home.goLedger")}
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="table-shell">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>{t("home.table.donationNo")}</th>
                  <th>{t("home.table.goods")}</th>
                  <th>{t("home.table.shelter")}</th>
                  <th>{t("home.table.status")}</th>
                  <th>XRPL Hash</th>
                </tr>
              </thead>
              <tbody>
                {data.latestDonations.map((donation) => (
                  <tr key={donation.id}>
                    <td className="font-mono font-bold">{donation.donationNo}</td>
                    <td>{getFeedItemName(t, donation.feedItem)} / {donation.totalWeightKg} kg</td>
                    <td>{donation.shelter?.name ?? t("common.autoAssign")}</td>
                    <td><StatusBadge status={donation.status} label={getStatusLabel(t, donation.status, donation.statusLabel)} /></td>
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
              {t("home.readyKicker")}
            </div>
            <h2 className="mt-2 font-display text-2xl font-black text-on-surface">{t("home.readyTitle")}</h2>
            <p className="mt-2 text-on-surface-variant">{t("home.readyBody")}</p>
          </div>
          <Link className="btn-primary" to="/auth">
            {t("home.loginDemo")}
          </Link>
        </div>
      </section>
    </div>
  );
}

function HomeStat({ label, value, unit, locale }) {
  return (
    <div className="p-8 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">{label}</p>
      <p className="mt-2 font-display text-5xl font-black text-primary">
        <AnimatedNumber value={value} locale={locale} />
      </p>
      <p className="mt-1 text-sm text-on-surface-variant">{unit}</p>
    </div>
  );
}

function AnimatedNumber({ value, locale }) {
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
      {displayValue.toLocaleString(locale, formatterOptions)}
    </span>
  );
}
