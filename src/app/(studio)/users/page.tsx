import { redirect } from "next/navigation";
import TopBar from "@/components/TopBar";
import { prisma } from "@/lib/db";
import { getSession, canSee } from "@/lib/auth";
import Users from "./Users";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users & Access · Sanchar Saathi Bot Studio" };

export default async function UsersPage() {
  const session = await getSession();
  if (!session || !canSee(session.role, "users")) redirect("/overview");

  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <>
      <TopBar
        title="Users & Access"
        subtitle="Admins only. Controls who can log in and what each person may do. Give each person the narrowest role that fits their job."
      />
      <div className="p-6">
        <Users
          users={users.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            mustReset: u.mustReset,
            createdAt: u.createdAt.toISOString(),
          }))}
          currentUserId={session.userId}
        />
      </div>
    </>
  );
}
