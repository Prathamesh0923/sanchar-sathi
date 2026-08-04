import TopBar from "@/components/TopBar";
import { Note } from "@/components/ui";
import { MODULES } from "@/lib/modules";
import { prisma } from "@/lib/db";
import ModuleCard from "./ModuleCard";
import { getSession } from "@/lib/auth";
import { canEdit } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Service Modules · Sanchar Saathi Bot Studio" };

export default async function ModulesPage() {
  const session = await getSession();
  const counts = await prisma.moduleRequest.groupBy({
    by: ["module"],
    _count: { _all: true },
  });

  return (
    <>
      <TopBar
        title="Service Modules"
        subtitle="The seven ready-made government services. You don't build these — you test them and switch them on inside a flow."
      />

      <div className="p-6 space-y-5">
        <Note title="Why testing matters">
          Testing confirms a service behaves correctly before real citizens rely on it — without
          touching any real citizen&apos;s data. Details you type are forwarded to the government
          API and are not retained; only the module, a reference number and a status are stored.
        </Note>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {MODULES.map((m) => (
            <ModuleCard
              key={m.key}
              module={{
                key: m.key,
                name: m.name,
                tagline: m.tagline,
                what: m.what,
                kind: m.kind,
                fields: m.fields,
              }}
              requests={counts.find((c) => c.module === m.key)?._count._all ?? 0}
              canTest={!!session && canEdit(session.role, "modules")}
            />
          ))}
        </div>
      </div>
    </>
  );
}
