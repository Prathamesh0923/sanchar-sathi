"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Session } from "@/lib/auth";
import { canSee } from "@/lib/roles";

const NAV = [
  { key: "overview", href: "/overview", label: "Overview", icon: "grid" },
  { key: "bot-builder", href: "/bot-builder", label: "Bot Builder", icon: "flow" },
  { key: "whatsapp", href: "/whatsapp", label: "WhatsApp", icon: "chat" },
  { key: "modules", href: "/modules", label: "Service Modules", icon: "shield" },
  { key: "grievances", href: "/grievances", label: "Grievances", icon: "inbox" },
  { key: "knowledge-base", href: "/knowledge-base", label: "Knowledge Base", icon: "book" },
  { key: "templates", href: "/templates", label: "WhatsApp Templates", icon: "note" },
  { key: "analytics", href: "/analytics", label: "Analytics", icon: "chart" },
  { key: "users", href: "/users", label: "Users & Access", icon: "users" },
] as const;

const PATHS: Record<string, string> = {
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  flow: "M4 5h6v4H4zM14 11h6v4h-6zM4 15h6v4H4zM10 7h2a2 2 0 012 2v2M10 17h4",
  chat: "M4 5h16v10H9l-5 4z",
  shield: "M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z",
  inbox: "M4 13h4l2 3h4l2-3h4M4 13l2-8h12l2 8v6H4z",
  book: "M5 4h9a3 3 0 013 3v13H8a3 3 0 01-3-3zM8 20a3 3 0 01-3-3",
  note: "M6 3h9l4 4v14H6zM15 3v4h4",
  chart: "M5 20V10M10 20V4M15 20v-7M20 20v-3",
  users: "M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11.5a3 3 0 100-6M22 20c0-2.8-1.9-5.2-4.5-5.8",
};

function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-[18px] h-[18px] shrink-0"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export default function Sidebar({ session }: { session: Session }) {
  const pathname = usePathname();
  const items = NAV.filter((item) => canSee(session.role, item.key));

  return (
    <aside className="w-60 shrink-0 bg-navy-800 text-white flex flex-col">
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-teal-500 grid place-items-center font-bold text-sm">
            सा
          </span>
          <div className="leading-tight">
            <p className="font-semibold text-sm">Sanchar Saathi</p>
            <p className="text-[11px] text-white/60">Bot Studio</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-3 px-2.5 space-y-0.5 overflow-y-auto">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition ${
                active
                  ? "bg-teal-600 text-white font-medium"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon name={item.icon} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-full bg-white/15 grid place-items-center text-xs font-semibold uppercase">
          {session.name.slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[13px] truncate">{session.name}</p>
          <p className="text-[11px] text-white/55 capitalize">{session.role.toLowerCase()}</p>
        </div>
        <form action="/api/auth/signout" method="post">
          <button
            type="submit"
            title="Sign out"
            aria-label="Sign out"
            className="p-1.5 rounded-md text-white/70 hover:bg-white/10 hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-[18px] h-[18px]"
            >
              <path d="M15 17l5-5-5-5M20 12H9M12 20H6a2 2 0 01-2-2V6a2 2 0 012-2h6" />
            </svg>
          </button>
        </form>
      </div>
    </aside>
  );
}
