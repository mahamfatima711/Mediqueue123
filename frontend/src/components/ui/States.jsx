import { Inbox, AlertCircle } from "lucide-react";

export const Spinner = ({ label = "Loading…" }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-16 text-gray-400">
    <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
    <p className="text-xs">{label}</p>
  </div>
);

export const EmptyState = ({ title = "Nothing here yet", hint }) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center">
    <Inbox size={22} className="text-gray-400" />
    <p className="text-sm font-semibold text-gray-600">{title}</p>
    {hint && <p className="max-w-sm text-xs text-gray-500">{hint}</p>}
  </div>
);

export const ErrorState = ({ message = "We could not load this content.", onRetry }) => (
  <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center">
    <AlertCircle size={22} className="text-red-500" />
    <p className="text-sm font-semibold text-red-700">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100">
        Retry
      </button>
    )}
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const StarRating = ({ value, onChange, readOnly = false }) => (
  <div className="flex items-center gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        disabled={readOnly}
        onClick={() => onChange && onChange(n)}
        className={`text-lg ${n <= Number(value || 0) ? "text-amber-500" : "text-gray-300"} ${readOnly ? "" : "hover:text-amber-600"}`}
      >
        ★
      </button>
    ))}
  </div>
);
