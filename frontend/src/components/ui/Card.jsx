export const Card = ({ title, subtitle, actions, children, className = "", padded = true }) => (
  <section className={`rounded-xl border border-gray-200 bg-white shadow-card ${className}`}>
    {(title || actions) && (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
        <div>
          {title && <h3 className="text-sm font-bold text-gray-900">{title}</h3>}
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
    )}
    <div className={padded ? "p-5" : ""}>{children}</div>
  </section>
);

export const StatCard = ({ label, value, hint, icon: Icon, tone = "gray" }) => {
  const tones = {
    gray: "border-l-gray-400",
    amber: "border-l-amber-400",
    blue: "border-l-blue-400",
    purple: "border-l-purple-400",
    green: "border-l-green-500",
    red: "border-l-red-400",
  };
  return (
    <div className={`rounded-xl border border-gray-200 border-l-4 bg-white p-4 shadow-card ${tones[tone] || tones.gray}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{value ?? "—"}</p>
          {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
        </div>
        {Icon && <Icon size={20} className="text-gray-400" />}
      </div>
    </div>
  );
};

export default Card;
