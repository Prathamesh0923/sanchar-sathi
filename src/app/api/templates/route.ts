import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";

export async function POST(request: Request) {
  const auth = await requireEdit("templates");
  if ("error" in auth) return auth.error;

  const { name, category, language, body } = await request.json();
  const cleanName = String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

  if (!cleanName || !String(body ?? "").trim()) {
    return NextResponse.json({ error: "A template needs a name and a body." }, { status: 400 });
  }

  const clash = await prisma.waTemplate.findUnique({ where: { name: cleanName } });
  if (clash) {
    return NextResponse.json({ error: `A template named ${cleanName} already exists.` }, { status: 409 });
  }

  // A new template always starts as a Draft.
  const template = await prisma.waTemplate.create({
    data: {
      name: cleanName,
      category: String(category ?? "UTILITY"),
      language: String(language ?? "en"),
      body: String(body).trim(),
    },
  });
  return NextResponse.json({ template });
}
