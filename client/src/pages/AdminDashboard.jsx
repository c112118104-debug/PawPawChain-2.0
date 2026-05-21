import { useEffect, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, BarChart3, Coins, HeartHandshake, PackageCheck, UsersRound, Warehouse } from "lucide-react";
import PageHero from "../components/PageHero";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";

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
        title="管理儀表板"
        description="掌握捐贈重量、收容所分布、上鏈狀態與 Token / NFT 發放概況。"
      />

      <section className="section-shell py-10">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label="累計公斤數" value={`${stats.totalWeightKg ?? 0} kg`} />
          <StatCard icon={HeartHandshake} label="捐贈筆數" value={stats.donationCount ?? 0} />
          <StatCard icon={UsersRound} label="捐贈者" value={stats.donorCount ?? 0} />
          <StatCard icon={Warehouse} label="收容所" value={stats.shelterCount ?? 0} />
          <StatCard icon={Coins} label="Token 發放" value={stats.tokenSent ?? 0} />
          <StatCard icon={Award} label="NFT 發放" value={stats.nftSent ?? 0} />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="panel card-hover p-5">
            <h2 className="font-black">各收容所累計公斤數</h2>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview?.charts?.byShelter ?? []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="weightKg" fill="#2f6f4e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="panel card-hover p-5">
            <h2 className="font-black">狀態分布</h2>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={overview?.charts?.byStatus ?? []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#e56f51" fill="#ffe2d9" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="panel mt-6 overflow-hidden p-5">
          <h2 className="font-black">最新捐贈紀錄</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="border-b border-[#e0dfd7] text-[#637168]">
                <tr>
                  <th className="py-3 pr-4">編號</th>
                  <th className="py-3 pr-4">捐贈者</th>
                  <th className="py-3 pr-4">品項</th>
                  <th className="py-3 pr-4">收容所</th>
                  <th className="py-3 pr-4">狀態</th>
                  <th className="py-3 pr-4">XRPL Hash</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.donations ?? []).map((donation) => (
                  <tr key={donation.id} className="border-b border-[#efeee7]">
                    <td className="py-3 pr-4 font-bold">{donation.donationNo}</td>
                    <td className="py-3 pr-4">{donation.user?.name}</td>
                    <td className="py-3 pr-4">{donation.feedItem?.name}</td>
                    <td className="py-3 pr-4">{donation.shelter?.name}</td>
                    <td className="py-3 pr-4"><StatusBadge status={donation.status} label={donation.statusLabel} /></td>
                    <td className="max-w-52 truncate py-3 pr-4">{donation.xrplHash}</td>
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
