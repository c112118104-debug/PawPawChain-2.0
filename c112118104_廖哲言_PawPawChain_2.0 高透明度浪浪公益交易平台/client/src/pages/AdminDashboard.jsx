import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, BarChart3, Coins, HeartHandshake, PackageCheck, UsersRound, Warehouse } from "lucide-react";
import PageHero from "../components/PageHero";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import { api } from "../lib/api";
import { getDonationChainProof } from "../lib/chainProof";
import { getFeedItemName, getStatusLabel, shortText } from "../lib/labels";

export default function AdminDashboard() {
  const { t } = useTranslation();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    api.get("/admin/overview").then((response) => setOverview(response.data));
  }, []);

  const stats = overview?.stats ?? {};

  return (
    <>
      <PageHero
        eyebrow={t("admin.eyebrow")}
        icon={BarChart3}
        title={t("admin.heroTitle")}
        description={t("admin.heroDescription")}
      />

      <section className="section-shell py-12">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard icon={PackageCheck} label={t("admin.totalKg")} value={`${stats.totalWeightKg ?? 0} kg`} />
          <StatCard icon={HeartHandshake} label={t("admin.donationCount")} value={stats.donationCount ?? 0} />
          <StatCard icon={UsersRound} label={t("admin.donors")} value={stats.donorCount ?? 0} />
          <StatCard icon={Warehouse} label={t("admin.shelters")} value={stats.shelterCount ?? 0} />
          <StatCard icon={Coins} label={t("admin.tokenSent")} value={stats.tokenSent ?? 0} />
          <StatCard icon={Award} label={t("admin.nftSent")} value={stats.nftSent ?? 0} />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="panel card-hover p-5">
            <h2 className="font-display text-xl font-black">{t("admin.byShelter")}</h2>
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
            <h2 className="font-display text-xl font-black">{t("admin.statusDistribution")}</h2>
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
            <h2 className="font-display text-xl font-black">{t("admin.recentDonations")}</h2>
            <p className="mt-1 text-sm text-on-surface-variant">{t("admin.recentDescription")}</p>
          </div>
          <div className="table-shell rounded-none border-0 shadow-none">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>{t("admin.id")}</th>
                  <th>{t("common.donor")}</th>
                  <th>{t("admin.item")}</th>
                  <th>{t("common.shelter")}</th>
                  <th>{t("common.status")}</th>
                  <th>鏈上 Hash</th>
                </tr>
              </thead>
              <tbody>
                {(overview?.donations ?? []).map((donation) => {
                  const chainProof = getDonationChainProof(donation);

                  return (
                    <tr key={donation.id}>
                      <td className="font-mono font-bold">{donation.donationNo}</td>
                      <td>{donation.user?.name}</td>
                      <td>{getFeedItemName(t, donation.feedItem)}</td>
                      <td>{donation.shelter?.name}</td>
                      <td><StatusBadge status={donation.status} label={getStatusLabel(t, donation.status, donation.statusLabel)} /></td>
                      <td className="font-mono text-primary" title={chainProof.label}>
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
    </>
  );
}
