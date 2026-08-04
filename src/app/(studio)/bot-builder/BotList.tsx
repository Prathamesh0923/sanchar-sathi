"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pill, STATUS_TONE, statusLabel } from "@/components/ui";
import { LANGUAGES } from "@/lib/shared";

type BotRow = {
  id: string;
  name: string;
  description: string;
  status: string;
  keyword: string | null;
  languages: string[];
  blocks: number;
  chats: number;
  updatedAt: string;
};

export default function BotList({ bots, canEdit }: { bots: BotRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/bots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not create the bot.");
    router.push(`/bot-builder/${data.bot.id}`);
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <p className="text-[13px] text-muted">
          {bots.length} bot{bots.length === 1 ? "" : "s"} · all of them sit behind the one official
          number
        </p>
        {canEdit && (
          <button
            onClick={() => setCreating((c) => !c)}
            className="ml-auto rounded-lg bg-teal-600 text-white px-3.5 py-2 text-[13px] font-semibold hover:bg-teal-700"
          >
            {creating ? "Cancel" : "New bot"}
          </button>
        )}
      </div>

      {creating && (
        <form
          onSubmit={create}
          className="bg-white border border-line rounded-xl p-4 grid gap-3 sm:grid-cols-[1fr_1.5fr_auto] items-end"
        >
          <label className="block">
            <span className="text-[12px] font-medium">Name</span>
            <input
              autoFocus
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Block Lost/Stolen Phone"
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium">Short description</span>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Files a CEIR request to block a lost handset"
              className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-[13px] outline-none focus:border-teal-600"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-navy-800 text-white px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
          >
            {busy ? "Creating…" : "Create bot"}
          </button>
          {error && <p className="sm:col-span-3 text-[13px] text-[#a52f40]">{error}</p>}
        </form>
      )}

      {bots.length === 0 ? (
        <div className="bg-white border border-line rounded-xl px-4 py-12 text-center">
          <p className="font-medium">No bots yet</p>
          <p className="text-[13px] text-muted mt-1">
            Click <strong>New bot</strong>, give it a name, then open it to start dragging blocks.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {bots.map((bot) => (
            <Link
              key={bot.id}
              href={`/bot-builder/${bot.id}`}
              className="bg-white border border-line rounded-xl p-4 hover:border-teal-500 hover:shadow-sm transition flex flex-col"
            >
              <div className="flex items-start gap-2">
                <h3 className="font-semibold text-navy-900 leading-snug">{bot.name}</h3>
                <span className="ml-auto shrink-0">
                  <Pill tone={STATUS_TONE[bot.status]}>{statusLabel(bot.status)}</Pill>
                </span>
              </div>
              <p className="text-[13px] text-muted mt-1 flex-1">
                {bot.description || "No description yet."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {bot.keyword ? (
                  <code className="rounded bg-paper border border-line px-1.5 py-0.5 text-[11px] text-teal-700">
                    {bot.keyword}
                  </code>
                ) : (
                  <span className="text-[11px] text-[#9a5c11]">no keyword yet</span>
                )}
                {bot.languages.map((code) => (
                  <span key={code} className="text-[11px] text-muted">
                    {LANGUAGES[code]?.split(" ")[0] ?? code}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-muted mt-2">
                {bot.blocks} blocks · {bot.chats} chats
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
