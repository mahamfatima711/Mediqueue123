import { ChevronLeft, ChevronRight, Search } from "lucide-react";

export const Table = ({
  columns = [],
  rows = [],
  loading = false,
  emptyMessage = "Nothing to show yet.",
  footer,
}) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[640px] text-left text-sm">
      <thead>
        <tr className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          {columns.map((column) => (
            <th key={column.key} className={`px-4 py-3 font-semibold ${column.align === "right" ? "text-right" : ""} ${column.className || ""}`}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {loading && (
          <tr>
            <td colSpan={columns.length} className="px-4 py-10 text-center text-gray-400">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
              <span className="ml-2 text-xs">Loading…</span>
            </td>
          </tr>
        )}
        {!loading && rows.length === 0 && (
          <tr>
            <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-gray-400">{emptyMessage}</td>
          </tr>
        )}
        {!loading && rows.map((row, index) => (
          <tr key={row.id ?? index} className="border-b border-gray-100 text-gray-700 hover:bg-gray-50">
            {columns.map((column) => (
              <td key={column.key} className={`px-4 py-3 ${column.align === "right" ? "text-right" : ""} ${column.className || ""}`}>
                {column.render ? column.render(row, index) : (row[column.key] ?? "—")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {footer}
  </div>
);

export const SearchBar = ({ value, onChange, placeholder = "Search…" }) => (
  <div className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2">
    <Search size={15} className="text-gray-400" />
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
    />
  </div>
);

export const Pagination = ({ page, limit, total, onPage }) => {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs text-gray-500">
      <span>Page {page} of {pages} · {total} records</span>
      <div className="flex items-center gap-1">
        <button onClick={() => onPage(Math.max(1, page - 1))} disabled={page <= 1}
          className="rounded border border-gray-300 p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-40">
          <ChevronLeft size={14} />
        </button>
        <button onClick={() => onPage(Math.min(pages, page + 1))} disabled={page >= pages}
          className="rounded border border-gray-300 p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-40">
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default Table;
