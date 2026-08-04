import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";
import type { TemplateStatus } from "@/generated/prisma/enums";

type Ctx = { params: Promise<{ id: string }> };

const ALLOWED: TemplateStatus[] = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"];

/** Draft → Submitted → Approved / Rejected (Section 6). */
export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireEdit("templates");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const { status } = await request.json();
  if (!ALLOWED.includes(status)) {
    return NextResponse.json({ error: "Unknown status." }, { status: 400 });
  }

  const template = await prisma.waTemplate.update({
    where: { id },
    data: { status },
  });
  return NextResponse.json({ template });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requireEdit("templates");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  await prisma.waTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
