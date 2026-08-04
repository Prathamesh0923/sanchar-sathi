import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";
import type { BlockType } from "@/generated/prisma/enums";

type Ctx = { params: Promise<{ id: string }> };

const TYPES: BlockType[] = [
  "START",
  "ASK_LANGUAGE",
  "MESSAGE",
  "QUESTION",
  "MENU",
  "MODULE",
  "CONDITION",
  "HANDOVER",
  "END",
];

/** 10.4 · Save flow — replaces the whole canvas in one transaction. */
export async function PUT(request: Request, ctx: Ctx) {
  const auth = await requireEdit("bot-builder");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const body = await request.json();
  const rawBlocks = Array.isArray(body.blocks) ? body.blocks : [];
  const rawEdges = Array.isArray(body.edges) ? body.edges : [];

  const blocks = rawBlocks
    .filter((b: { type: BlockType }) => TYPES.includes(b.type))
    .map((b: Record<string, unknown>) => ({
      id: String(b.id),
      botId: id,
      type: b.type as BlockType,
      label: String(b.label ?? ""),
      message: String(b.message ?? ""),
      module: b.module ? String(b.module) : null,
      options: Array.isArray(b.options) ? b.options : [],
      x: Math.round(Number(b.x) || 0),
      y: Math.round(Number(b.y) || 0),
    }));

  const ids = new Set(blocks.map((b: { id: string }) => b.id));
  const edges = rawEdges
    .filter(
      (e: { fromId: string; toId: string }) =>
        ids.has(String(e.fromId)) && ids.has(String(e.toId)) && e.fromId !== e.toId,
    )
    .map((e: Record<string, unknown>) => ({
      id: String(e.id),
      botId: id,
      fromId: String(e.fromId),
      toId: String(e.toId),
      branch: e.branch ? String(e.branch) : null,
    }));

  await prisma.$transaction([
    prisma.edge.deleteMany({ where: { botId: id } }),
    prisma.block.deleteMany({ where: { botId: id } }),
    prisma.block.createMany({ data: blocks }),
    prisma.edge.createMany({ data: edges }),
    prisma.bot.update({ where: { id }, data: { updatedAt: new Date() } }),
  ]);

  return NextResponse.json({ ok: true, blocks: blocks.length, edges: edges.length });
}
