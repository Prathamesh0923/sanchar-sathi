import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";
import type { GrievanceStatus } from "@/generated/prisma/enums";

type Ctx = { params: Promise<{ id: string }> };

const STATUSES: GrievanceStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "ESCALATED",
  "RESOLVED",
  "CLOSED",
];

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireEdit("grievances");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const body = await request.json();

  const status: GrievanceStatus | undefined = STATUSES.includes(body.status)
    ? body.status
    : undefined;
  const rating =
    body.rating != null && Number(body.rating) >= 1 && Number(body.rating) <= 5
      ? Number(body.rating)
      : undefined;

  if (!status && rating == null) {
    return NextResponse.json({ error: "Nothing to change." }, { status: 400 });
  }

  const grievance = await prisma.grievance.update({
    where: { id },
    data: {
      status,
      rating,
      // Stamp the resolution time the first time it reaches Resolved.
      resolvedAt: status === "RESOLVED" ? new Date() : undefined,
    },
  });

  return NextResponse.json({ grievance });
}
