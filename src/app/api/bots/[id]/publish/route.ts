import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";

type Ctx = { params: Promise<{ id: string }> };

/** 10.7 · Publish & share — the bot joins the shared number. */
export async function POST(request: Request, ctx: Ctx) {
  const auth = await requireEdit("bot-builder");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const { publish } = await request.json().catch(() => ({ publish: true }));

  const bot = await prisma.bot.findUnique({ where: { id }, include: { blocks: true } });
  if (!bot) return NextResponse.json({ error: "Bot not found." }, { status: 404 });

  if (publish !== false) {
    if (!bot.blocks.some((b) => b.type === "START")) {
      return NextResponse.json(
        { error: "Add a Start block before publishing — that is where every chat begins." },
        { status: 400 },
      );
    }
    if (!bot.keyword) {
      return NextResponse.json(
        {
          error:
            "Set a trigger keyword in Settings & sharing first — it is how the shared number routes a message to this bot.",
        },
        { status: 400 },
      );
    }
  }

  const updated = await prisma.bot.update({
    where: { id },
    data: { status: publish === false ? "DRAFT" : "PUBLISHED" },
  });
  return NextResponse.json({ bot: updated });
}
