import Link from "next/link";
import TopBar from "@/components/TopBar";
import { Card, CardHeader, StatTile, Pill, Stars, STATUS_TONE, statusLabel } from "@/components/ui";
import { BarList, STATUS_COLOR } from "@/components/charts";
import { overviewStats } from "@/lib/stats";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview · Sanchar Saathi Bot Studio" };

export default async function OverviewPage() {
  const session = await getSession();
  const s = await overviewStats();

  return (
    <>
      <TopBar
        title="Overview"
        subtitle="Your daily snapshot: how busy the service is and whether anything needs attention."
      />

      <div className="p-6 space-y-5">
        <p className="text-[15px] text-ink">
          Welcome back, <span className="font-semibold">{session?.name}</span>.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile
            label="Published bots"
            value={s.publishedBots}
            hint="Live for citizens now"
            href="/bot-builder"
          />
          <StatTile
            label="Messages (24h)"
            value={s.messages24h}
            hint="Exchanged in the last day"
            href="/analytics"
          />
          <StatTile
            label="Open grievances"
            value={s.openGrievances}
            hint="Still needing action"
            href="/grievances"
          />
          <StatTile
            label="Avg. rating"
            value={s.avgRating ?? "—"}
            hint="Citizen stars, out of 5"
            href="/grievances"
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Requests by module" hint="Which services citizens use most" />
            <div className="p-4">
              <BarList data={s.byModule} empty="No module requests yet." />
            </div>
          </Card>

          <Card>
            <CardHeader title="Grievance status" hint="How many are open, in progress, resolved" />
            <div className="p-4">
              <BarList
                data={s.byStatus.map((row) => ({
                  label: statusLabel(row.status),
                  value: row.value,
                  color: STATUS_COLOR[row.status],
                }))}
                empty="No grievances yet."
              />
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Recent grievances"
            hint="The newest ones — click through to act"
            action={
              <Link href="/grievances" className="text-[13px] font-semibold text-teal-700 hover:underline">
                View all →
              </Link>
            }
          />
          {s.recent.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted">
              Nothing raised yet. An empty list is normal at first.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-muted border-b border-line">
                    <th className="font-medium px-4 py-2">Ticket</th>
                    <th className="font-medium px-4 py-2">Phone</th>
                    <th className="font-medium px-4 py-2">Category</th>
                    <th className="font-medium px-4 py-2">Status</th>
                    <th className="font-medium px-4 py-2">Rating</th>
                    <th className="font-medium px-4 py-2">Raised</th>
                  </tr>
                </thead>
                <tbody>
                  {s.recent.map((g) => (
                    <tr key={g.id} className="border-b border-line/70 last:border-0 hover:bg-paper">
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/grievances?q=${g.ticket}`}
                          className="font-semibold text-navy-800 hover:text-teal-700"
                        >
                          {g.ticket}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-muted">{g.phone}</td>
                      <td className="px-4 py-2.5">{g.bot?.name ?? g.category}</td>
                      <td className="px-4 py-2.5">
                        <Pill tone={STATUS_TONE[g.status]}>{statusLabel(g.status)}</Pill>
                      </td>
                      <td className="px-4 py-2.5">
                        <Stars value={g.rating} />
                      </td>
                      <td className="px-4 py-2.5 text-muted whitespace-nowrap">
                        {g.createdAt.toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
