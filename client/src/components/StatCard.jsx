const StatCard = ({ icon: Icon, label, value, tone }) => (
  <div className="card p-5">
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
      </div>
      <div className={`grid h-12 w-12 place-items-center rounded-lg ${tone}`}>
        <Icon size={22} />
      </div>
    </div>
  </div>
);

export default StatCard;
