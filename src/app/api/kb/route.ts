import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireEdit } from "@/lib/guard";

export async function POST(request: Request) {
  const auth = await requireEdit("knowledge-base");
  if ("error" in auth) return auth.error;

  const { question, answer, module } = await request.json();
  if (!String(question ?? "").trim() || !String(answer ?? "").trim()) {
    return NextResponse.json({ error: "Type both a question and an answer." }, { status: 400 });
  }

  const entry = await prisma.kbEntry.create({
    data: {
      question: String(question).trim(),
      answer: String(answer).trim(),
      module: module ? String(module) : null,
    },
  });
  return NextResponse.json({ entry });
}
