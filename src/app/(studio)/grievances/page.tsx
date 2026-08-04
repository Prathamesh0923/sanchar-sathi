import TopBar from "@/components/TopBar";
import { prisma } from "@/lib/db";
import { getSession, canEdit } from "@/lib/auth";
import GrievanceWorklist from "./GrievanceWorklist";
import type { GrievanceStatus } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";
export const metadata = { title: "Grievances · Sanchar Saathi Bot Studio" };

const STATUSES = ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"];

export default async function GrievancesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  const session = await getSession();
  const activeStatus = status && STATUSES.includes(status) ? (status as GrievanceStatus) : null;
  const query = q?.trim() ?? "";

  const grievances = await prisma.grievance.findMany({
    where: {
      status: activeStatus ?? undefined,
      ...(query
        ? {
            OR: [
              { ticket: { contains: query, mode: "insensitive" as const } },
              { phone: { contains: query, mode: "insensitive" as const } },
              { description: { contains: query, mode: "insensitive" as const } },
              { category: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { bot: { select: { name: true } } },
  });

  const counts = await prisma.grievance.groupBy({ by: ["status"], _count: { _all: true } });

  return (
    <>
      <TopBar
        title="Grievances"
        subtitle="Your worklist for citizen complaints. Filter, open, update, and escalate."
      />
      <div className="p-6">
        <GrievanceWorklist
          grievances={grievances.map((g) => ({
            id: g.id,
            ticket: g.ticket,
            phone: g.phone,
            category: g.bot?.name ?? g.category,
            description: g.description,
            status: g.status,
            rating: g.rating,
            context: (g.context as Record<string, string>) ?? {},
            createdAt: g.createdAt.toISOString(),
          }))}
          counts={Object.fromEntries(counts.map((c) => [c.status, c._count._all]))}
          activeStatus={activeStatus}
          query={query}
          canEdit={!!session && canEdit(session.role, "grievances")}
        />
      </div>
    </>
  );
}
