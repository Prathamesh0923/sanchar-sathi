"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, Pill } from "@/components/ui";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  mustReset: boolean;
  createdAt: string;
};

const ROLE_CAN_DO: Record<string, string> = {
  ADMIN: "Everything, including managing users and security.",
  BUILDER: "Create/publish bots, manage FAQ and templates.",
  OPERATOR: "Handle and resolve grievances.",
  VIEWER: "Read dashboards only.",
};

export default function Users({
  users,
  currentUserId,
}: {
  users: User[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "VIEWER", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Could not add the user.");
    setForm({ name: "", email: "", role: "VIEWER", password: "" });
    setAdding(false);
    router.refresh();
  }

  async function changeRole(id: string, role: string) {
    setError(null);
    const res = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!res.ok) setError((await res.json()).error);
    router.refresh();
  }

  async function remove(id: string) {
    setError(null);
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (!res.ok) setError((await res.json()).error);
    router.refresh();
  }

  return (
    <div className="space-y-4 max-w-5xl">
      <Card>
        <CardHeader title="What each role can do" />
        <table className="w-full text-[13px]">
          <tbody>
            {Object.entries(ROLE_CAN_DO).map(([role, can]) => (
              <tr key={role} className="border-b border-line/70 last:border-0">
                <td className="px-4 py-2.5 w-32">
                  <Pill tone={role === "ADMIN" ? "navy" : "teal"}>
                    {role.charAt(0) + role.slice(1).toLowerCase()}
                  </Pill>
                </td>
                <td className="px-4 py-2.5 text-ink/85">{can}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {error && (
        <p className="rounded-lg bg-[#d1495b]/10 text-[#a52f40] px-3 py-2 text-[13px]">{error}</p>
      )}

      <Card>
        <CardHeader
          title="Staff"
          hint={`${users.length} people can sign in`}
          action={
            <button
              onClick={() => setAdding((a) => !a)}
              className="rounded-lg bg-teal-600 text-white px-3.5 py-1.5 text-[13px] font-semibold hover:bg-teal-700"
            >
              {adding ? "Cancel" : "Add user"}
            </button>
          }
        />

        {adding && (
          <form onSubmit={add} className="p-4 border-b border-line grid gap-3 sm:grid-cols-4 items-end">
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Name</span>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              />
            </label>
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Email</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              />
            </label>
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Role</span>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              >
                {Object.keys(ROLE_CAN_DO).map((role) => (
                  <option key={role} value={role}>
                    {role.charAt(0) + role.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[13px]">
              <span className="text-[12px] font-medium">Temporary password</span>
              <input
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="6+ characters"
                className="mt-1 w-full rounded-lg border border-line px-2.5 py-2 outline-none focus:border-teal-600"
              />
            </label>
            <div className="sm:col-span-4">
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-navy-800 text-white px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
              >
                {busy ? "Adding…" : "Add user"}
              </button>
              <span className="text-[12px] text-muted ml-3">
                Share the password privately; they sign in and change it.
              </span>
            </div>
          </form>
        )}

        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-muted border-b border-line bg-paper/60">
              <th className="font-medium px-4 py-2.5">Name</th>
              <th className="font-medium px-4 py-2.5">Email</th>
              <th className="font-medium px-4 py-2.5">Role</th>
              <th className="font-medium px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line/70 last:border-0">
                <td className="px-4 py-2.5">
                  {u.name}
                  {u.id === currentUserId && <span className="text-muted"> (you)</span>}
                </td>
                <td className="px-4 py-2.5 text-muted">{u.email}</td>
                <td className="px-4 py-2.5">
                  <select
                    value={u.role}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="rounded-lg border border-line px-2 py-1 text-[13px]"
                  >
                    {Object.keys(ROLE_CAN_DO).map((role) => (
                      <option key={role} value={role}>
                        {role.charAt(0) + role.slice(1).toLowerCase()}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2.5 text-right">
                  {u.id !== currentUserId && (
                    <button
                      onClick={() => remove(u.id)}
                      className="text-[12px] text-muted hover:text-[#a52f40]"
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
