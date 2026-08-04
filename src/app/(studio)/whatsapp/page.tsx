import TopBar from "@/components/TopBar";
import { Note } from "@/components/ui";
import { prisma } from "@/lib/db";
import WhatsAppScreen from "./WhatsAppScreen";

export const dynamic = "force-dynamic";
export const metadata = { title: "WhatsApp · Sanchar Saathi Bot Studio" };

export default async function WhatsAppPage() {
  const bots = await prisma.bot.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { name: "asc" },
  });

  const number = process.env.WHATSAPP_NUMBER ?? "+91 1800 110 420";
  const live = (process.env.WHATSAPP_MODE ?? "dry-run").toLowerCase() === "live";

  return (
    <>
      <TopBar
        title="WhatsApp"
        subtitle="One official number sits behind all your bots. This screen shows the number, each bot's keyword, and its shareable link and QR code."
      />
      <div className="p-6 space-y-5">
        <WhatsAppScreen
          number={number}
          live={live}
          bots={bots.map((b) => ({
            id: b.id,
            name: b.name,
            keyword: b.keyword,
            languages: b.languages,
          }))}
        />

        <Note title="Setting the number" tone={live ? "teal" : "amber"}>
          The shared number comes from the backend setting <code>WHATSAPP_NUMBER</code>. It is
          currently in <strong>{live ? "Live" : "Dry-run"}</strong> mode
          {live
            ? " — messages flow through the connected BSP."
            : " — everything is fully testable using the built-in preview. To reach real citizens, connect a real WhatsApp Business number via a BSP and set WHATSAPP_MODE=live."}
        </Note>
      </div>
    </>
  );
}
