import TopBar from "@/components/TopBar";
import { prisma } from "@/lib/db";
import { getSession, canEdit } from "@/lib/auth";
import Templates from "./Templates";

export const dynamic = "force-dynamic";
export const metadata = { title: "WhatsApp Templates · Sanchar Saathi Bot Studio" };

export default async function TemplatesPage() {
  const session = await getSession();
  const templates = await prisma.waTemplate.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <>
      <TopBar
        title="WhatsApp Templates"
        subtitle="Pre-approved messages the bot may send outside a live chat. WhatsApp requires these to be approved first."
      />
      <div className="p-6">
        <Templates
          templates={templates.map((t) => ({
            id: t.id,
            name: t.name,
            category: t.category,
            language: t.language,
            body: t.body,
            status: t.status,
          }))}
          canEdit={!!session && canEdit(session.role, "templates")}
        />
      </div>
    </>
  );
}
