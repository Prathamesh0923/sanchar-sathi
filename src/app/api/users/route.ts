import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";
import type { Role } from "@/generated/prisma/enums";

const ROLES: Role[] = ["ADMIN", "BUILDER", "OPERATOR", "VIEWER"];

/** Section 8 · Add a staff member (Admins only). */
export async function POST(request: Request) {
  const auth = await requireEdit("users");
  if ("error" in auth) return auth.error;

  const { name, email, role, password } = await request.json();
  const cleanEmail = String(email ?? "").trim().toLowerCase();

  if (!String(name ?? "").trim() || !cleanEmail) {
    return NextResponse.json({ error: "Enter a name and an email." }, { status: 400 });
  }
  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: "Choose a role." }, { status: 400 });
  }
  if (String(password ?? "").length < 6) {
    return NextResponse.json(
      { error: "The temporary password must be at least 6 characters." },
      { status: 400 },
    );
  }

  const clash = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (clash) {
    return NextResponse.json({ error: "Someone already uses that email." }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      name: String(name).trim(),
      email: cleanEmail,
      role,
      passwordHash: await bcrypt.hash(String(password), 10),
      mustReset: true,
    },
  });

  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
}
