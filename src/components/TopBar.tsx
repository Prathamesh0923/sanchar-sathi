export default function TopBar({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 bg-white border-b border-line px-6 py-3.5 flex items-center gap-4">
      <div className="min-w-0">
        <h1 className="text-[17px] font-semibold text-navy-900 truncate">{title}</h1>
        {subtitle && <p className="text-[13px] text-muted truncate">{subtitle}</p>}
      </div>
      <div className="ml-auto flex items-center gap-3">
        {actions}
        <span
          title="Citizen data is handled under the Digital Personal Data Protection Act"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-teal-600/10 text-teal-700 px-2.5 py-1 text-[11px] font-semibold"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
            <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" />
            <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          DPDP compliant
        </span>
      </div>
    </header>
  );
}
