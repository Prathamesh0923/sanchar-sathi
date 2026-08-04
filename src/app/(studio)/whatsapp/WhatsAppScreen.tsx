"use client";

import { useState } from "react";
import { Card, CardHeader, Pill } from "@/components/ui";
import { LANGUAGES } from "@/lib/shared";
import Simulator from "@/components/Simulator";

type Bot = { id: string; name: string; keyword: string | null; languages: string[] };

export default function WhatsAppScreen({
  number,
  live,
  bots,
}: {
  number: string;
  live: boolean;
  bots: Bot[];
}) {
  const [qrFor, setQrFor] = useState<Bot | null>(null);
  const [testing, setTesting] = useState<Bot | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const link = (bot: Bot) =>
    `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(bot.keyword ?? "")}`;

  return (
    <>
      <Card>
        <CardHeader title="The shared official number" />
        <div className="p-4 flex flex-wrap items-center gap-4">
          <p className="text-2xl font-bold text-navy-900 tabular-nums">{number}</p>
          <Pill tone={live ? "green" : "amber"}>{live ? "Live" : "Dry-run (simulator only)"}</Pill>
          <p className="text-[13px] text-muted flex-1 min-w-[16rem]">
            Every published bot sits behind this one number. A citizen who types a keyword — or taps
            a keyword link — lands in that bot; anyone who just says “Hi” gets a menu of the
            published bots and picks one.
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Published bots on this number"
          hint={`${bots.length} bot${bots.length === 1 ? "" : "s"} · routing is checked in this order`}
        />
        {bots.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted">
            No bots are published yet. Publish one from the Bot Builder and it will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-muted border-b border-line bg-paper/60">
                  <th className="font-medium px-4 py-2.5">Bot</th>
                  <th className="font-medium px-4 py-2.5">Keyword</th>
                  <th className="font-medium px-4 py-2.5">Languages</th>
                  <th className="font-medium px-4 py-2.5">wa.me link</th>
                  <th className="font-medium px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {bots.map((bot) => (
                  <tr key={bot.id} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-2.5 font-medium">{bot.name}</td>
                    <td className="px-4 py-2.5">
                      <code className="rounded bg-paper border border-line px-1.5 py-0.5 text-[12px] text-teal-700">
                        {bot.keyword}
                      </code>
                    </td>
                    <td className="px-4 py-2.5 text-muted">
                      {bot.languages.map((c) => LANGUAGES[c]?.split(" ")[0] ?? c).join(", ")}
                    </td>
                    <td className="px-4 py-2.5">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(link(bot));
                          setCopied(bot.id);
                          setTimeout(() => setCopied(null), 1600);
                        }}
                        className="text-teal-700 hover:underline max-w-[15rem] truncate block text-left"
                        title={link(bot)}
                      >
                        {copied === bot.id ? "Copied ✓" : link(bot)}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => setQrFor(bot)}
                        className="rounded-lg border border-line px-2.5 py-1 text-[12px] font-semibold hover:border-teal-500"
                      >
                        QR
                      </button>
                      <button
                        onClick={() => setTesting(bot)}
                        className="ml-1.5 rounded-lg border border-navy-800 text-navy-800 px-2.5 py-1 text-[12px] font-semibold hover:bg-navy-800 hover:text-white"
                      >
                        Test
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader title="How routing works" />
        <ol className="px-4 py-3 space-y-1.5 text-[13px] list-decimal list-inside text-ink/85">
          <li>A citizen messages the single number.</li>
          <li>The backend checks the message against each published bot&apos;s keyword.</li>
          <li>
            If it matches, that bot handles the chat; if nothing matches, the citizen gets a
            numbered menu and picks one.
          </li>
        </ol>
      </Card>

      {qrFor && (
        <div
          className="fixed inset-0 z-40 bg-navy-900/40 grid place-items-center p-4"
          onClick={() => setQrFor(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-line p-5 text-center max-w-xs"
          >
            <p className="font-semibold text-navy-900">{qrFor.name}</p>
            <p className="text-[12px] text-muted mb-3">
              Print this on posters and pamphlets — scanning it opens the chat with{" "}
              <code>{qrFor.keyword}</code> ready to send.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/qr?text=${encodeURIComponent(link(qrFor))}`}
              alt={`QR code for the ${qrFor.name} bot`}
              className="w-56 h-56 mx-auto border border-line rounded-lg p-2"
            />
            <button
              onClick={() => setQrFor(null)}
              className="mt-4 rounded-lg bg-navy-800 text-white px-4 py-2 text-[13px] font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {testing && (
        <Simulator botId={testing.id} botName={testing.name} onClose={() => setTesting(null)} />
      )}
    </>
  );
}
