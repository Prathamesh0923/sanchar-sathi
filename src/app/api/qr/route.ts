import QRCode from "qrcode";
import { requireSession } from "@/lib/guard";

/** Renders the printable QR code shown on the WhatsApp and sharing screens. */
export async function GET(request: Request) {
  const auth = await requireSession();
  if ("error" in auth) return auth.error;

  const text = new URL(request.url).searchParams.get("text");
  if (!text) return new Response("Missing text", { status: 400 });

  const svg = await QRCode.toString(text, {
    type: "svg",
    margin: 1,
    width: 320,
    color: { dark: "#14304a", light: "#ffffff" },
  });

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
