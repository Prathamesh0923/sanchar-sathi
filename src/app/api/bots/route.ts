import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit, requireSession } from "@/lib/guard";

export async function GET() {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const bots = await prisma.bot.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { blocks: true, sessions: true } } },
  });
  return NextResponse.json({ bots });
}

/** 10.1 · Create a bot */
export async function POST(request: Request) {
  const auth = await requireEdit("bot-builder");
  if ("error" in auth) return auth.error;

  const { name, description } = await request.json();
  if (!name || !String(name).trim()) {
    return NextResponse.json({ error: "Give the bot a name." }, { status: 400 });
  }

  const bot = await prisma.bot.create({
    data: {
      name: String(name).trim(),
      description: String(description ?? "").trim(),
      languages: ["en", "hi"],
      // Every new bot starts with a Start block, as the palette expects.
      blocks: {
        create: [
          { type: "START", label: "Start", message: "Conversation start", x: 60, y: 120 },
        ],
      },
    },
  });
  return NextResponse.json({ bot });
}
