import TopBar from "@/components/TopBar";
import { Card, CardHeader, StatTile } from "@/components/ui";
import { BarList, Sparkline } from "@/components/charts";
import { analyticsStats, messagesPerDay } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics · Sanchar Saathi Bot Studio" };

export default async function AnalyticsPage() {
  const [s, perDay] = await Promise.all([analyticsStats(), messagesPerDay()]);

  return (
    <>
      <TopBar
        title="Analytics"
        subtitle="How the service is performing, in easy-to-read numbers and charts."
        actions={
          <a
            href="/api/analytics/export"
            className="rounded-lg border border-navy-800 text-navy-800 px-3 py-1.5 text-[13px] font-semibold hover:bg-navy-800 hover:text-white transition"
          >
            Export CSV
          </a>
        }
      />

      <div className="p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Messages (24h)" value={s.messages24h} hint="Total in the last day" />
          <StatTile
            label="Active sessions (24h)"
            value={s.sessions24h}
            hint="Separate chats that took place"
          />
          <StatTile
            label="Avg. resolution"
            value={s.avgResolution}
            hint="Typical time to resolve a request"
          />
          <StatTile
            label="Unhandled queries"
            value={s.unhandledCount}
            hint="Questions the bot couldn't answer"
          />
        </div>

        <Card>
          <CardHeader title="Messages per day" hint="The last 14 days" />
          <Sparkline points={perDay} />
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Requests by module" hint="Which services are most in demand" />
            <div className="p-4">
              <BarList data={s.byModule} empty="No module requests yet." />
            </div>
          </Card>

          <Card>
            <CardHeader title="Popular intents" hint="What citizens ask for most" />
            <div className="p-4">
              <BarList data={s.popularIntents} empty="No chats yet." />
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Unhandled queries"
            hint="Worth reviewing — each one is a candidate for the Knowledge Base"
          />
          {s.unhandled.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted">
              Nothing unhandled. The bot understood every message so far.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {s.unhandled.map((q) => (
                <li key={q.id} className="px-4 py-2.5 text-[13px] flex gap-3">
                  <span className="flex-1 min-w-0">“{q.text}”</span>
                  <span className="text-muted whitespace-nowrap">
                    {q.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
