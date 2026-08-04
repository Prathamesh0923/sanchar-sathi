import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import Sidebar from "@/components/Sidebar";

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/signin");

  return (
    <div className="flex min-h-screen">
      <Sidebar session={session} />
      <div className="flex-1 min-w-0 flex flex-col">{children}</div>
    </div>
  );
}
