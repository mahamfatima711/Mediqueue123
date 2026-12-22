const base = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-200 disabled:bg-gray-100";

export const Input = ({ label, error, hint, className = "", ...rest }) => (
  <label className={`block ${className}`}>
    {label && <span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>}
    <input {...rest} className={`${base} ${error ? "border-red-400" : ""}`} />
    {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    {!error && hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
  </label>
);

export const Textarea = ({ label, error, rows = 3, className = "", ...rest }) => (
  <label className={`block ${className}`}>
    {label && <span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>}
    <textarea rows={rows} {...rest} className={`${base} ${error ? "border-red-400" : ""}`} />
    {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
  </label>
);

export const Select = ({ label, error, options = [], placeholder, className = "", ...rest }) => (
  <label className={`block ${className}`}>
    {label && <span className="mb-1 block text-xs font-semibold text-gray-600">{label}</span>}
    <select {...rest} className={`${base} ${error ? "border-red-400" : ""}`}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
    {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
  </label>
);

export default Input;
