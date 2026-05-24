import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, BarChart3, Coins, HeartHandshake, PackageCheck, UsersRound, Warehouse } from "lucide-react";
import PageHero from "../components/PageHero";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";
import { shortText } from "../lib/labels";

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    api.get("/admin/overview").then((response) => setOverview(response.data));
  }, []);

  const stats = overview?.stats ?? {};

  return (
    <>
      <PageHero
        eyebrow="Admin Analytics"
        icon={BarChart3}
        title="全站管理儀表板"
        description="集中查看捐贈重量、使用者、收容所、Token / NFT 發放與近期鏈上紀錄。"
      />

      <section className="section-shell py-12">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label="累計公斤" value={`${stats.totalWeightKg ?? 0} kg`} />
          <StatCard icon={HeartHandshake} label="捐贈筆數" value={stats.donationCount ?? 0} />
          <StatCard icon={UsersRound} label="捐贈者" value={stats.donorCount ?? 0} />
          <StatCard icon={Warehouse} label="收容所" value={stats.shelterCount ?? 0} />
          <StatCard icon={Coins} label="Token 發送" value={stats.tokenSent ?? 0} />
          <StatCard icon={Award} label="NFT 發送" value={stats.nftSent ?? 0} />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="panel card-hover p-5">
            <h2 className="font-display text-xl font-black">各收容所累計公斤</h2>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview?.charts?.byShelter ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#c2c8be" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="weightKg" fill="#436745" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="panel card-hover p-5">
            <h2 className="font-display text-xl font-black">狀態分布</h2>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={overview?.charts?.byStatus ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#c2c8be" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#436745" fill="#a2c9a1" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="panel mt-6 overflow-hidden">
          <div className="border-b border-outline-variant p-5">
            <h2 className="font-display text-xl font-black">近期捐贈紀錄</h2>
            <p className="mt-1 text-sm text-on-surface-variant">快速掌握平台上最新交易與憑證狀態。</p>
          </div>
          <div className="table-shell rounded-none border-0 shadow-none">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>編號</th>
                  <th>捐贈者</th>
                  <th>品項</th>
                  <th>收容所</th>
                  <th>狀態</th>
                  <th>XRPL Hash</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.donations ?? []).map((donation) => (
                  <tr key={donation.id}>
                    <td className="font-mono font-bold">{donation.donationNo}</td>
                    <td>{donation.user?.name}</td>
                    <td>{donation.feedItem?.name}</td>
                    <td>{donation.shelter?.name}</td>
                    <td><StatusBadge status={donation.status} label={donation.statusLabel} /></td>
                    <td className="font-mono text-primary">{shortText(donation.xrplHash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
