"use client";

import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Pill, Stars, STATUS_TONE, statusLabel } from "@/components/ui";

type Row = {
  id: string;
  ticket: string;
  phone: string;
  category: string;
  description: string;
  status: string;
  rating: number | null;
  context: Record<string, string>;
  createdAt: string;
};

const FILTERS = ["OPEN", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"];
const NEXT_STATUS: Record<string, string> = {
  OPEN: "IN_PROGRESS",
  IN_PROGRESS: "RESOLVED",
  ESCALATED: "RESOLVED",
  RESOLVED: "CLOSED",
};

export default function GrievanceWorklist({
  grievances,
  counts,
  activeStatus,
  query,
  canEdit,
}: {
  grievances: Row[];
  counts: Record<string, number>;
  activeStatus: string | null;
  query: string;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query);
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  function applyFilter(status: string | null) {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (search) params.set("q", search);
    router.push(`/grievances${params.size ? `?${params}` : ""}`);
  }

  async function update(id: string, patch: { status?: string; rating?: number }) {
    setBusy(id);
    await fetch(`/api/grievances/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          <FilterButton active={!activeStatus} onClick={() => applyFilter(null)}>
            All
          </FilterButton>
          {FILTERS.map((status) => (
            <FilterButton
              key={status}
              active={activeStatus === status}
              onClick={() => applyFilter(status)}
            >
              {statusLabel(status)}
              <span className="ml-1.5 opacity-60 tabular-nums">{counts[status] ?? 0}</span>
            </FilterButton>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilter(activeStatus);
          }}
          className="ml-auto"
        >
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket, phone or text"
            className="w-64 rounded-lg border border-line bg-white px-3 py-2 text-[13px] outline-none focus:border-teal-600"
          />
        </form>
      </div>

      <div className="bg-white border border-line rounded-xl overflow-hidden">
        {grievances.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-muted">
            Nothing here. Complaints appear automatically when a bot&apos;s Human handover block
            fires.
          </p>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-muted border-b border-line bg-paper/60">
                <th className="font-medium px-4 py-2.5">Ticket</th>
                <th className="font-medium px-4 py-2.5">Phone</th>
                <th className="font-medium px-4 py-2.5">Category</th>
                <th className="font-medium px-4 py-2.5">Status</th>
                <th className="font-medium px-4 py-2.5">Rating</th>
                <th className="font-medium px-4 py-2.5">Raised</th>
              </tr>
            </thead>
            <tbody>
              {grievances.map((g) => (
                <Fragment key={g.id}>
                  <tr
                    onClick={() => setOpenRow(openRow === g.id ? null : g.id)}
                    className="border-b border-line/70 hover:bg-paper cursor-pointer"
                  >
                    <td className="px-4 py-2.5 font-semibold text-navy-800">{g.ticket}</td>
                    <td className="px-4 py-2.5 text-muted">{g.phone}</td>
                    <td className="px-4 py-2.5">{g.category}</td>
                    <td className="px-4 py-2.5">
                      <Pill tone={STATUS_TONE[g.status]}>{statusLabel(g.status)}</Pill>
                    </td>
                    <td className="px-4 py-2.5">
                      <Stars value={g.rating} />
                    </td>
                    <td className="px-4 py-2.5 text-muted whitespace-nowrap">
                      {new Date(g.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>

                  {openRow === g.id && (
                    <tr className="border-b border-line/70 bg-paper/50">
                      <td colSpan={6} className="px-4 py-4">
                        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                          <div>
                            <p className="text-[12px] font-semibold text-muted uppercase tracking-wide">
                              Description
                            </p>
                            <p className="mt-1">{g.description || "—"}</p>

                            {Object.keys(g.context).length > 0 && (
                              <>
                                <p className="text-[12px] font-semibold text-muted uppercase tracking-wide mt-3">
                                  Answers carried over from the chat
                                </p>
                                <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                                  {Object.entries(g.context).map(([k, v]) => (
                                    <div key={k} className="contents">
                                      <dt className="text-muted">{k}</dt>
                                      <dd>{v}</dd>
                                    </div>
                                  ))}
                                </dl>
                              </>
                            )}
                          </div>

                          {canEdit && (
                            <div className="flex flex-col gap-2 min-w-[200px]">
                              {NEXT_STATUS[g.status] && (
                                <button
                                  disabled={busy === g.id}
                                  onClick={() => update(g.id, { status: NEXT_STATUS[g.status] })}
                                  className="rounded-lg bg-teal-600 text-white px-3 py-2 font-semibold hover:bg-teal-700 disabled:opacity-60"
                                >
                                  Move to {statusLabel(NEXT_STATUS[g.status])}
                                </button>
                              )}
                              {g.status !== "ESCALATED" && g.status !== "CLOSED" && (
                                <button
                                  disabled={busy === g.id}
                                  onClick={() => update(g.id, { status: "ESCALATED" })}
                                  className="rounded-lg border border-[#d1495b] text-[#a52f40] px-3 py-2 font-semibold hover:bg-[#d1495b] hover:text-white disabled:opacity-60"
                                >
                                  Escalate to call centre
                                </button>
                              )}
                              {(g.status === "RESOLVED" || g.status === "CLOSED") && !g.rating && (
                                <div>
                                  <p className="text-[12px] text-muted mb-1">
                                    Record the citizen&apos;s rating
                                  </p>
                                  <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((n) => (
                                      <button
                                        key={n}
                                        onClick={() => update(g.id, { rating: n })}
                                        className="w-8 h-8 rounded-lg border border-line hover:border-[#e08a2e] hover:text-[#e08a2e]"
                                      >
                                        {n}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-[12px] text-muted">
        After a grievance is resolved, citizens can rate the help 1–5 stars — a quick signal of
        where service can improve.
      </p>
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-[13px] font-medium border transition ${
        active
          ? "bg-navy-800 text-white border-navy-800"
          : "bg-white text-ink border-line hover:border-teal-500"
      }`}
    >
      {children}
    </button>
  );
}
