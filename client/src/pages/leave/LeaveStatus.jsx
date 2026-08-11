import jsPDF from "jspdf";
import { CalendarDays, Download, Eye, FileDown, Loader2, Printer, Search, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statusTypes = ["Draft", "Submitted", "Pending Manager Approval", "Pending HR Approval", "Pending Payroll Validation", "Approved", "Rejected", "Returned for Correction", "Cancelled", "Expired", "Pending"];

const LeaveStatus = () => {
  const [dashboard, setDashboard] = useState({ summary: {}, balances: [], rows: [], employee: null });
  const [requests, setRequests] = useState({ rows: [], total: 0, page: 1, pages: 1, notifications: [] });
  const [calendar, setCalendar] = useState({ myLeaves: [], holidays: [], teamLeaves: [] });
  const [history, setHistory] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", leaveType: "", status: "", currentApprover: "", month: new Date().getMonth() + 1, year: new Date().getFullYear(), sortBy: "createdAt", sortOrder: "desc" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashboardRes, statusRes, calendarRes, historyRes, upcomingRes] = await Promise.all([
        api.get("/leave/status/dashboard"),
        api.get(`/leave/status?${params}`),
        api.get(`/leave/calendar?month=${filters.month}&year=${filters.year}`),
        api.get("/leave/history"),
        api.get("/leave/upcoming"),
      ]);
      setDashboard(dashboardRes.data.data);
      setRequests(statusRes.data.data);
      setCalendar(calendarRes.data.data);
      setHistory(historyRes.data.data);
      setUpcoming(upcomingRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.leaveType, filters.status, filters.currentApprover, filters.month, filters.year, filters.sortBy, filters.sortOrder]);

  const leaveTypes = useMemo(() => dashboard.balances?.map((item) => item.leaveType) || [], [dashboard.balances]);

  const cancelLeave = async (row) => {
    try {
      await api.post(`/leave/status/${row.id}/cancel`, { reason: "Cancelled from Leave Status" });
      notify("Leave request cancelled");
      await loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format) => {
    const response = await api.post("/leave/status/export", { format });
    const rows = response.data.data.rows;
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.text("Leave Status Report", 14, 16);
      rows.slice(0, 30).forEach((row, index) => pdf.text(`${row.requestId} ${row.leaveType} ${new Date(row.startDate).toLocaleDateString()} ${row.status}`, 14, 28 + index * 7));
      pdf.save("leave-status.pdf");
      return;
    }
    const blob = new Blob([format === "xlsx" ? toExcel(rows) : toCsv(rows)], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `leave-status.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Employee Leave</p><h1 className="mt-1 text-2xl font-black">Leave Status</h1><p className="mt-1 text-sm font-semibold text-slate-600">View leave balances, approval status, pending requests, leave history, and upcoming leaves.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => setConfirm({ title: "Print Leave Status?", action: () => window.print() })}><Printer size={16} /> Print Leave Status</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Leave Requests", dashboard.summary?.totalLeaveRequests],
            ["Pending Requests", dashboard.summary?.pendingRequests],
            ["Approved Leaves", dashboard.summary?.approvedLeaves],
            ["Rejected Leaves", dashboard.summary?.rejectedLeaves],
            ["Cancelled Leaves", dashboard.summary?.cancelledLeaves],
            ["Upcoming Leaves", dashboard.summary?.upcomingLeaves],
            ["Leave Balance", dashboard.summary?.leaveBalance],
            ["Leave Without Pay", dashboard.summary?.leaveWithoutPay],
          ].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Leave Balance</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{dashboard.balances?.length ? dashboard.balances.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-black">{item.leaveType}</p><div className="mt-3 grid grid-cols-4 gap-2 text-xs font-bold text-slate-600"><span>Alloc {item.allocated}</span><span>Used {item.used}</span><span>Pen {item.pending}</span><span>Rem {item.remaining}</span></div></div>) : <Empty text="No leave balance found" />}</div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-6"><select className={inputClass} value={filters.leaveType} onChange={(e) => setFilters((f) => ({ ...f, leaveType: e.target.value, page: 1 }))}><option value="">All Leave Types</option>{leaveTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option>{statusTypes.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} type="month" value={`${filters.year}-${String(filters.month).padStart(2, "0")}`} onChange={(e) => { const [year, month] = e.target.value.split("-"); setFilters((f) => ({ ...f, year, month })); }} /><input className={inputClass} placeholder="Current Approver" value={filters.currentApprover} onChange={(e) => setFilters((f) => ({ ...f, currentApprover: e.target.value }))} onBlur={loadAll} /><select className={inputClass} value={filters.sortBy} onChange={(e) => setFilters((f) => ({ ...f, sortBy: e.target.value }))}><option value="createdAt">Submitted Date</option><option value="startDate">Start Date</option><option value="status">Status</option></select><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search request ID or leave type" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadAll} /></label></div>
        </section>

        <StatusTable data={requests} filters={filters} setFilters={setFilters} onView={setDetail} onCancel={(row) => setConfirm({ title: "Cancel leave request?", action: () => cancelLeave(row) })} />
        <section className="grid gap-4 xl:grid-cols-2"><LeaveCalendar calendar={calendar} month={Number(filters.month)} year={Number(filters.year)} /><Notifications items={requests.notifications || []} /></section>
        <section className="grid gap-4 xl:grid-cols-2"><Upcoming rows={upcoming} /><History rows={history} /></section>
        <section className="carbon-panel"><h2 className="carbon-title">Approval Timeline</h2><div className="mt-4 grid gap-3 md:grid-cols-5">{["Employee Submitted", "Manager Review", "HR Verification", "Payroll Validation if required", "Final Status"].map((step, index) => <div className="border border-slate-200 bg-white p-4 text-center font-black" key={step}>{index + 1}. {step}</div>)}</div></section>
      </div>
      {detail && <LeaveDetail row={detail} onClose={() => setDetail(null)} onCancel={() => cancelLeave(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>No</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Yes</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;

const StatusTable = ({ data, filters, setFilters, onView, onCancel }) => <section className="carbon-panel overflow-hidden"><div className="flex justify-between gap-2"><h2 className="carbon-title">Leave Status Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Request ID", "Leave Type", "Start Date", "End Date", "Total Days", "Reason", "Submitted Date", "Current Approver", "Approval Stage", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{data.rows?.length ? data.rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.requestId}</td><td className="px-3 py-3">{row.leaveType}</td><td className="px-3 py-3">{new Date(row.startDate).toLocaleDateString()}</td><td className="px-3 py-3">{new Date(row.endDate).toLocaleDateString()}</td><td className="px-3 py-3">{row.totalDays}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3">{new Date(row.createdAt).toLocaleDateString()}</td><td className="px-3 py-3">{row.currentApprover}</td><td className="px-3 py-3">{row.approvals?.find((item) => item.status === "Pending")?.stage || "Final Status"}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button>{["Pending", "Submitted", "Pending Manager Approval"].includes(row.status) && <button className="btn-soft px-2">Edit</button>}{["Pending", "Approved", "Submitted", "Pending Manager Approval"].includes(row.status) && <button className="btn-soft px-2" onClick={() => onCancel(row)}>Cancel</button>}<button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="11">No leave status records found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {data.page} of {data.pages}</span><button className="btn-soft" disabled={data.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const LeaveCalendar = ({ calendar, month, year }) => { const days = new Date(year, month, 0).getDate(); return <section className="carbon-panel"><h2 className="carbon-title">Leave Calendar</h2><div className="mt-4 grid grid-cols-7 gap-2">{Array.from({ length: days }, (_, index) => { const day = index + 1; const date = new Date(year, month - 1, day); const mine = calendar.myLeaves?.find((x) => new Date(x.startDate) <= date && new Date(x.endDate) >= date); const holiday = calendar.holidays?.find((x) => new Date(x.date).toDateString() === date.toDateString()); const team = calendar.teamLeaves?.find((x) => new Date(x.startDate) <= date && new Date(x.endDate) >= date); const label = mine ? mine.status : holiday ? "Holiday" : team ? "Team Leave" : date.getDay() === 0 ? "Week Off" : ""; return <div className="min-h-16 border border-slate-200 bg-white p-2" key={day}><p className="font-black">{day}</p><p className="mt-2 truncate text-[11px] font-bold text-[#0f62fe]">{label}</p></div>; })}</div></section>; };

const Notifications = ({ items }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{items.length ? items.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No notifications" />}</div></section>;

const Upcoming = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Upcoming Leaves</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.id}><p className="font-bold">{row.leaveType}</p><p className="text-sm font-semibold text-slate-600">{new Date(row.startDate).toLocaleDateString()} - {new Date(row.endDate).toLocaleDateString()} · {row.totalDays} days · {row.status} · {row.currentApprover}</p></div>) : <Empty text="No upcoming leaves" />}</div></section>;

const History = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Leave History</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Month", "Leave Type", "Days Taken", "Status", "Approved By", "Approved Date"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{new Date(row.startDate).toLocaleString("en-US", { month: "short", year: "numeric" })}</td><td className="px-3 py-3">{row.leaveType}</td><td className="px-3 py-3">{row.totalDays}</td><td className="px-3 py-3">{row.status}</td><td className="px-3 py-3">{row.approvals?.find((item) => item.status === "Approved")?.approver || row.currentApprover}</td><td className="px-3 py-3">{new Date(row.updatedAt).toLocaleDateString()}</td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="6">No leave history found</td></tr>}</tbody></table></div></section>;

const LeaveDetail = ({ row, onClose, onCancel }) => <Modal title="Leave Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} · ${row.employeeCode} · ${row.department}`} /><Info label="Leave Details" value={`${row.leaveType} · ${new Date(row.startDate).toLocaleDateString()} - ${new Date(row.endDate).toLocaleDateString()} · ${row.totalDays} days`} /><Info label="Leave Balance Impact" value={`${row.totalDays} day(s) blocked or deducted after approval`} /><Info label="Attachments" value={row.attachments?.map((item) => item.fileName).join(", ") || row.attachmentUrl} /><Info label="Medical Certificate" value={row.medicalCertificateUrl} /><Info label="Comments" value={row.comments?.map((item) => `${item.author}: ${item.message}`).join(", ")} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ")} /><Info label="Status History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Payroll Impact" value={row.payrollImpact} /><Info label="Cancellation Details" value={row.status === "Cancelled" ? row.history?.find((item) => item.action === "Leave Cancelled")?.notes || "Cancelled" : "Not cancelled"} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft">Edit Request</button><button className="btn-soft" onClick={onCancel}><XCircle size={16} /> Cancel Request</button><button className="btn-soft" onClick={() => window.print()}>Print</button><button className="btn-primary" onClick={() => window.print()}>Download PDF</button></div></Modal>;

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.requestId}</td><td>${row.leaveType}</td><td>${row.startDate}</td><td>${row.endDate}</td><td>${row.totalDays}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default LeaveStatus;
