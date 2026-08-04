"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pill, Note, STATUS_TONE, statusLabel } from "@/components/ui";
import { LANGUAGES } from "@/lib/shared";

type Template = {
  id: string;
  name: string;
  category: string;
  language: string;
  body: string;
  status: string;
};

const CATEGORIES = ["UTILITY", "AUTHENTICATION", "MARKETING"];

export default function Templates({
  templates,
  canEdit,
}: {
  templates: Template[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category: "UTILITY",
    language: "en",
    body: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not create the template.");
    setForm({ name: "", category: "UTILITY", language: "en", body: "" });
    setCreating(false);
    router.refresh();
  }

  async function setStatus(id: string, status: string) {
    await fetch(`/api/templates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    router.refresh();
  }

  async function remove(id: string) {
    await fetch(`/api/templates/${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <p className="text-[13px] text-muted">{templates.length} templates</p>
        {canEdit && (
          <button
            onClick={() => setCreating((c) => !c)}
            className="ml-auto rounded-lg bg-teal-600 text-white px-3.5 py-2 text-[13px] font-semibold hover:bg-teal-700"
          >
            {creating ? "Cancel" : "New template"}
          </button>
        )}
      </div>

      {creating && (
        <form onSubmit={create} className="bg-white border border-line rounded-xl p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="grievance_update"
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              />
            </label>
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0) + c.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Language</span>
              <select
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              >
                {Object.entries(LANGUAGES).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-[13px]">
            <span className="text-[12px] font-medium">Body</span>
            <textarea
              required
              rows={3}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Namaste {{1}}, your grievance {{2}} has been updated."
              className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600 resize-y font-mono text-[13px]"
            />
            <span className="text-[11px] text-muted">
              Use {"{{1}}"}, {"{{2}}"} where a name or number should be filled in.
            </span>
          </label>
          {error && <p className="text-[13px] text-[#a52f40]">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-navy-800 text-white px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
          >
            {busy ? "Creating…" : "Create template"}
          </button>
        </form>
      )}

      <Note title="What the statuses mean">
        <strong>Draft</strong> = not yet sent · <strong>Submitted</strong> = awaiting review ·{" "}
        <strong>Approved</strong> = ready to use · <strong>Rejected</strong> = needs changes and
        resubmission.
      </Note>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {templates.length === 0 ? (
          <p className="md:col-span-2 xl:col-span-3 bg-white border border-line rounded-xl px-4 py-12 text-center text-sm text-muted">
            No templates yet.
          </p>
        ) : (
          templates.map((t) => (
            <div key={t.id} className="bg-white border border-line rounded-xl p-4 flex flex-col">
              <div className="flex items-start gap-2">
                <code className="text-[13px] font-semibold text-navy-900">{t.name}</code>
                <span className="ml-auto">
                  <Pill tone={STATUS_TONE[t.status]}>{statusLabel(t.status)}</Pill>
                </span>
              </div>
              <p className="text-[11px] text-muted mt-1">
                {t.category.toLowerCase()} · {LANGUAGES[t.language] ?? t.language}
              </p>
              <p className="text-[13px] mt-3 flex-1 whitespace-pre-line bg-paper border border-line rounded-lg p-2.5 font-mono">
                {t.body}
              </p>

              {canEdit && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {t.status === "DRAFT" && (
                    <button
                      onClick={() => setStatus(t.id, "SUBMITTED")}
                      className="rounded-lg bg-teal-600 text-white px-3 py-1.5 text-[12px] font-semibold hover:bg-teal-700"
                    >
                      Submit for approval
                    </button>
                  )}
                  {t.status === "SUBMITTED" && (
                    <>
                      <button
                        onClick={() => setStatus(t.id, "APPROVED")}
                        className="rounded-lg bg-[#1f8a5b] text-white px-3 py-1.5 text-[12px] font-semibold"
                      >
                        Mark approved
                      </button>
                      <button
                        onClick={() => setStatus(t.id, "REJECTED")}
                        className="rounded-lg border border-line px-3 py-1.5 text-[12px] font-semibold hover:border-[#d1495b]"
                      >
                        Mark rejected
                      </button>
                    </>
                  )}
                  {t.status === "REJECTED" && (
                    <button
                      onClick={() => setStatus(t.id, "DRAFT")}
                      className="rounded-lg border border-line px-3 py-1.5 text-[12px] font-semibold hover:border-teal-500"
                    >
                      Back to draft
                    </button>
                  )}
                  <button
                    onClick={() => remove(t.id)}
                    className="ml-auto text-[12px] text-muted hover:text-[#a52f40]"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
