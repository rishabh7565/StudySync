export default function BrandLogo({ compact = false, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        fill="none"
        className="h-8 w-8 shrink-0"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#4F46E5" />
        <rect x="14" y="16" width="16" height="32" rx="4" fill="#FFFFFF" />
        <rect x="34" y="16" width="16" height="14" rx="4" fill="#14B8A6" />
        <rect x="34" y="34" width="16" height="14" rx="4" fill="#C7D2FE" />
        <path d="M19 25h6M19 32h6M19 39h4" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            StudySync
          </span>
          <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Plan Smarter. Study Better.
          </span>
        </div>
      )}
    </div>
  );
}
