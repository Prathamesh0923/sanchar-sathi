"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pill } from "@/components/ui";

type Entry = { id: string; question: string; answer: string; module: string | null };

export default function KnowledgeBase({
  entries,
  modules,
  canEdit,
}: {
  entries: Entry[];
  modules: { key: string; name: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ question: "", answer: "", module: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = entries.filter((e) =>
    `${e.question} ${e.answer}`.toLowerCase().includes(search.toLowerCase()),
  );

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/kb", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not save.");
    setForm({ question: "", answer: "", module: "" });
    setAdding(false);
    router.refresh();
  }

  async function remove(id: string) {
    await fetch(`/api/kb/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions"
          className="w-72 rounded-lg border border-line bg-white px-3 py-2 text-[13px] outline-none focus:border-teal-600"
        />
        <p className="text-[13px] text-muted">
          {filtered.length} of {entries.length} answers
        </p>
        {canEdit && (
          <button
            onClick={() => setAdding((a) => !a)}
            className="ml-auto rounded-lg bg-teal-600 text-white px-3.5 py-2 text-[13px] font-semibold hover:bg-teal-700"
          >
            {adding ? "Cancel" : "Add Q&A"}
          </button>
        )}
      </div>

      {adding && (
        <form onSubmit={save} className="bg-white border border-line rounded-xl p-4 space-y-3">
          <label className="block text-[13px]">
            <span className="text-[12px] font-medium">Related module (optional)</span>
            <select
              value={form.module}
              onChange={(e) => setForm({ ...form, module: e.target.value })}
              className="mt-1 w-full max-w-sm rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
            >
              <option value="">None</option>
              {modules.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[13px]">
            <span className="text-[12px] font-medium">Question</span>
            <input
              required
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="How long does blocking take?"
              className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
            />
          </label>
          <label className="block text-[13px]">
            <span className="text-[12px] font-medium">Answer</span>
            <textarea
              required
              rows={3}
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600 resize-y"
            />
          </label>
          {error && <p className="text-[13px] text-[#a52f40]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-navy-800 text-white px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save Q&A"}
          </button>
        </form>
      )}

      <div className="bg-white border border-line rounded-xl divide-y divide-line">
        {filtered.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted">
            No answers yet. Add the questions citizens ask most.
          </p>
        ) : (
          filtered.map((entry) => {
            const moduleName = modules.find((m) => m.key === entry.module)?.name;
            return (
              <div key={entry.id}>
                <button
                  onClick={() => setOpen(open === entry.id ? null : entry.id)}
                  className="w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-paper"
                >
                  <span className="text-[14px] font-medium flex-1 min-w-0">{entry.question}</span>
                  {moduleName && <Pill tone="teal">{moduleName}</Pill>}
                  <span className="text-muted text-xs">{open === entry.id ? "▲" : "▼"}</span>
                </button>
                {open === entry.id && (
                  <div className="px-4 pb-4 -mt-1">
                    <p className="text-[13px] text-ink/85 whitespace-pre-line leading-relaxed">
                      {entry.answer}
                    </p>
                    {canEdit && (
                      <button
                        onClick={() => remove(entry.id)}
                        className="mt-3 rounded-lg border border-[#d1495b] text-[#a52f40] px-3 py-1.5 text-[12px] font-semibold hover:bg-[#d1495b] hover:text-white"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
