import { useEffect, useMemo, useState } from "react";
import { Award, Crown, HeartHandshake, Medal, ShieldCheck, Sparkles, Trophy, UsersRound } from "lucide-react";
import { api } from "../lib/api";

const rankTone = {
  1: "border-[#f4bd4a] bg-[#fff4d6]",
  2: "border-[#c8d0d6] bg-[#f3f6f8]",
  3: "border-[#d8a64e] bg-[#fff8eb]"
};

function formatNumber(value) {
  return new Intl.NumberFormat("zh-TW").format(value ?? 0);
}

function levelTone(level) {
  if (level?.includes("公益大使")) return "bg-[#ffe2d9] text-coral";
  if (level?.includes("補給英雄")) return "bg-[#fff4d6] text-[#8a5a00]";
  if (level?.includes("守護者")) return "bg-mint text-leaf";
  return "bg-[#eef3f7] text-[#3152a0]";
}

function PodiumCard({ row }) {
  const Icon = row.rank === 1 ? Crown : Medal;

  return (
    <article className={`panel card-hover flex h-full flex-col justify-between border-2 p-5 ${rankTone[row.rank] ?? ""}`}>
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-white text-leaf shadow-sm">
            <Icon size={26} />
          </div>
          <span className="rounded-md bg-ink px-3 py-1 text-sm font-black text-white">#{row.rank}</span>
        </div>
        <h2 className="mt-5 text-2xl font-black">{row.displayName}</h2>
        <p className="mt-2 text-sm font-semibold text-[#6c5c48]">{row.badge}</p>
        <span className={`mt-3 inline-flex rounded-md px-2.5 py-1 text-xs font-black ${levelTone(row.level)}`}>{row.level}</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-md bg-white/70 p-2">
          <p className="font-black text-ink">{formatNumber(row.pawpaw)}</p>
          <p className="text-xs text-[#637168]">PAWPAW</p>
        </div>
        <div className="rounded-md bg-white/70 p-2">
          <p className="font-black text-ink">{row.totalWeightKg}</p>
          <p className="text-xs text-[#637168]">kg</p>
        </div>
        <div className="rounded-md bg-white/70 p-2">
          <p className="font-black text-ink">{row.donationCount}</p>
          <p className="text-xs text-[#637168]">次</p>
        </div>
      </div>
    </article>
  );
}

function RankRow({ row }) {
  return (
    <tr className={row.isCurrentUser ? "bg-mint/60" : ""}>
      <td className="whitespace-nowrap px-4 py-3 font-black">#{row.rank}</td>
      <td className="px-4 py-3">
        <div className="font-black">{row.displayName}</div>
        <div className="text-xs text-[#637168]">{row.badge}</div>
      </td>
      <td className="px-4 py-3">
        <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-black ${levelTone(row.level)}`}>{row.level}</span>
      </td>
      <td className="px-4 py-3 font-black text-leaf">{formatNumber(row.pawpaw)}</td>
      <td className="px-4 py-3">{row.totalWeightKg} kg</td>
      <td className="px-4 py-3">{row.donationCount}</td>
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
    <section className="section-shell py-10">
      <div className="panel warm-band grid gap-5 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="eyebrow w-fit">
            <Trophy size={14} />
            PawPawChain Impact Ranking
          </p>
          <h1 className="mt-4 text-3xl font-black">公益守護榜</h1>
          <p className="mt-2 max-w-2xl leading-7 text-[#6c5c48]">
            依照 PAWPAW Token、累積捐贈重量與捐贈次數計算排行榜，讓參與者看見自己的公益累積與下一個等級。
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">參與人數</p>
            <p className="mt-1 text-3xl font-black">{data?.stats?.totalParticipants ?? 0}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">累積公斤</p>
            <p className="mt-1 text-3xl font-black">{data?.stats?.totalWeightKg ?? 0}</p>
          </div>
          <div className="rounded-md border border-[#eadfce] bg-white/80 px-4 py-3 shadow-sm">
            <p className="text-sm font-semibold text-[#637168]">PAWPAW</p>
            <p className="mt-1 text-3xl font-black text-leaf">{formatNumber(data?.stats?.totalPawpaw)}</p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-md border border-[#eadfce] bg-white/70 p-1 shadow-sm">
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
          <div className="flex h-14 w-14 items-center justify-center rounded-md bg-mint text-leaf">
            <ShieldCheck size={28} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-black">我的排名：#{currentUser.rank}</h2>
              <span className={`rounded-md px-2.5 py-1 text-xs font-black ${levelTone(currentUser.level)}`}>{currentUser.level}</span>
            </div>
            <p className="mt-1 text-sm text-[#637168]">
              累積 {formatNumber(currentUser.pawpaw)} PAWPAW / {currentUser.totalWeightKg} kg / {currentUser.donationCount} 次捐贈
            </p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#efe8d9]">
              <div className="h-full rounded-full bg-leaf" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-xs text-[#637168]">
              {currentUser.nextLevel ? `距離 ${currentUser.nextLevel} 還需要 ${currentUser.remainingToNext} PAWPAW` : "你已達到最高公益等級"}
            </p>
          </div>
          <div className="rounded-md bg-[#fff8eb] px-4 py-3 text-sm">
            <p className="font-black text-coral">等級規則</p>
            <p className="mt-1 text-[#6c5c48]">每 1 kg 飼料 = 10 PAWPAW</p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid auto-rows-fr gap-5 lg:grid-cols-3">
        {podium.map((row) => (
          <PodiumCard key={row.userId} row={row} />
        ))}
        {podium.length === 0 ? (
          <div className="panel col-span-full p-8 text-center">
            <Sparkles className="mx-auto text-coral" size={42} />
            <h2 className="mt-3 text-2xl font-black">目前還沒有排行榜資料</h2>
            <p className="mt-2 text-[#637168]">完成捐贈後，公益守護榜會開始累積排名。</p>
          </div>
        ) : null}
      </div>

      <div className="panel mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eadfce] p-5">
          <div>
            <h2 className="text-2xl font-black">完整排名</h2>
            <p className="mt-1 text-sm text-[#637168]">依 PAWPAW、重量、次數排序。</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-bold text-leaf">
            <UsersRound size={18} />
            {formatNumber(rows.length)} 位參與者
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="bg-[#fff8eb] text-[#637168]">
              <tr>
                <th className="px-4 py-3">排名</th>
                <th className="px-4 py-3">守護者</th>
                <th className="px-4 py-3">公益等級</th>
                <th className="px-4 py-3">PAWPAW</th>
                <th className="px-4 py-3">公斤數</th>
                <th className="px-4 py-3">捐贈次數</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efe8d9]">
              {rows.map((row) => (
                <RankRow key={row.userId} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="care-note pl-5">
          <div className="flex items-center gap-2 font-black">
            <HeartHandshake className="text-coral" size={18} />
            參與感
          </div>
          <p className="mt-2 text-sm leading-6 text-[#6c5c48]">PAWPAW 不只是代幣，也能代表使用者在公益平台上的參與累積。</p>
        </div>
        <div className="care-note pl-5">
          <div className="flex items-center gap-2 font-black">
            <Award className="text-leaf" size={18} />
            等級徽章
          </div>
          <p className="mt-2 text-sm leading-6 text-[#6c5c48]">累積捐贈達到條件後，可取得不同等級的感謝 NFT 徽章。</p>
        </div>
        <div className="care-note pl-5">
          <div className="flex items-center gap-2 font-black">
            <Medal className="text-[#8a5a00]" size={18} />
            公開激勵
          </div>
          <p className="mt-2 text-sm leading-6 text-[#6c5c48]">排行榜只顯示遮罩姓名，保留參與感也兼顧隱私。</p>
        </div>
      </div>
    </section>
  );
}
