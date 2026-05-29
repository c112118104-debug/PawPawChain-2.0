import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Blocks,
  CheckCircle2,
  DatabaseZap,
  HeartHandshake,
  MapPin,
  PackageCheck,
  SearchCheck,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { getDonationChainProof } from "../lib/chainProof";
import { api } from "../lib/api";
import { getFeedItemName, getStatusLabel, shortText } from "../lib/labels";
import { useAuthStore } from "../store/authStore";

const heroImage = "/images/dashboard_bg.png";
const emptyHomeStats = {
  totalWeightKg: 0,
  donorCount: 0,
  memberCount: 0,
  shelterCount: 0
};
const heroParallaxMaxX = 8;
const heroParallaxMaxY = 6;

const web3Features = [
  { icon: DatabaseZap, titleKey: "home.features.ledgerTitle", bodyKey: "home.features.ledgerBody" },
  { icon: Blocks, titleKey: "home.features.ipfsTitle", bodyKey: "home.features.ipfsBody" },
  { icon: Award, titleKey: "home.features.rewardTitle", bodyKey: "home.features.rewardBody" }
];

export default function HomePage() {
  const { i18n, t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const [data, setData] = useState({ stats: {}, latestDonations: [] });
  const heroMediaRef = useRef(null);
  const stats = { ...emptyHomeStats, ...data.stats };

  useEffect(() => {
    api.get("/public/stats").then((response) => setData({
      stats: response.data.stats ?? {},
      latestDonations: response.data.latestDonations ?? []
    }));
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
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2 * heroParallaxMaxX;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2 * heroParallaxMaxY;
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
          <img src={heroImage} alt={t("home.heroAlt")} className="home-hero-image h-full w-full object-cover" width="1659" height="948" fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/58 to-background/8" />
        </div>
        <div className="section-shell relative z-10 w-full py-16">
          <div className="max-w-2xl space-y-6">
            <p className="eyebrow hero-reveal" style={{ "--reveal-delay": "0.1s" }}>
              <ShieldCheck size={14} aria-hidden="true" />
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
                <HeartHandshake size={18} aria-hidden="true" />
                {t("home.startDonate")}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="btn-secondary" to="/transparency">
                <SearchCheck size={18} aria-hidden="true" />
                {t("home.viewLedger")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-shell relative z-20 -mt-12">
        <div className="panel grid overflow-hidden md:grid-cols-3 md:divide-x md:divide-outline-variant">
          <HomeStat label={t("home.stats.totalDonation")} value={stats.totalWeightKg} unit={t("home.stats.feedKg")} locale={i18n.language} />
          <HomeStat label={t("home.stats.members")} value={stats.memberCount} unit={t("home.stats.participants")} locale={i18n.language} />
          <HomeStat label={t("home.stats.shelters")} value={stats.shelterCount} unit={t("home.stats.sites")} locale={i18n.language} />
        </div>
      </section>

      <FoodBowlParallaxSection locale={i18n.language} totalWeightKg={stats.totalWeightKg} />
      <ShelterMapParallaxSection locale={i18n.language} shelterCount={stats.shelterCount} />

      <section className="section-shell py-16">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label={t("home.cards.txProof")} value={t("home.cards.txProofValue")} hint={t("home.cards.txProofHint")} />
          <StatCard icon={DatabaseZap} label={t("home.cards.proofStorage")} value="IPFS CID" hint={t("home.cards.proofStorageHint")} />
          <StatCard icon={Sparkles} label={t("home.cards.impactReward")} value="Token / NFT" hint={t("home.cards.impactRewardHint")} />
        </div>
      </section>

      <section className="soft-band border-y border-outline-variant/50">
        <div className="section-shell grid gap-5 py-16 lg:grid-cols-3">
          {web3Features.map((feature) => (
            <article key={feature.titleKey} className="panel card-hover p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <feature.icon size={24} aria-hidden="true" />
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
              <SearchCheck size={14} aria-hidden="true" />
              {t("home.ledgerEyebrow")}
            </p>
            <h2 className="mt-4 font-display text-4xl font-black">{t("home.recentTitle")}</h2>
            <p className="mt-4 leading-8 text-on-surface-variant">{t("home.recentDescription")}</p>
            <Link className="btn-secondary mt-6" to="/transparency">
              {t("home.goLedger")}
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="table-shell overflow-x-hidden">
            <table className="ledger-table min-w-0 table-fixed text-xs lg:text-sm [&_td]:px-3 [&_td]:py-4 [&_th]:px-3">
              <thead>
                <tr>
                  <th className="w-[23%]">{t("home.table.donationNo")}</th>
                  <th className="w-[21%]">{t("home.table.goods")}</th>
                  <th className="w-[18%]">{t("home.table.shelter")}</th>
                  <th className="w-[14%]">{t("home.table.status")}</th>
                  <th>{t("home.table.onChainHash")}</th>
                </tr>
              </thead>
              <tbody>
                {data.latestDonations.map((donation) => {
                  const chainProof = getDonationChainProof(donation);
                  return (
                    <tr key={donation.id}>
                      <td className="break-all font-mono font-bold">{donation.donationNo}</td>
                      <td className="break-words">{getFeedItemName(t, donation.feedItem)} / {donation.totalWeightKg} kg</td>
                      <td className="break-words">{donation.shelter?.name ?? t("common.autoAssign")}</td>
                      <td><StatusBadge status={donation.status} label={getStatusLabel(t, donation.status, donation.statusLabel)} /></td>
                      <td className="break-all font-mono text-primary">
                        {chainProof.explorerUrl ? (
                          <a href={chainProof.explorerUrl} target="_blank" rel="noreferrer" className="hover:underline">
                            {shortText(chainProof.hash)}
                          </a>
                        ) : (
                          shortText(chainProof.hash)
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {!user ? (
        <section className="section-shell pb-16">
          <div className="panel warm-band grid gap-5 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-black text-primary">
                <CheckCircle2 size={17} aria-hidden="true" />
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
      ) : null}
    </div>
  );
}

function FoodBowlParallaxSection({ locale, totalWeightKg }) {
  const { t } = useTranslation();
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [displayWeight, setDisplayWeight] = useState(shouldReduceMotion ? totalWeightKg : 0);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"]
  });
  const fillProgress = useTransform(scrollYProgress, [0.12, 0.92], [0, 1]);
  const countProgress = useTransform(fillProgress, [0, 1], [0, totalWeightKg]);
  const textY = useSpring(useTransform(fillProgress, [0, 1], shouldReduceMotion ? [0, 0] : [28, -24]), { stiffness: 90, damping: 24 });

  useMotionValueEvent(countProgress, "change", (latestValue) => {
    if (shouldReduceMotion) {
      setDisplayWeight(totalWeightKg);
      return;
    }

    setDisplayWeight(Math.max(0, Math.min(totalWeightKg, latestValue)));
  });

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayWeight(totalWeightKg);
    }
  }, [shouldReduceMotion, totalWeightKg]);

  return (
    <section ref={sectionRef} className="relative min-h-[180vh] bg-[#f7efe3]">
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute left-[-10rem] top-24 h-96 w-96 rounded-full bg-[#d7b98f]/25 blur-3xl" />
        <div className="absolute bottom-32 right-[-8rem] h-[28rem] w-[28rem] rounded-full bg-primary-container/45 blur-3xl" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#9b7a4e]/20 to-transparent" />
      </div>

      <div className="section-shell sticky top-[4.5rem] z-10 flex h-[calc(100vh-4.5rem)] items-center py-8 sm:py-10 lg:py-14">
        <div className="grid w-full gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-14">
          <motion.div className="max-w-xl" style={{ y: textY }}>
            <p className="eyebrow bg-white/70 text-primary">
              <HeartHandshake size={14} aria-hidden="true" />
              {t("home.stats.totalDonation")}
            </p>
            <h2 className="mt-5 font-display text-4xl font-black leading-tight text-[#27482d] sm:text-5xl lg:text-6xl">
              {t("home.foodBowl.title")}
            </h2>
            <p className="mt-5 text-base leading-7 text-[#6d5a43] sm:text-lg sm:leading-8">
              {t("home.foodBowl.body")}
            </p>
            <div className="mt-8 inline-flex items-end gap-2 rounded-2xl bg-white/75 px-5 py-4 shadow-[0_18px_50px_rgba(64,80,48,0.13)] backdrop-blur-md">
              <span className="font-display text-6xl font-black leading-none text-primary tabular-nums sm:text-7xl">
                {displayWeight.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 1 })}
              </span>
              <span className="pb-2 text-sm font-black text-[#6d5a43] sm:text-base">{t("home.stats.feedKg")}</span>
            </div>
          </motion.div>

          <div
            className="relative mx-auto aspect-square w-full max-w-[34rem]"
            role="img"
            aria-label={t("home.foodBowl.ariaLabel")}
          >
            <div className="absolute inset-0 rounded-full bg-[#d7b98f]/20 blur-3xl" aria-hidden="true" />
            <div className="relative h-full w-full">
              {Array.from({ length: 6 }, (_, index) => (
                <BowlFillLayer key={`bowl-${index + 1}`} index={index} progress={fillProgress} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BowlFillLayer({ index, progress }) {
  const layerCount = 6;
  const center = index / (layerCount - 1);
  const holdRange = 0.09;
  const fadeRange = 0.2;
  const inputRange = [
    Math.max(0, center - fadeRange),
    Math.max(0, center - holdRange),
    Math.min(1, center + holdRange),
    Math.min(1, center + fadeRange)
  ];
  const outputRange = [0, 1, 1, 0];
  const opacity = useTransform(progress, inputRange, outputRange);

  return (
    <motion.img
      src={`/images/bowl${index + 1}.png`}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_30px_50px_rgba(83,62,38,0.22)]"
      width="3375"
      height="3375"
      loading="lazy"
      style={{ opacity }}
    />
  );
}

function ShelterMapParallaxSection({ locale, shelterCount }) {
  const { t } = useTranslation();
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"]
  });
  const mapProgress = useTransform(scrollYProgress, [0.08, 0.92], [0, 1]);
  const textY = useSpring(useTransform(mapProgress, [0, 1], shouldReduceMotion ? [0, 0] : [24, -20]), { stiffness: 90, damping: 24 });
  const mapY = useSpring(useTransform(mapProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-16, 24]), { stiffness: 80, damping: 24 });
  const mapScale = useTransform(mapProgress, [0, 1], shouldReduceMotion ? [1, 1] : [0.98, 1.02]);

  return (
    <section ref={sectionRef} className="relative min-h-[200vh] bg-[#f3eadb]">
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#f7efe3] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-gradient-to-r from-transparent via-[#436745]/20 to-transparent" />
        <div className="absolute inset-x-0 top-[63%] h-px bg-gradient-to-r from-transparent via-[#9b7a4e]/16 to-transparent" />
      </div>

      <div className="section-shell sticky top-[4.5rem] z-10 flex h-[calc(100svh-4.5rem)] items-center py-6 sm:py-10 lg:h-[calc(100vh-4.5rem)] lg:py-14">
        <div className="grid w-full gap-5 sm:gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-14">
          <motion.div className="max-w-xl" style={{ y: textY }}>
            <p className="eyebrow bg-white/70 text-primary">
              <MapPin size={14} aria-hidden="true" />
              {t("home.stats.shelters")}
            </p>
            <h2 className="mt-4 font-display text-3xl font-black leading-tight text-[#27482d] sm:mt-5 sm:text-5xl lg:text-6xl">
              {t("home.shelterMap.title", { count: shelterCount })}
            </h2>
            <p className="mt-4 text-sm leading-6 text-[#6d5a43] sm:mt-5 sm:text-lg sm:leading-8">
              {t("home.shelterMap.body")}
            </p>
            <div className="mt-5 inline-flex items-end gap-2 rounded-xl bg-white/75 px-4 py-3 shadow-[0_18px_50px_rgba(64,80,48,0.13)] backdrop-blur-md sm:mt-8 sm:px-5 sm:py-4">
              <span className="font-display text-4xl font-black leading-none text-primary tabular-nums sm:text-7xl">
                {shelterCount.toLocaleString(locale)}
              </span>
              <span className="pb-2 text-sm font-black text-[#6d5a43] sm:text-base">{t("home.stats.sites")}</span>
            </div>
          </motion.div>

          <motion.div
            className="relative mx-auto aspect-square w-full max-w-[13.5rem] sm:max-w-[30rem] lg:max-w-[34rem]"
            role="img"
            aria-label={t("home.shelterMap.ariaLabel")}
            style={{ y: mapY, scale: mapScale }}
          >
            <div className="relative h-full w-full">
              {Array.from({ length: 15 }, (_, index) => (
                <ShelterMapLayer key={`shelter-${index + 1}`} index={index} progress={mapProgress} shouldReduceMotion={shouldReduceMotion} />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function ShelterMapLayer({ index, progress, shouldReduceMotion }) {
  const layerCount = 15;
  const center = index / (layerCount - 1);
  const holdRange = 0.035;
  const fadeRange = 0.09;
  const inputRange = index === 0
    ? [0, holdRange, fadeRange]
    : index === layerCount - 1
      ? [1 - fadeRange, 1 - holdRange, 1]
      : [
          center - fadeRange,
          center - holdRange,
          center + holdRange,
          center + fadeRange
        ];
  const outputRange = index === 0
    ? [1, 1, 0]
    : index === layerCount - 1
      ? [0, 1, 1]
      : [0, 1, 1, 0];
  const scaleRange = shouldReduceMotion
    ? outputRange.map(() => 1)
    : index === 0
      ? [1, 1.012, 1.025]
      : index === layerCount - 1
        ? [0.985, 1, 1.018]
        : [0.985, 1, 1.012, 1.025];
  const opacity = useTransform(progress, inputRange, outputRange);
  const scale = useTransform(progress, inputRange, scaleRange);

  return (
    <motion.img
      src={`/images/shelter_${index + 1}.png`}
      alt=""
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_28px_55px_rgba(61,77,43,0.2)]"
      width="3375"
      height="3375"
      loading="lazy"
      style={{ opacity, scale }}
    />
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
