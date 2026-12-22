const tones = {
  gray: "bg-gray-100 text-gray-600 border-gray-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  purple: "bg-purple-50 text-purple-700 border-purple-200",
  green: "bg-green-50 text-green-700 border-green-200",
  red: "bg-red-50 text-red-700 border-red-200",
};

export const Badge = ({ tone = "gray", children, className = "" }) => (
  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[tone] || tones.gray} ${className}`}>
    {children}
  </span>
);

export const StatusBadge = ({ status, map, className = "" }) => {
  const entry = map?.[status] || { label: status, tone: "gray" };
  return (
    <Badge tone={entry.tone} className={className}>
      <span className={`h-1.5 w-1.5 rounded-full ${
        entry.tone === "green" ? "bg-green-500" :
        entry.tone === "red" ? "bg-red-500" :
        entry.tone === "amber" ? "bg-amber-500" :
        entry.tone === "blue" ? "bg-blue-500" :
        entry.tone === "purple" ? "bg-purple-500" : "bg-gray-400"
      }`} />
      {entry.label}
    </Badge>
  );
};

export default Badge;
