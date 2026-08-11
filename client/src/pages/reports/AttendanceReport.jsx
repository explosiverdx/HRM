import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const categories = ["Daily Attendance Report", "Weekly Attendance Report", "Monthly Attendance Report", "Present / Absent Report", "Late / Half Day Report", "Overtime Report", "Missing Punch Report", "GPS Verification Report", "Office Radius Report", "Leave Impact Report", "Payroll Attendance Report"];
const reports = ["Daily Attendance Report", "Weekly Attendance Report", "Monthly Attendance Report", "Department Attendance Report", "Employee Attendance Report", "Late Arrival Report", "Half Day Report", "Absentee Report", "Overtime Report", "Payroll Impact Report"];

const AttendanceReport = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", manager: "", location: "", shift: "", attendanceStatus: "", dateRange: "", month: "", year: "", reportType: "", page: 1, limit: 10, sortOrder: "asc" });
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, listRes] = await Promise.all([api.get(`/reports/attendance-report/dashboard?${query}`), api.get(`/reports/attendance-report?${query}`)]);
      setDashboard(dashRes.data.data);
      setData(listRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.department, filters.designation, filters.manager, filters.location, filters.shift, filters.attendanceStatus, filters.dateRange, filters.month, filters.year, filters.reportType, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.reportId} ${row.employeeName} ${row.employeeId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const confirmAction = (title, action) => setConfirm({ title, action });
  const confirmExport = (format, row = null) => confirmAction(`${format === "pdf" ? "Download PDF" : `Export ${format.toUpperCase()}`} attendance report?`, () => exportData(format, row));
  const confirmPrint = () => confirmAction("Print attendance report?", () => {
    window.print();
    setConfirm(null);
    notify("Attendance report sent to print");
  });

  const generateReport = async () => {
    try {
      await api.post("/reports/attendance-report/generate", { filters });
      notify("Attendance report generated");
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
      setConfirm(null);
    }
  };

  const exportData = async (format, row = null) => {
    try {
      if (format === "pdf") return downloadPdf(row || rows[0]);
      await api.post("/reports/attendance-report/export", { format, filters, attendanceReportId: row?.id });
      const exportRows = row ? [row] : rows;
      const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
      const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `attendance-report.${format === "xlsx" ? "xls" : "csv"}`;
      link.click();
      URL.revokeObjectURL(link.href);
      notify(`Attendance report ${format.toUpperCase()} exported`);
      setConfirm(null);
    } catch (err) {
      notify(err.message, "error");
      setConfirm(null);
    }
  };

  const downloadPdf = async (row = detail) => {
    if (!row) {
      notify("No attendance report data available", "error");
      setConfirm(null);
      return;
    }
    await api.post("/reports/attendance-report/export", { format: "pdf", attendanceReportId: row.id });
    makePdf(row).save(`attendance-report-${row.employeeId}.pdf`);
    notify("Attendance report PDF downloaded");
    setConfirm(null);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onGenerate={() => setConfirm({ title: "Generate attendance report?", action: generateReport })} onExport={confirmExport} onPrint={confirmPrint} />
        <Summary cards={dashboard?.summary} />
        <ButtonGrid title="Report Categories" items={categories} onExport={confirmExport} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <AttendanceTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onExport={confirmExport} onPrint={confirmPrint} />
        <Analytics charts={dashboard?.charts} />
        <ButtonGrid title="Reports" items={reports} onExport={confirmExport} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onDownload={() => confirmExport("pdf", detail)} onPrint={confirmPrint} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this attendance report action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onGenerate, onExport, onPrint }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Reports & Analytics</p><h1 className="mt-1 text-2xl font-black">Attendance Report</h1><p className="mt-1 text-sm font-semibold text-slate-600">Generate daily, weekly, monthly attendance reports, late/half-day reports, absence reports, GPS reports, and payroll-impact attendance data.</p></div><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={onGenerate}>Generate Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={onPrint}><Printer size={16} /> Print Attendance Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Bulk Export</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[["Total Employees", cards.totalEmployees], ["Present Today", cards.presentToday], ["Absent Today", cards.absentToday], ["Late Employees", cards.lateEmployees], ["Half Day Employees", cards.halfDayEmployees], ["On Leave", cards.onLeave], ["Work From Home", cards.workFromHome], ["Average Attendance %", cards.averageAttendance], ["Overtime Hours", cards.overtimeHours], ["Missing Punch Records", cards.missingPunchRecords]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const ButtonGrid = ({ title, items, onExport }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{items.map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-6 xl:grid-cols-11"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "manager", "location", "shift", "attendanceStatus"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key.replace(/([A-Z])/g, " $1")}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Month" value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Year" value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.reportType} onChange={(e) => setFilters((f) => ({ ...f, reportType: e.target.value, page: 1 }))}><option value="">Report Type</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const AttendanceTable = ({ rows, page, pages, setFilters, onView, onExport, onPrint }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Attendance Report Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Report ID", "Employee Name", "Employee ID", "Department", "Designation", "Date / Month", "Shift", "Present Days", "Absent Days", "Leave Days", "Late Marks", "Half Days", "Overtime Hours", "Attendance %", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reportId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.dateMonth}</td><td className="px-3 py-3">{row.shift}</td><td className="px-3 py-3">{row.presentDays}</td><td className="px-3 py-3">{row.absentDays}</td><td className="px-3 py-3">{row.leaveDays}</td><td className="px-3 py-3">{row.lateMarks}</td><td className="px-3 py-3">{row.halfDays}</td><td className="px-3 py-3">{row.overtimeHours}</td><td className="px-3 py-3 font-bold">{row.attendancePercent}%</td><td className="px-3 py-3">{row.attendanceStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onExport("xlsx", row)}>Excel</button><button className="btn-soft px-2" onClick={() => onExport("csv", row)}>CSV</button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>PDF</button><button className="btn-soft px-2" onClick={onPrint}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="16">No attendance reports found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Present vs Absent"><PieChart><Pie data={charts.presentAbsent || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.presentAbsent || []).map((_, index) => <Cell key={index} fill={["#24a148", "#da1e28", "#f1c21b"][index % 3]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Daily Attendance Trend"><LineChart data={charts.dailyTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Monthly Attendance Trend"><LineChart data={charts.monthlyTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#24a148" strokeWidth={2} /></LineChart></Chart><Chart title="Department-wise Attendance"><BarChart data={charts.departmentAttendance || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Late Marks Trend"><LineChart data={charts.lateTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#da1e28" strokeWidth={2} /></LineChart></Chart><Chart title="Half Day Trend"><BarChart data={charts.halfDayTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#f1c21b" /></BarChart></Chart><Chart title="Overtime Trend"><LineChart data={charts.overtimeTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#8a3ffc" strokeWidth={2} /></LineChart></Chart><Chart title="Missing Punch Trend"><LineChart data={charts.missingPunchTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#ff832b" strokeWidth={2} /></LineChart></Chart><Chart title="WFH vs Office Attendance"><BarChart data={charts.wfhOffice || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#4589ff" /></BarChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No attendance report notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-6">{["Employee: Own attendance reports only", "Manager: Team attendance reports", "HR: All attendance reports", "Payroll: Payroll-impact reports", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onDownload, onPrint }) => <Modal title="Attendance Report Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} - ${row.employeeId} - ${row.department}`} /><Info label="Attendance Summary" value={`${row.presentDays} present, ${row.absentDays} absent, ${row.attendancePercent}%`} /><Info label="Daily Breakdown" value={row.dailyBreakdown} /><Info label="Check-in / Check-out Details" value={row.punchDetails} /><Info label="Break Logs" value={row.breakLogs} /><Info label="Leave Impact" value={row.leaveImpact} /><Info label="Late / Half Day Details" value={`${row.lateMarks} late marks, ${row.halfDays} half days`} /><Info label="Overtime Details" value={`${row.overtimeHours} hours`} /><Info label="GPS Details" value={row.gpsDetails} /><Info label="Payroll Impact" value={row.payrollImpact} /><Info label="Approval History" value={row.approvalHistory} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={onPrint}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Attendance Report - ${row.reportId}`, 14, 25); pdf.text(`${row.employeeName} | ${row.employeeId} | ${row.department}`, 14, 35); pdf.text(`Present: ${row.presentDays}, Absent: ${row.absentDays}, Attendance: ${row.attendancePercent}%`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.reportId}</td><td>${row.employeeName}</td><td>${row.department}</td><td>${row.presentDays}</td><td>${row.attendancePercent}%</td></tr>`).join("")}</table></body></html>`;

export default AttendanceReport;
