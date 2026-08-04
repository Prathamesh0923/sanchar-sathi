import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";
import type { Role } from "@/generated/prisma/enums";

type Ctx = { params: Promise<{ id: string }> };
const ROLES: Role[] = ["ADMIN", "BUILDER", "OPERATOR", "VIEWER"];

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireEdit("users");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  const { role } = await request.json();
  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: "Unknown role." }, { status: 400 });
  }

  // Never leave the Studio without an Admin.
  if (role !== "ADMIN") {
    const target = await prisma.user.findUnique({ where: { id } });
    if (target?.role === "ADMIN") {
      const admins = await prisma.user.count({ where: { role: "ADMIN" } });
      if (admins <= 1) {
        return NextResponse.json(
          { error: "This is the last Admin — promote someone else first." },
          { status: 400 },
        );
      }
    }
  }

  const user = await prisma.user.update({ where: { id }, data: { role } });
  return NextResponse.json({ user: { id: user.id, role: user.role } });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requireEdit("users");
  if ("error" in auth) return auth.error;

  const { id } = await ctx.params;
  if (id === auth.session.userId) {
    return NextResponse.json({ error: "You cannot remove your own account." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (target?.role === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: "ADMIN" } });
    if (admins <= 1) {
      return NextResponse.json({ error: "This is the last Admin." }, { status: 400 });
    }
  }

  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
