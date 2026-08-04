"use client";

import { useState } from "react";
import { Pill } from "@/components/ui";

type Field = { key: string; label: string; placeholder?: string; sensitive?: boolean };

export default function ModuleCard({
  module,
  requests,
  canTest,
}: {
  module: { key: string; name: string; tagline: string; what: string; kind: string; fields: Field[] };
  requests: number;
  canTest: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    const res = await fetch("/api/modules/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ module: module.key, input: values }),
    });
    const data = await res.json();
    if (res.ok) setResult(data.message);
    else setError(data.error ?? "Could not run the test.");
    setBusy(false);
  }

  return (
    <div className="bg-white border border-line rounded-xl p-4 flex flex-col">
      <div className="flex items-start gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-navy-900 text-[15px] leading-snug">{module.name}</h3>
          <p className="text-[13px] text-muted mt-0.5">{module.tagline}</p>
        </div>
        <div className="ml-auto shrink-0">
          <Pill tone={module.kind === "action" ? "navy" : "teal"}>
            {module.kind === "action" ? "Action" : "Lookup"}
          </Pill>
        </div>
      </div>

      <p className="text-[13px] text-ink/80 mt-3 leading-relaxed flex-1">{module.what}</p>

      <p className="text-[11px] text-muted mt-3">
        Needs: {module.fields.map((f) => f.label).join(", ")} · {requests} request
        {requests === 1 ? "" : "s"} so far
      </p>

      {canTest && (
        <button
          onClick={() => setOpen((o) => !o)}
          className="mt-3 self-start rounded-lg border border-teal-600 text-teal-700 px-3 py-1.5 text-[13px] font-semibold hover:bg-teal-600 hover:text-white transition"
        >
          {open ? "Close" : "Test module"}
        </button>
      )}

      {open && (
        <form onSubmit={submit} className="mt-3 border-t border-line pt-3 space-y-2.5">
          {module.fields.map((f) => (
            <label key={f.key} className="block">
              <span className="text-[12px] font-medium text-ink">
                {f.label}
                {f.sensitive && <span className="text-muted font-normal"> · not stored</span>}
              </span>
              <input
                value={values[f.key] ?? ""}
                placeholder={f.placeholder}
                onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-1.5 text-[13px] outline-none focus:border-teal-600"
              />
            </label>
          ))}

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-teal-600 text-white px-3 py-1.5 text-[13px] font-semibold hover:bg-teal-700 disabled:opacity-60"
          >
            {busy ? "Submitting…" : "Submit"}
          </button>

          {error && <p className="text-[13px] text-[#a52f40]">{error}</p>}
          {result && (
            <div className="rounded-lg bg-[#eef7f8] border border-teal-500/30 px-3 py-2 text-[13px] whitespace-pre-line">
              {result}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
