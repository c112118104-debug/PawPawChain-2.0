import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Award, Crown, HeartHandshake, Medal, ShieldCheck, Sparkles, Trophy, UsersRound } from "lucide-react";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";

const rankTone = {
  1: "border-[#f39c12] bg-secondary-container",
  2: "border-outline-variant bg-surface-container-low",
  3: "border-primary-container bg-primary-container/20"
};

function formatNumber(value, locale = "zh-TW") {
  return new Intl.NumberFormat(locale).format(value ?? 0);
}

function levelTone(level) {
  if (level?.includes("公益大使")) return "bg-primary text-on-primary";
  if (level?.includes("補給英雄")) return "bg-secondary-container text-on-secondary-container";
  if (level?.includes("守護者")) return "bg-primary-fixed text-on-primary-fixed-variant";
  return "bg-surface-container text-primary";
}

function PodiumCard({ row }) {
  const { i18n, t } = useTranslation();
  const Icon = row.rank === 1 ? Crown : Medal;

  return (
    <article className={`panel card-hover flex h-full flex-col justify-between border-2 p-5 ${rankTone[row.rank] ?? ""}`}>
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary shadow-sm">
            <Icon size={26} />
          </div>
          <span className="rounded-full bg-primary px-3 py-1 text-sm font-black text-on-primary">#{row.rank}</span>
        </div>
        <h2 className="mt-5 font-display text-2xl font-black">{row.displayName}</h2>
        <p className="mt-2 text-sm font-bold text-on-surface-variant">{row.badge}</p>
        <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${levelTone(row.level)}`}>{displayLevel(t, row.level)}</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
        <Metric label="PAWPAW" value={formatNumber(row.pawpaw, i18n.language)} />
        <Metric label="kg" value={row.totalWeightKg} />
        <Metric label={t("leaderboard.donationCountUnit")} value={row.donationCount} />
      </div>
    </article>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl bg-white/70 p-2">
      <p className="font-black text-on-surface">{value}</p>
      <p className="text-xs text-on-surface-variant">{label}</p>
    </div>
  );
}

function RankRow({ row }) {
  const { i18n, t } = useTranslation();

  return (
    <tr className={row.isCurrentUser ? "bg-primary-container/25" : ""}>
      <td className="font-black">#{row.rank}</td>
      <td>
        <div className="font-black">{row.displayName}</div>
        <div className="text-xs text-on-surface-variant">{row.badge}</div>
      </td>
      <td>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${levelTone(row.level)}`}>{displayLevel(t, row.level)}</span>
      </td>
      <td className="font-black text-primary">{formatNumber(row.pawpaw, i18n.language)}</td>
      <td>{row.totalWeightKg} kg</td>
      <td>{row.donationCount}</td>
    </tr>
  );
}

export default function LeaderboardPage() {
  const { i18n, t } = useTranslation();
  const [scope, setScope] = useState("all");
  const [shelterId, setShelterId] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams({ scope });
    if (shelterId) params.set("shelterId", shelterId);
    api.get(`/leaderboard?${params.toString()}`).then((response) => setData(response.data));
  }, [scope, shelterId]);

  const rows = data?.rows ?? [];
  const podium = data?.podium ?? [];
  const shelters = data?.shelters ?? [];
  const currentUser = data?.currentUser;

  const progress = useMemo(() => {
    if (!currentUser?.nextLevel) return 100;
    const nextTarget = currentUser.pawpaw + currentUser.remainingToNext;
    return Math.min(100, Math.round((currentUser.pawpaw / nextTarget) * 100));
  }, [currentUser]);

  return (
    <>
      <PageHero
        eyebrow={t("leaderboard.eyebrow")}
        icon={Trophy}
        title={t("leaderboard.heroTitle")}
        description={t("leaderboard.heroDescription")}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <MiniStat label={t("leaderboard.participants")} value={data?.stats?.totalParticipants ?? 0} />
          <MiniStat label={t("leaderboard.totalKg")} value={data?.stats?.totalWeightKg ?? 0} />
          <MiniStat label="PAWPAW" value={formatNumber(data?.stats?.totalPawpaw, i18n.language)} />
        </div>
      </PageHero>

      <section className="section-shell py-12">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full border border-outline-variant bg-white p-1 shadow-sm">
            <button className={scope === "all" ? "btn-primary min-h-10" : "btn-secondary min-h-10 border-0 shadow-none"} type="button" onClick={() => setScope("all")}>
              {t("leaderboard.all")}
            </button>
            <button className={scope === "month" ? "btn-primary min-h-10" : "btn-secondary min-h-10 border-0 shadow-none"} type="button" onClick={() => setScope("month")}>
              {t("leaderboard.month")}
            </button>
          </div>
          <select className="input max-w-72" value={shelterId} onChange={(event) => setShelterId(event.target.value)}>
            <option value="">{t("leaderboard.allShelters")}</option>
            {shelters.map((shelter) => (
              <option key={shelter.id} value={shelter.id}>
                {shelter.name}
              </option>
            ))}
          </select>
        </div>

        {currentUser ? (
          <div className="panel mt-5 grid gap-4 p-5 lg:grid-cols-[auto_1fr_auto] lg:items-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-fixed text-primary">
              <ShieldCheck size={28} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-black">{t("leaderboard.myRank", { rank: currentUser.rank })}</h2>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${levelTone(currentUser.level)}`}>{displayLevel(t, currentUser.level)}</span>
              </div>
              <p className="mt-1 text-sm text-on-surface-variant">
                {t("leaderboard.currentSummary", { pawpaw: formatNumber(currentUser.pawpaw, i18n.language), weight: currentUser.totalWeightKg, count: currentUser.donationCount })}
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-container">
                <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-xs text-on-surface-variant">
                {currentUser.nextLevel
                  ? t("leaderboard.nextLevel", { level: displayLevel(t, currentUser.nextLevel), amount: currentUser.remainingToNext })
                  : t("leaderboard.topLevel")}
              </p>
            </div>
            <div className="rounded-xl bg-surface-container-low px-4 py-3 text-sm">
              <p className="font-black text-primary">{t("leaderboard.ruleTitle")}</p>
              <p className="mt-1 text-on-surface-variant">{t("leaderboard.ruleBody")}</p>
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid auto-rows-fr gap-5 lg:grid-cols-3">
          {podium.map((row) => (
            <PodiumCard key={row.userId} row={row} />
          ))}
          {podium.length === 0 ? (
            <div className="panel col-span-full p-8 text-center">
              <Sparkles className="mx-auto text-primary" size={42} />
              <h2 className="mt-3 font-display text-2xl font-black">{t("leaderboard.emptyTitle")}</h2>
              <p className="mt-2 text-on-surface-variant">{t("leaderboard.emptyBody")}</p>
            </div>
          ) : null}
        </div>

        <div className="panel mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant p-5">
            <div>
              <h2 className="font-display text-2xl font-black">{t("leaderboard.fullRanking")}</h2>
              <p className="mt-1 text-sm text-on-surface-variant">{t("leaderboard.rankingDescription")}</p>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold text-primary">
              <UsersRound size={18} />
              {t("leaderboard.participantCount", { count: formatNumber(rows.length, i18n.language) })}
            </div>
          </div>

          <div className="table-shell rounded-none border-0 shadow-none">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>{t("leaderboard.rank")}</th>
                  <th>{t("leaderboard.donor")}</th>
                  <th>{t("leaderboard.level")}</th>
                  <th>PAWPAW</th>
                  <th>{t("leaderboard.kg")}</th>
                  <th>{t("leaderboard.count")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <RankRow key={row.userId} row={row} />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Note icon={HeartHandshake} title={t("leaderboard.notes.weightTitle")} body={t("leaderboard.notes.weightBody")} />
          <Note icon={Award} title={t("leaderboard.notes.badgeTitle")} body={t("leaderboard.notes.badgeBody")} />
          <Note icon={Medal} title={t("leaderboard.notes.auditTitle")} body={t("leaderboard.notes.auditBody")} />
        </div>
      </section>
    </>
  );
}

function displayLevel(t, level) {
  if (level?.includes("公益大使")) return t("leaderboard.levels.ambassador");
  if (level?.includes("補給英雄")) return t("leaderboard.levels.supplyHero");
  if (level?.includes("守護者")) return t("leaderboard.levels.guardian");
  return level;
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-white/80 px-4 py-3 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.08em] text-on-surface-variant">{label}</p>
      <p className="mt-1 font-display text-3xl font-black text-primary">{value}</p>
    </div>
  );
}

function Note({ icon: Icon, title, body }) {
  return (
    <div className="care-note pl-5">
      <div className="flex items-center gap-2 font-black">
        <Icon className="text-primary" size={18} />
        {title}
      </div>
      <p className="mt-2 text-sm leading-6 text-on-surface-variant">{body}</p>
    </div>
  );
}
