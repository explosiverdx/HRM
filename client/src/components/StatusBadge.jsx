const colors = {
  active: "bg-emerald-50 text-emerald-700",
  inactive: "bg-slate-100 text-slate-600",
  present: "bg-emerald-50 text-emerald-700",
  absent: "bg-red-50 text-red-700",
  "half-day": "bg-amber-50 text-amber-700",
  leave: "bg-sky-50 text-sky-700",
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-700",
  paid: "bg-emerald-50 text-emerald-700"
};

const StatusBadge = ({ value }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${colors[value] || colors.inactive}`}>
    {value}
  </span>
);

export default StatusBadge;
