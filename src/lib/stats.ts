import { prisma } from "@/lib/db";
import { MODULES } from "@/lib/modules";

export function since(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export async function overviewStats() {
  const day = since(24);
  const [publishedBots, messages24h, openGrievances, ratings, moduleRows, statusRows, recent] =
    await Promise.all([
      prisma.bot.count({ where: { status: "PUBLISHED" } }),
      prisma.message.count({ where: { createdAt: { gte: day } } }),
      prisma.grievance.count({ where: { status: { in: ["OPEN", "IN_PROGRESS", "ESCALATED"] } } }),
      prisma.grievance.aggregate({ _avg: { rating: true }, where: { rating: { not: null } } }),
      prisma.moduleRequest.groupBy({ by: ["module"], _count: { _all: true } }),
      prisma.grievance.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.grievance.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { bot: { select: { name: true } } },
      }),
    ]);

  const byModule = MODULES.map((m) => ({
    label: m.name,
    value: moduleRows.find((r) => r.module === m.key)?._count._all ?? 0,
  }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);

  const STATUS_ORDER = ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"] as const;
  const byStatus = STATUS_ORDER.map((status) => ({
    status,
    value: statusRows.find((r) => r.status === status)?._count._all ?? 0,
  }));

  return {
    publishedBots,
    messages24h,
    openGrievances,
    avgRating: ratings._avg.rating ? Number(ratings._avg.rating.toFixed(1)) : null,
    byModule,
    byStatus,
    recent,
  };
}

export async function analyticsStats() {
  const day = since(24);
  const [messages24h, sessions24h, resolved, unhandled, moduleRows, intents] = await Promise.all([
    prisma.message.count({ where: { createdAt: { gte: day } } }),
    prisma.chatSession.count({ where: { startedAt: { gte: day } } }),
    prisma.grievance.findMany({
      where: { resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true },
      take: 500,
    }),
    prisma.unhandledQuery.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    prisma.moduleRequest.groupBy({ by: ["module"], _count: { _all: true } }),
    prisma.chatSession.groupBy({ by: ["botId"], _count: { _all: true } }),
  ]);

  const avgHours = resolved.length
    ? resolved.reduce(
        (sum, g) => sum + (g.resolvedAt!.getTime() - g.createdAt.getTime()) / 3_600_000,
        0,
      ) / resolved.length
    : null;

  const bots = await prisma.bot.findMany({ select: { id: true, name: true } });
  const popularIntents = intents
    .map((row) => ({
      label: bots.find((b) => b.id === row.botId)?.name ?? "Unknown bot",
      value: row._count._all,
    }))
    .sort((a, b) => b.value - a.value);

  const byModule = MODULES.map((m) => ({
    label: m.name,
    value: moduleRows.find((r) => r.module === m.key)?._count._all ?? 0,
  }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);

  return {
    messages24h,
    sessions24h,
    avgResolution: avgHours == null ? "—" : formatHours(avgHours),
    unhandledCount: unhandled.length,
    unhandled,
    byModule,
    popularIntents,
  };
}

export function formatHours(hours: number) {
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 48) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} days`;
}

/** Messages per day for the last 14 days, oldest first. */
export async function messagesPerDay(days = 14) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  const rows = await prisma.message.findMany({
    where: { createdAt: { gte: start } },
    select: { createdAt: true },
  });

  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const row of rows) {
    const key = row.createdAt.toISOString().slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()].map(([day, value]) => ({
    day: new Date(day).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    value,
  }));
}
