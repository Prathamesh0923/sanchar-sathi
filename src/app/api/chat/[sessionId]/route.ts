import { NextResponse } from "next/server";
import { sendMessage } from "@/lib/flow";
import { requireSession } from "@/lib/guard";

type Ctx = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { sessionId } = await ctx.params;
  const { text } = await request.json();
  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "Type a message." }, { status: 400 });
  }

  try {
    const result = await sendMessage(sessionId, text);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not send that message." },
      { status: 400 },
    );
  }
}
