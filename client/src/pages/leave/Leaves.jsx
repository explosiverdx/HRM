import { CalendarDays, CheckCircle2, ClipboardList, History, Send, XCircle } from "lucide-react";

const items = [
  {
    title: "Leave Apply",
    description: "Submit leave requests with type, dates, and reason.",
    icon: Send,
    tone: "bg-blue-50 text-brand"
  },
  {
    title: "Leave Approval",
    description: "Review and approve pending employee leave requests.",
    icon: CheckCircle2,
    tone: "bg-emerald-50 text-emerald-700"
  },
  {
    title: "Leave Reject",
    description: "Reject invalid or unavailable leave applications.",
    icon: XCircle,
    tone: "bg-red-50 text-red-700"
  },
  {
    title: "Leave Balance",
    description: "Track available, used, and remaining leave balances.",
    icon: ClipboardList,
    tone: "bg-amber-50 text-amber-700"
  },
  {
    title: "Leave History",
    description: "View previous leave requests and final approval status.",
    icon: History,
    tone: "bg-teal-50 text-mint"
  },
  {
    title: "Leave Calendar",
    description: "See team leave schedules in a calendar-style overview.",
    icon: CalendarDays,
    tone: "bg-violet-50 text-violet-700"
  }
];

const calendarDays = [
  { day: "Mon", date: "01", status: "Available" },
  { day: "Tue", date: "02", status: "Leave" },
  { day: "Wed", date: "03", status: "Available" },
  { day: "Thu", date: "04", status: "Pending" },
  { day: "Fri", date: "05", status: "Available" },
  { day: "Sat", date: "06", status: "Leave" }
];

const Leaves = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-ink">Phase 5: Leave Dashboard</h2>
        <p className="text-sm text-slate-500">Apply, approve, reject, balance, history, and calendar overview.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ title, description, icon: Icon, tone }) => (
          <div key={title} className="card p-5">
            <div className="flex items-start gap-4">
              <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg ${tone}`}>
                <Icon size={22} />
              </div>
              <div>
                <h3 className="font-bold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h3 className="font-bold text-ink">Leave Balance</h3>
          <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-md bg-slate-50 p-3">
              <p className="text-slate-500">Total</p>
              <p className="text-lg font-bold text-ink">24</p>
            </div>
            <div className="rounded-md bg-amber-50 p-3">
              <p className="text-amber-700">Used</p>
              <p className="text-lg font-bold text-ink">0</p>
            </div>
            <div className="rounded-md bg-emerald-50 p-3">
              <p className="text-emerald-700">Left</p>
              <p className="text-lg font-bold text-ink">24</p>
            </div>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-bold text-ink">Leave History</h3>
          <div className="mt-4 space-y-3 text-sm text-slate-600">
            <p>No approved leave history yet.</p>
            <p>Pending and rejected requests will appear here.</p>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-bold text-ink">Leave Approval</h3>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-emerald-50 p-3">
              <p className="text-emerald-700">Approved</p>
              <p className="text-lg font-bold text-ink">0</p>
            </div>
            <div className="rounded-md bg-red-50 p-3">
              <p className="text-red-700">Rejected</p>
              <p className="text-lg font-bold text-ink">0</p>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-ink">Leave Calendar</h3>
            <p className="text-sm text-slate-500">Weekly leave availability snapshot.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">Current Week</span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {calendarDays.map((item) => (
            <div key={item.date} className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-500">{item.day}</p>
              <p className="mt-2 text-2xl font-bold text-ink">{item.date}</p>
              <p className="mt-3 text-xs font-semibold text-slate-600">{item.status}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Leaves;
