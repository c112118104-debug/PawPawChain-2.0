import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Link } from "react-router-dom";
import { useConnect } from "wagmi";
import {
  ArrowRight,
  Award,
  Blocks,
  CheckCircle2,
  DatabaseZap,
  ExternalLink,
  HeartHandshake,
  MapPin,
  PackageCheck,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import StatCard from "../components/StatCard";
import { ETHERSCAN_BASE_URL } from "../constants/pawpaw";
import { useWalletAuth } from "../hooks/useWalletAuth";
import { supabase } from "../lib/supabase";

const heroImage = "/images/dashboard_bg.png";
const heroParallaxMaxX = 8;
const heroParallaxMaxY = 6;

// 飼料換算基準：0.001 Sepolia ETH = 1 kg 飼料
const ETH_TO_FEED_KG = 1000;

const DEFAULT_ANIMALS = [
  {
    id: "animal-1",
    name: "動物 1（小橘貓專戶）",
    wallet_address: "0xFeac2c0B00Ac1E94cBc34987DC1C174699A6d04F",
    location: "專屬醫療與罐頭照護基金",
  },
  {
    id: "animal-2",
    name: "動物 2（小白狗專戶）",
    wallet_address: "0xa879a84A5D28369Cf264Bfbf9244e2FF66715b8c",
    location: "專屬醫療與飼料照護基金",
  },
];

const STATUS_STYLE_MAP = {
  Locked: {
    label: "託管中",
    className: "bg-amber-100 text-amber-800 border border-amber-200",
  },
  ProofSubmitted: {
    label: "待核驗",
    className: "bg-sky-100 text-sky-800 border border-sky-200",
  },
  Released: {
    label: "已撥款",
    className: "bg-emerald-100 text-emerald-800 border border-emerald-200",
  },
  Refunded: {
    label: "已退款",
    className: "bg-rose-100 text-rose-800 border border-rose-200",
  },
};

const web3Features = [
  {
    icon: DatabaseZap,
    title: "Sepolia 智能合約託管",
    body: "每筆捐款鎖定於去中心化託管合約，未完成簽收與管理員核驗前資金不會撥出，所有金流皆可於 Etherscan 公開查核。",
  },
  {
    icon: Blocks,
    title: "Pinata / IPFS 動態 NFT",
    body: "捐款當下即鑄造 ERC-721 憑證，待動物專戶上傳實體簽收照至 IPFS 後自動更新圖面，留下不可竄改的公益證明。",
  },
  {
    icon: Award,
    title: "公益 CRM 與 PAW 積分",
    body: "每筆捐助自動累積 PAW 積分並同步至公益 CRM，整合收容所核驗撥款（98% 專戶 / 2% 維運）與異常全額退款機制。",
  },
];

function shortenHex(value, head = 6, tail = 4) {
  if (!value) return "—";
  if (value.length <= head + tail + 3) return value;
  return `${value.slice(0, head)}...${value.slice(-tail)}`;
}

function formatFeedKg(eth) {
  const kg = Number(eth || 0) * ETH_TO_FEED_KG;
  if (!Number.isFinite(kg) || kg <= 0) return "0";
  return Number(kg.toFixed(2)).toLocaleString("zh-TW", {
    maximumFractionDigits: 2,
  });
}

export default function HomePage() {
  const { isConnected } = useWalletAuth();
  const { connect, connectors, isPending } = useConnect();

  const [stats, setStats] = useState({
    totalEth: 0,
    donorCount: 0,
    animalCount: DEFAULT_ANIMALS.length,
  });
  const [animals, setAnimals] = useState(DEFAULT_ANIMALS);
  const [animalTotals, setAnimalTotals] = useState({});
  const [latestDonations, setLatestDonations] = useState([]);
  const heroMediaRef = useRef(null);

  useEffect(() => {
    let active = true;

    const loadHomeData = async () => {
      try {
        const [donationsRes, donorsRes, sheltersRes] = await Promise.all([
          supabase
            .from("donations")
            .select(
              "id, onchain_donation_id, donor_wallet, shelter_wallet, amount_eth, status, tx_hash, created_at"
            )
            .order("created_at", { ascending: false }),
          supabase.from("donors").select("wallet_address", { count: "exact", head: true }),
          supabase.from("shelters").select("*").order("created_at", { ascending: true }),
        ]);

        if (!active) return;

        // 合併預設兩隻動物與 Supabase shelters
        const mergedMap = new Map();
        DEFAULT_ANIMALS.forEach((item) => {
          mergedMap.set(item.wallet_address.toLowerCase(), item);
        });
        if (Array.isArray(sheltersRes.data)) {
          sheltersRes.data.forEach((item) => {
            if (item.wallet_address) {
              mergedMap.set(item.wallet_address.toLowerCase(), item);
            }
          });
        }
        const mergedAnimals = Array.from(mergedMap.values());
        setAnimals(mergedAnimals);

        const allDonations = Array.isArray(donationsRes.data) ? donationsRes.data : [];
        let totalEth = 0;
        const perAnimal = {};
        const uniqueDonors = new Set();

        allDonations.forEach((row) => {
          const amt = Number(row.amount_eth) || 0;
          if (row.status !== "Refunded") {
            totalEth += amt;
            if (row.shelter_wallet) {
              const key = row.shelter_wallet.toLowerCase();
              perAnimal[key] = (perAnimal[key] || 0) + amt;
            }
          }
          if (row.donor_wallet) {
            uniqueDonors.add(row.donor_wallet.toLowerCase());
          }
        });

        setAnimalTotals(perAnimal);
        setLatestDonations(allDonations.slice(0, 5));
        setStats({
          totalEth,
          donorCount:
            typeof donorsRes.count === "number" && donorsRes.count > 0
              ? donorsRes.count
              : uniqueDonors.size,
          animalCount: mergedAnimals.length,
        });
      } catch (err) {
        console.warn("載入首頁 Supabase 數據失敗:", err);
      }
    };

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const getAnimalName = (wallet) => {
    if (!wallet) return "未指定專戶";
    const found = animals.find(
      (a) => a.wallet_address.toLowerCase() === wallet.toLowerCase()
    );
    return found ? found.name : shortenHex(wallet);
  };

  const handleConnectMetaMask = () => {
    const metamaskConnector =
      connectors.find(
        (c) => c.id === "injected" || c.name.toLowerCase().includes("metamask")
      ) || connectors[0];
    if (metamaskConnector) {
      connect({ connector: metamaskConnector });
    }
  };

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
      {/* 1. 主視覺 Hero 區 */}
      <section
        className="relative flex min-h-[82vh] items-center overflow-hidden rounded-3xl pt-16"
        onPointerMove={moveHeroMedia}
        onPointerLeave={resetHeroMedia}
      >
        <div ref={heroMediaRef} className="absolute inset-0">
          <img
            src={heroImage}
            alt="PawPawChain 流浪動物公益託管主視覺"
            className="home-hero-image h-full w-full object-cover"
            width="1659"
            height="948"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/60 to-background/10" />
        </div>

        <div className="section-shell relative z-10 w-full py-16">
          <div className="max-w-2xl space-y-6">
            <p className="eyebrow hero-reveal" style={{ "--reveal-delay": "0.1s" }}>
              <ShieldCheck size={14} aria-hidden="true" />
              Ethereum Sepolia 智能合約託管
            </p>
            <h1 className="font-display text-5xl font-black leading-tight text-on-background md:text-7xl">
              <span className="hero-reveal block" style={{ "--reveal-delay": "0.28s" }}>
                每一份愛心
              </span>
              <span className="hero-reveal block text-primary" style={{ "--reveal-delay": "0.44s" }}>
                都有跡可循。
              </span>
            </h1>
            <p
              className="hero-reveal max-w-xl text-lg leading-8 text-on-surface-variant"
              style={{ "--reveal-delay": "0.62s" }}
            >
              PawPawChain 讓捐贈者自由指定受助浪浪專屬錢包，善款由智能合約安全託管，待簽收照上鏈更新動態
              NFT 並經核驗後，自動撥款 98% 給毛孩專戶。
            </p>
            <div className="hero-reveal flex flex-wrap gap-3" style={{ "--reveal-delay": "0.8s" }}>
              <Link className="btn-primary" to="/donate">
                <HeartHandshake size={18} aria-hidden="true" />
                開始愛心捐款
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="btn-secondary" to="/transparency">
                <SearchCheck size={18} aria-hidden="true" />
                查看透明帳本
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 四欄即時鏈上統計面板（獨立顯示累計善款與飼料重量） */}
      <section className="section-shell relative z-20 -mt-12">
        <div className="panel grid overflow-hidden sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-outline-variant">
          <HomeStat
            label="累計託管善款"
            value={stats.totalEth}
            unit="Sepolia ETH"
            minDecimals={3}
            maxDecimals={4}
          />
          <HomeStat
            label="累計捐贈飼料"
            value={stats.totalEth * ETH_TO_FEED_KG}
            unit="kg 飼料"
            minDecimals={0}
            maxDecimals={2}
          />
          <HomeStat
            label="愛心捐贈錢包"
            value={stats.donorCount}
            unit="位參與者"
          />
          <HomeStat
            label="專屬受助浪浪"
            value={stats.animalCount}
            unit="位毛孩專戶"
          />
        </div>
      </section>

      {/* 3. 飼料碗視差互動區（同步顯示累計飼料重量與 ETH） */}
      <FoodBowlParallaxSection totalEth={stats.totalEth} />

      {/* 4. 台灣地圖視差 + 兩隻受助浪浪專戶卡片 */}
      <AnimalWalletParallaxSection animals={animals} animalTotals={animalTotals} />

      {/* 5. 託管三步驟卡片 */}
      <section className="section-shell py-16">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard
            icon={PackageCheck}
            label="步驟 01 · 善款託管"
            value="合約鎖定"
            hint="自選動物專戶捐出 ETH，立即鑄造「託管中」動態 NFT 憑證。"
          />
          <StatCard
            icon={DatabaseZap}
            label="步驟 02 · 實體簽收"
            value="IPFS 上鏈"
            hint="毛孩專戶上傳簽收照至 Pinata，動態 NFT 圖面即時更新。"
          />
          <StatCard
            icon={Sparkles}
            label="步驟 03 · 核驗撥款"
            value="98% 直撥"
            hint="管理員於 CRM 核驗後自動分潤撥款，異常案件全額退款。"
          />
        </div>
      </section>

      {/* 6. PawPawChain 2.0 核心技術亮點 */}
      <section className="soft-band border-y border-outline-variant/50">
        <div className="section-shell grid gap-5 py-16 lg:grid-cols-3">
          {web3Features.map((feature) => (
            <article key={feature.title} className="panel card-hover p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary">
                <feature.icon size={24} aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-black">{feature.title}</h2>
              <p className="mt-3 leading-7 text-on-surface-variant">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 7. 近期鏈上託管紀錄（即時讀取 Supabase 2.0 交易，同步顯示飼料重量） */}
      <section className="section-shell py-16">
        <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr]">
          <div>
            <p className="eyebrow">
              <SearchCheck size={14} aria-hidden="true" />
              公開公益帳本
            </p>
            <h2 className="mt-4 font-display text-4xl font-black">近期鏈上託管紀錄</h2>
            <p className="mt-4 leading-8 text-on-surface-variant">
              公開帳本即時同步 Sepolia 託管合約交易、對應飼料重量、受助動物專戶與 Etherscan 證明，讓每一筆善意都能被查核驗證。
            </p>
            <Link className="btn-secondary mt-6" to="/transparency">
              前往透明帳本
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="table-shell overflow-x-auto">
            <table className="ledger-table w-full text-xs lg:text-sm [&_td]:px-3 [&_td]:py-4 [&_th]:px-3">
              <thead>
                <tr>
                  <th className="w-[12%]">憑證</th>
                  <th className="w-[26%]">受助動物專戶</th>
                  <th className="w-[24%]">金額 / 飼料重量</th>
                  <th className="w-[16%]">狀態</th>
                  <th className="w-[22%]">鏈上證明</th>
                </tr>
              </thead>
              <tbody>
                {latestDonations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-on-surface-variant">
                      尚無鏈上託管紀錄，歡迎點擊上方「開始愛心捐款」發起第一筆善款。
                    </td>
                  </tr>
                ) : (
                  latestDonations.map((donation) => {
                    const isRefunded = donation.status === "Refunded";
                    const statusStyle = STATUS_STYLE_MAP[donation.status] || {
                      label: donation.status || "處理中",
                      className: "bg-slate-100 text-slate-700",
                    };
                    return (
                      <tr key={donation.id} className={isRefunded ? "opacity-60" : ""}>
                        <td className="font-mono font-bold text-primary">
                          #{donation.onchain_donation_id ?? donation.id}
                        </td>
                        <td className="font-medium">
                          {getAnimalName(donation.shelter_wallet)}
                        </td>
                        <td className={isRefunded ? "line-through" : ""}>
                          <div className="font-mono font-semibold whitespace-nowrap">
                            {Number(donation.amount_eth || 0).toFixed(4)} ETH
                          </div>
                          <div className="text-[11px] font-semibold text-amber-700 whitespace-nowrap">
                            ≈ {formatFeedKg(donation.amount_eth)} kg 飼料
                          </div>
                        </td>
                        <td>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${statusStyle.className}`}
                          >
                            {statusStyle.label}
                          </span>
                        </td>
                        <td className="font-mono text-primary">
                          {donation.tx_hash ? (
                            <a
                              href={`${ETHERSCAN_BASE_URL}/tx/${donation.tx_hash}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 hover:underline"
                            >
                              {shortenHex(donation.tx_hash, 6, 4)}
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 8. 未連接錢包時的 Web3 引導區塊 */}
      {!isConnected && (
        <section className="section-shell pb-16">
          <div className="panel warm-band grid gap-5 overflow-hidden p-6 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-black text-primary">
                <CheckCircle2 size={17} aria-hidden="true" />
                Web3 錢包一鍵登入
              </div>
              <h2 className="mt-2 font-display text-2xl font-black text-on-surface">
                準備好體驗透明公益託管了嗎？
              </h2>
              <p className="mt-2 text-on-surface-variant">
                連接 MetaMask（Sepolia 測試網）即可自動辨識捐贈者、動物專戶或收容所管理員身分，無須註冊帳密。
              </p>
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={handleConnectMetaMask}
              className="btn-primary disabled:opacity-50"
            >
              <Wallet size={18} aria-hidden="true" />
              {isPending ? "連線中..." : "連接 MetaMask"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function FoodBowlParallaxSection({ totalEth }) {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [displayEth, setDisplayEth] = useState(shouldReduceMotion ? totalEth : 0);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const fillProgress = useTransform(scrollYProgress, [0.12, 0.92], [0, 1]);
  const countProgress = useTransform(fillProgress, [0, 1], [0, totalEth]);
  const textY = useSpring(
    useTransform(fillProgress, [0, 1], shouldReduceMotion ? [0, 0] : [28, -24]),
    { stiffness: 90, damping: 24 }
  );

  useMotionValueEvent(countProgress, "change", (latestValue) => {
    if (shouldReduceMotion) {
      setDisplayEth(totalEth);
      return;
    }
    setDisplayEth(Math.max(0, Math.min(totalEth, latestValue)));
  });

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplayEth(totalEth);
    }
  }, [shouldReduceMotion, totalEth]);

  const displayKg = displayEth * ETH_TO_FEED_KG;

  return (
    <section ref={sectionRef} className="relative mt-8 min-h-[180vh] rounded-3xl bg-[#f7efe3]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-[-10rem] top-24 h-96 w-96 rounded-full bg-[#d7b98f]/25 blur-3xl" />
        <div className="absolute bottom-32 right-[-8rem] h-[28rem] w-[28rem] rounded-full bg-primary-container/45 blur-3xl" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#9b7a4e]/20 to-transparent" />
      </div>

      <div className="section-shell sticky top-[4.5rem] z-10 flex h-[calc(100vh-4.5rem)] items-center py-8 sm:py-10 lg:py-14">
        <div className="grid w-full gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-14">
          <motion.div className="max-w-xl" style={{ y: textY }}>
            <p className="eyebrow bg-white/70 text-primary">
              <HeartHandshake size={14} aria-hidden="true" />
              累計捐贈飼料與善款
            </p>
            <h2 className="mt-5 font-display text-4xl font-black leading-tight text-[#27482d] sm:text-5xl lg:text-6xl">
              讓每一份飼料，
              <br />
              變成牠們今天的溫飽
            </h2>
            <p className="mt-5 text-base leading-7 text-[#6d5a43] sm:text-lg sm:leading-8">
              每一筆善款都會先鎖定於智能合約並換算為實際飼料重量，待動物專戶上傳實體簽收照並通過核驗後，98% 善款直接轉入毛孩照護錢包。
            </p>
            <div className="mt-8 inline-flex flex-col gap-1.5 rounded-2xl bg-white/80 px-6 py-4 shadow-[0_18px_50px_rgba(64,80,48,0.13)] backdrop-blur-md">
              <div className="flex items-end gap-2">
                <span className="font-display text-5xl font-black leading-none text-primary tabular-nums sm:text-6xl">
                  {displayKg.toLocaleString("zh-TW", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                  })}
                </span>
                <span className="pb-1.5 text-sm font-black text-[#6d5a43] sm:text-base">
                  kg 飼料
                </span>
              </div>
              <div className="text-xs font-mono font-bold text-[#6d5a43]/85">
                累計託管{" "}
                {displayEth.toLocaleString("zh-TW", {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 4,
                })}{" "}
                Sepolia ETH（0.001 ETH = 1 kg）
              </div>
            </div>
          </motion.div>

          <div
            className="relative mx-auto aspect-square w-full max-w-[34rem]"
            role="img"
            aria-label="隨著捐款累計而填滿的飼料碗插圖"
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
    Math.min(1, center + fadeRange),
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

function AnimalWalletParallaxSection({ animals, animalTotals }) {
  const sectionRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const mapProgress = useTransform(scrollYProgress, [0.08, 0.92], [0, 1]);
  const textY = useSpring(
    useTransform(mapProgress, [0, 1], shouldReduceMotion ? [0, 0] : [24, -20]),
    { stiffness: 90, damping: 24 }
  );
  const mapY = useSpring(
    useTransform(mapProgress, [0, 1], shouldReduceMotion ? [0, 0] : [-16, 24]),
    { stiffness: 80, damping: 24 }
  );
  const mapScale = useTransform(mapProgress, [0, 1], shouldReduceMotion ? [1, 1] : [0.98, 1.02]);

  return (
    <section ref={sectionRef} className="relative min-h-[200vh] rounded-b-3xl bg-[#f3eadb]">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#f7efe3] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-background to-transparent" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-gradient-to-r from-transparent via-[#436745]/20 to-transparent" />
        <div className="absolute inset-x-0 top-[63%] h-px bg-gradient-to-r from-transparent via-[#9b7a4e]/16 to-transparent" />
      </div>

      <div className="section-shell sticky top-[4.5rem] z-10 flex h-[calc(100svh-4.5rem)] items-center py-6 sm:py-10 lg:h-[calc(100vh-4.5rem)] lg:py-14">
        <div className="grid w-full gap-5 sm:gap-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14">
          <motion.div className="max-w-xl" style={{ y: textY }}>
            <p className="eyebrow bg-white/70 text-primary">
              <MapPin size={14} aria-hidden="true" />
              專屬動物錢包
            </p>
            <h2 className="mt-4 font-display text-3xl font-black leading-tight text-[#27482d] sm:mt-5 sm:text-5xl">
              直捐 {animals.length} 位受助浪浪，
              <br />
              善款專款專用
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#6d5a43] sm:mt-4 sm:text-base sm:leading-7">
              每位受助毛孩皆擁有獨立的鏈上收款錢包，捐款者可自由挑選支持對象，從鎖定託管、上傳簽收照到核驗撥款全程公開。
            </p>

            {/* 雙動物專戶快速直捐卡片（同步顯示飼料公斤數） */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {animals.slice(0, 2).map((animal) => {
                const received = animalTotals[animal.wallet_address.toLowerCase()] || 0;
                return (
                  <Link
                    key={animal.wallet_address}
                    to="/donate"
                    className="group rounded-2xl border border-[#27482d]/10 bg-white/85 p-4 shadow-sm backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#27482d]">{animal.name}</span>
                      <ArrowRight
                        size={15}
                        className="text-primary transition-transform group-hover:translate-x-0.5"
                      />
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#6d5a43]">
                      {shortenHex(animal.wallet_address, 8, 6)}
                    </p>
                    <div className="mt-2.5 border-t border-[#9b7a4e]/15 pt-2 space-y-0.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] text-[#6d5a43]">累計獲捐</span>
                        <span className="font-mono text-sm font-black text-primary">
                          {received.toFixed(4)} ETH
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] text-[#6d5a43]">換算飼料</span>
                        <span className="text-xs font-bold text-amber-700">
                          ≈ {formatFeedKg(received)} kg 飼料
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            className="relative mx-auto aspect-square w-full max-w-[13.5rem] sm:max-w-[28rem] lg:max-w-[32rem]"
            role="img"
            aria-label="台灣流浪動物公益守護地圖"
            style={{ y: mapY, scale: mapScale }}
          >
            <div className="relative h-full w-full">
              {Array.from({ length: 15 }, (_, index) => (
                <ShelterMapLayer
                  key={`shelter-${index + 1}`}
                  index={index}
                  progress={mapProgress}
                  shouldReduceMotion={shouldReduceMotion}
                />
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
  const inputRange =
    index === 0
      ? [0, holdRange, fadeRange]
      : index === layerCount - 1
      ? [1 - fadeRange, 1 - holdRange, 1]
      : [center - fadeRange, center - holdRange, center + holdRange, center + fadeRange];
  const outputRange =
    index === 0 ? [1, 1, 0] : index === layerCount - 1 ? [0, 1, 1] : [0, 1, 1, 0];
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

function HomeStat({ label, value, unit, minDecimals = 0, maxDecimals = 0 }) {
  return (
    <div className="px-6 py-7 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-on-surface-variant">
        {label}
      </p>
      <p className="mt-2 font-display text-4xl xl:text-5xl font-black text-primary tabular-nums">
        <AnimatedNumber
          value={value}
          minDecimals={minDecimals}
          maxDecimals={maxDecimals}
        />
      </p>
      <p className="mt-1 text-sm text-on-surface-variant">{unit}</p>
    </div>
  );
}

function AnimatedNumber({ value, minDecimals = 0, maxDecimals = 0 }) {
  const numberRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [displayValue, setDisplayValue] = useState(0);
  const targetValue = Number(value) || 0;

  useEffect(() => {
    const node = numberRef.current;
    if (!node) return undefined;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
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

  const roundedTarget = Number(targetValue.toFixed(maxDecimals));
  const effectiveMax = Number.isInteger(roundedTarget) ? minDecimals : maxDecimals;
  const formatterOptions = {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: effectiveMax,
  };

  return (
    <span ref={numberRef}>
      {displayValue.toLocaleString("zh-TW", formatterOptions)}
    </span>
  );
}