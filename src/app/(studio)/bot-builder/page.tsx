import TopBar from "@/components/TopBar";
import { prisma } from "@/lib/db";
import { getSession, canEdit } from "@/lib/auth";
import BotList from "./BotList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bot Builder · Sanchar Saathi Bot Studio" };

export default async function BotBuilderPage() {
  const session = await getSession();
  const bots = await prisma.bot.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { blocks: true, sessions: true } } },
  });

  return (
    <>
      <TopBar
        title="Bot Builder"
        subtitle="Design a bot's conversation visually, then publish and share it. No code needed."
      />
      <div className="p-6">
        <BotList
          bots={bots.map((b) => ({
            id: b.id,
            name: b.name,
            description: b.description,
            status: b.status,
            keyword: b.keyword,
            languages: b.languages,
            blocks: b._count.blocks,
            chats: b._count.sessions,
            updatedAt: b.updatedAt.toISOString(),
          }))}
          canEdit={!!session && canEdit(session.role, "bot-builder")}
        />
      </div>
    </>
  );
}
