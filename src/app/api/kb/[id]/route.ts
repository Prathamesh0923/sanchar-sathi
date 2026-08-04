import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireEdit("knowledge-base");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  await prisma.kbEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
