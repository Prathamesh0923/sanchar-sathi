import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit, requireSession } from "@/lib/guard";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const bot = await prisma.bot.findUnique({
    where: { id },
    include: { blocks: true, edges: true },
  });
  if (!bot) return NextResponse.json({ error: "Bot not found." }, { status: 404 });
  return NextResponse.json({ bot });
}

/** 10.5 · Languages & the routing keyword */
export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireEdit("bot-builder");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const body = await request.json();
  const keyword = body.keyword ? String(body.keyword).trim().toLowerCase() : null;

  if (keyword) {
    const clash = await prisma.bot.findFirst({ where: { keyword, NOT: { id } } });
    if (clash) {
      return NextResponse.json(
        { error: `“${keyword}” is already the keyword for ${clash.name}.` },
        { status: 409 },
      );
    }
  }

  const languages: string[] = Array.isArray(body.languages) ? body.languages : [];
  if (body.languages && languages.length === 0) {
    return NextResponse.json({ error: "Switch on at least one language." }, { status: 400 });
  }

  const bot = await prisma.bot.update({
    where: { id },
    data: {
      name: body.name != null ? String(body.name).trim() : undefined,
      description: body.description != null ? String(body.description) : undefined,
      keyword,
      languages: body.languages ? languages : undefined,
    },
  });
  return NextResponse.json({ bot });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requireEdit("bot-builder");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  await prisma.bot.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
