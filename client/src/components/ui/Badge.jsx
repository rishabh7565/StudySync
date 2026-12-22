const VARIANT_CLASSES = {
  neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  brand: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300',
  teal: 'bg-tealaccent-50 text-tealaccent-600 dark:bg-teal-950/60 dark:text-teal-300',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  warning: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  danger: 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300',
};

export default function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const map = {
    critical: { variant: 'danger', label: 'Critical' },
    high: { variant: 'warning', label: 'High' },
    medium: { variant: 'brand', label: 'Medium' },
    low: { variant: 'neutral', label: 'Low' },
  };
  const cfg = map[priority] || map.medium;
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function StatusBadge({ status }) {
  const map = {
    completed: { variant: 'success', label: 'Completed' },
    submitted: { variant: 'success', label: 'Submitted' },
    'in-progress': { variant: 'brand', label: 'In Progress' },
    pending: { variant: 'neutral', label: 'Pending' },
    scheduled: { variant: 'teal', label: 'Scheduled' },
    missed: { variant: 'danger', label: 'Missed' },
  };
  const cfg = map[status] || { variant: 'neutral', label: status };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
