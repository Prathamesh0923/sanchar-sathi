import { NextResponse } from "next/server";
import { startChat, routeKeyword } from "@/lib/flow";
import { requireSession } from "@/lib/guard";

/**
 * Starts a chat. Either directly with `botId` (Preview), or by keyword the way
 * the shared official number routes a citizen's first message (Section 9).
 */
export async function POST(request: Request) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const { botId, keyword, channel, phone } = await request.json();

  if (botId) {
    const chat = await startChat(String(botId), channel ?? "preview", phone);
    return NextResponse.json(chat);
  }

  if (keyword) {
    const { matched, published } = await routeKeyword(String(keyword));
    if (matched) {
      const chat = await startChat(matched.id, channel ?? "whatsapp", phone);
      return NextResponse.json({ ...chat, bot: { id: matched.id, name: matched.name } });
    }
    // Nothing matched: the citizen gets a numbered menu of the published bots.
    return NextResponse.json({
      sessionId: null,
      menu: published.map((b) => ({ id: b.id, name: b.name, keyword: b.keyword })),
      replies: published.length
        ? [
            {
              text: `Namaste! How can we help?\n${published
                .map((b, i) => `${i + 1}. ${b.name}`)
                .join("\n")}\nReply with a number.`,
            },
          ]
        : [{ text: "No bots are published yet." }],
      done: false,
    });
  }

  return NextResponse.json({ error: "Provide a botId or a keyword." }, { status: 400 });
}
