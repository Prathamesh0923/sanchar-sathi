import TopBar from "@/components/TopBar";
import { prisma } from "@/lib/db";
import { getSession, canEdit } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import KnowledgeBase from "./KnowledgeBase";

export const dynamic = "force-dynamic";
export const metadata = { title: "Knowledge Base · Sanchar Saathi Bot Studio" };

export default async function KnowledgeBasePage() {
  const session = await getSession();
  const entries = await prisma.kbEntry.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <>
      <TopBar
        title="Knowledge Base"
        subtitle="The list of ready answers the bot gives to common questions. Keep it current so citizens get instant, correct replies."
      />
      <div className="p-6">
        <KnowledgeBase
          entries={entries.map((e) => ({
            id: e.id,
            question: e.question,
            answer: e.answer,
            module: e.module,
          }))}
          modules={MODULES.map((m) => ({ key: m.key, name: m.name }))}
          canEdit={!!session && canEdit(session.role, "knowledge-base")}
        />
      </div>
    </>
  );
}
