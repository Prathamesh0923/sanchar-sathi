import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSession, canEdit } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import Builder from "./Builder";
import type { Option } from "@/lib/shared";
import { parseOptions } from "@/lib/shared";

export const dynamic = "force-dynamic";

export default async function BotPage({ params }: { params: Promise<{ botId: string }> }) {
  const { botId } = await params;
  const session = await getSession();
  const bot = await prisma.bot.findUnique({
    where: { id: botId },
    include: { blocks: true, edges: true },
  });
  if (!bot) notFound();

  return (
    <>
      <div className="px-6 pt-4">
        <Link href="/bot-builder" className="text-[13px] text-muted hover:text-teal-700">
          ‹ All bots
        </Link>
      </div>
      <Builder
        bot={{
          id: bot.id,
          name: bot.name,
          description: bot.description,
          status: bot.status,
          keyword: bot.keyword,
          languages: bot.languages,
        }}
        blocks={bot.blocks.map((b) => ({
          id: b.id,
          type: b.type,
          label: b.label,
          message: b.message,
          module: b.module,
          options: parseOptions(b.options) as Option[],
          x: b.x,
          y: b.y,
        }))}
        edges={bot.edges.map((e) => ({
          id: e.id,
          fromId: e.fromId,
          toId: e.toId,
          branch: e.branch,
        }))}
        modules={MODULES.map((m) => ({ key: m.key, name: m.name }))}
        canEdit={!!session && canEdit(session.role, "bot-builder")}
        waNumber={process.env.WHATSAPP_NUMBER ?? "+91 1800 110 420"}
      />
    </>
  );
}
