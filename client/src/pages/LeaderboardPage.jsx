import { useEffect, useMemo, useState } from "react";
import { Award, Crown, HeartHandshake, Medal, ShieldCheck, Sparkles, Trophy, UsersRound } from "lucide-react";
import PageHero from "../components/PageHero";
import { api } from "../lib/api";

const rankTone = {
  1: "border-[#f39c12] bg-secondary-container",
  2: "border-outline-variant bg-surface-container-low",
  3: "border-primary-container bg-primary-container/20"
};

function formatNumber(value) {
  return new Intl.NumberFormat("zh-TW").format(value ?? 0);
}

function levelTone(level) {
  if (level?.includes("公益大使")) return "bg-primary text-on-primary";
  if (level?.includes("補給英雄")) return "bg-secondary-container text-on-secondary-container";
  if (level?.includes("守護者")) return "bg-primary-fixed text-on-primary-fixed-variant";
  return "bg-surface-container text-primary";
}

function PodiumCard({ row }) {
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
        <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${levelTone(row.level)}`}>{row.level}</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
        <Metric label="PAWPAW" value={formatNumber(row.pawpaw)} />
        <Metric label="kg" value={row.totalWeightKg} />
        <Metric label="筆" value={row.donationCount} />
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
  return (
    <tr className={row.isCurrentUser ? "bg-primary-container/25" : ""}>
      <td className="font-black">#{row.rank}</td>
      <td>
        <div className="font-black">{row.displayName}</div>
        <div className="text-xs text-on-surface-variant">{row.badge}</div>
      </td>
      <td>
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${levelTone(row.level)}`}>{row.level}</span>
      </td>
      <td className="font-black text-primary">{formatNumber(row.pawpaw)}</td>
      <td>{row.totalWeightKg} kg</td>
      <td>{row.donationCount}</td>
    </tr>
  );
}

export default function LeaderboardPage() {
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
        eyebrow="PawPawChain Impact Ranking"
        icon={Trophy}
        title="公益影響力排行"
        description="依 PAWPAW Token、捐贈重量與捐贈筆數排序，讓公益參與度被清楚看見。"
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <MiniStat label="參與者" value={data?.stats?.totalParticipants ?? 0} />
          <MiniStat label="累計公斤" value={data?.stats?.totalWeightKg ?? 0} />
          <MiniStat label="PAWPAW" value={formatNumber(data?.stats?.totalPawpaw)} />
        </div>
      </PageHero>

      <section className="section-shell py-12">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-full border border-outline-variant bg-white p-1 shadow-sm">
            <button className={scope === "all" ? "btn-primary min-h-10" : "btn-secondary min-h-10 border-0 shadow-none"} type="button" onClick={() => setScope("all")}>
              全部
            </button>
            <button className={scope === "month" ? "btn-primary min-h-10" : "btn-secondary min-h-10 border-0 shadow-none"} type="button" onClick={() => setScope("month")}>
              本月
            </button>
          </div>
          <select className="input max-w-72" value={shelterId} onChange={(event) => setShelterId(event.target.value)}>
            <option value="">全部收容所</option>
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
                <h2 className="font-display text-xl font-black">我的排名：#{currentUser.rank}</h2>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${levelTone(currentUser.level)}`}>{currentUser.level}</span>
              </div>
              <p className="mt-1 text-sm text-on-surface-variant">
                累計 {formatNumber(currentUser.pawpaw)} PAWPAW / {currentUser.totalWeightKg} kg / {currentUser.donationCount} 筆捐贈
              </p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-container">
                <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-xs text-on-surface-variant">
                {currentUser.nextLevel ? `距離 ${currentUser.nextLevel} 還需要 ${currentUser.remainingToNext} PAWPAW` : "已達最高等級"}
              </p>
            </div>
            <div className="rounded-xl bg-surface-container-low px-4 py-3 text-sm">
              <p className="font-black text-primary">計算規則</p>
              <p className="mt-1 text-on-surface-variant">每 1 kg 捐贈 = 10 PAWPAW</p>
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
              <h2 className="mt-3 font-display text-2xl font-black">尚無排行榜資料</h2>
              <p className="mt-2 text-on-surface-variant">完成第一筆捐贈後，排行會自動更新。</p>
            </div>
          ) : null}
        </div>

        <div className="panel mt-6 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant p-5">
            <div>
              <h2 className="font-display text-2xl font-black">完整排行</h2>
              <p className="mt-1 text-sm text-on-surface-variant">依 PAWPAW Token 排序，呈現公益參與度。</p>
            </div>
            <div className="flex items-center gap-2 text-sm font-bold text-primary">
              <UsersRound size={18} />
              {formatNumber(rows.length)} 位參與者
            </div>
          </div>

          <div className="table-shell rounded-none border-0 shadow-none">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>捐贈者</th>
                  <th>等級</th>
                  <th>PAWPAW</th>
                  <th>公斤數</th>
                  <th>筆數</th>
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
          <Note icon={HeartHandshake} title="公益權重" body="PAWPAW 代表已完成的飼料捐贈重量，而不是投機型資產。" />
          <Note icon={Award} title="徽章等級" body="達到不同累計重量會獲得對應 NFT 徽章，記錄公益里程碑。" />
          <Note icon={Medal} title="公開查核" body="排行資料來自平台捐贈紀錄與獎勵發放結果，可與帳本互相查核。" />
        </div>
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
