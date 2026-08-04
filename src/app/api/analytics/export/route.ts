import { prisma } from "@/lib/db";
import { requireSession } from "@/lib/guard";
import { analyticsStats } from "@/lib/stats";

function csvEscape(value: string | number | null) {
  const text = value == null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Section 7 · Export CSV — opens in Excel or Google Sheets. */
export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const [stats, grievances] = await Promise.all([
    analyticsStats(),
    prisma.grievance.findMany({
      orderBy: { createdAt: "desc" },
      include: { bot: { select: { name: true } } },
      take: 1000,
    }),
  ]);

  const lines: string[] = [];

  lines.push("Sanchar Saathi Bot Studio — analytics export");
  lines.push(`Generated,${new Date().toISOString()}`);
  lines.push("");

  lines.push("Summary");
  lines.push("Measure,Value");
  lines.push(`Messages (24h),${stats.messages24h}`);
  lines.push(`Active sessions (24h),${stats.sessions24h}`);
  lines.push(`Average resolution,${csvEscape(stats.avgResolution)}`);
  lines.push(`Unhandled queries,${stats.unhandledCount}`);
  lines.push("");

  lines.push("Requests by module");
  lines.push("Module,Requests");
  for (const row of stats.byModule) lines.push(`${csvEscape(row.label)},${row.value}`);
  lines.push("");

  lines.push("Popular intents");
  lines.push("Bot,Chats");
  for (const row of stats.popularIntents) lines.push(`${csvEscape(row.label)},${row.value}`);
  lines.push("");

  lines.push("Grievances");
  lines.push("Ticket,Phone,Category,Status,Rating,Raised,Resolved");
  for (const g of grievances) {
    lines.push(
      [
        g.ticket,
        g.phone,
        csvEscape(g.bot?.name ?? g.category),
        g.status,
        g.rating ?? "",
        g.createdAt.toISOString(),
        g.resolvedAt?.toISOString() ?? "",
      ].join(","),
    );
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sanchar-saathi-analytics-${date}.csv"`,
    },
  });
}
