import Link from "next/link";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-line rounded-xl ${className}`}>{children}</div>
  );
}

export function CardHeader({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-line">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const body = (
    <div className="bg-white border border-line rounded-xl px-4 py-3.5 h-full transition hover:border-teal-500/60">
      <p className="text-[12px] font-medium text-muted">{label}</p>
      <p className="text-[28px] leading-tight font-bold text-navy-900 tabular-nums mt-1">
        {value}
      </p>
      {hint && <p className="text-[11px] text-muted mt-0.5">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

const TONES: Record<string, string> = {
  neutral: "bg-slate-100 text-slate-700",
  teal: "bg-teal-600/12 text-teal-700",
  amber: "bg-[#e08a2e]/15 text-[#9a5c11]",
  red: "bg-[#d1495b]/12 text-[#a52f40]",
  green: "bg-[#1f8a5b]/12 text-[#136c46]",
  navy: "bg-navy-800/10 text-navy-800",
};

export function Pill({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONES | string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
        TONES[tone] ?? TONES.neutral
      }`}
    >
      {children}
    </span>
  );
}

export const STATUS_TONE: Record<string, string> = {
  OPEN: "amber",
  IN_PROGRESS: "teal",
  ESCALATED: "red",
  RESOLVED: "green",
  CLOSED: "neutral",
  DRAFT: "neutral",
  SUBMITTED: "amber",
  APPROVED: "green",
  REJECTED: "red",
  PUBLISHED: "green",
};

export function statusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      {hint && <p className="text-xs text-muted mt-1 max-w-sm mx-auto">{hint}</p>}
    </div>
  );
}

export function Note({
  title,
  children,
  tone = "teal",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "teal" | "amber";
}) {
  const border = tone === "amber" ? "border-l-[#e08a2e] bg-[#fdf6ec]" : "border-l-teal-500 bg-[#eef7f8]";
  return (
    <div className={`border-l-[3px] ${border} rounded-r-lg px-4 py-3`}>
      <p className="text-[13px] font-semibold text-navy-900">{title}</p>
      <div className="text-[13px] text-ink/85 mt-1 leading-relaxed">{children}</div>
    </div>
  );
}

export function Stars({ value }: { value: number | null }) {
  if (!value) return <span className="text-muted text-xs">—</span>;
  return (
    <span className="text-[#e08a2e] text-xs" title={`${value} out of 5`} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className="text-line">{"★".repeat(5 - value)}</span>
    </span>
  );
}
