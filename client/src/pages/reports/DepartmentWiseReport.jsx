import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const reports = ["Department Employee Report", "Department Attendance Report", "Department Leave Report", "Department Payroll Report", "Department Performance Report", "Department Hiring Report", "Department Approval Report"];

const DepartmentWiseReport = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", departmentHead: "", location: "", employeeStatus: "", dateRange: "", month: "", year: "", reportType: "", page: 1, limit: 10, sortOrder: "asc" });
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
      const [dashRes, listRes] = await Promise.all([
        api.get(`/reports/department-wise-report/dashboard?${query}`),
        api.get(`/reports/department-wise-report?${query}`)
      ]);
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
  }, [filters.page, filters.departmentHead, filters.location, filters.employeeStatus, filters.dateRange, filters.month, filters.year, filters.reportType, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.departmentId} ${row.departmentName} ${row.departmentHead}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const confirmAction = (title, action) => setConfirm({ title, action });
  const confirmExport = (format, row = null) => confirmAction(`${format === "pdf" ? "Download PDF" : `Export ${format.toUpperCase()}`} department-wise report?`, () => exportData(format, row));
  const confirmPrint = (row = null) => confirmAction("Print department-wise report?", () => printReport(row));

  const generateReport = async () => {
    try {
      await api.post("/reports/department-wise-report/generate", { filters });
      notify("Department report generated");
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
      setConfirm(null);
    }
  };

  const showDetail = async (row) => {
    try {
      const response = await api.get(`/reports/department-wise-report/${row.id}`);
      setDetail(response.data.data);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format, row = null) => {
    try {
      if (format === "pdf") return downloadPdf(row || rows[0]);
      await api.post("/reports/department-wise-report/export", { format, filters, departmentWiseReportId: row?.id });
      const exportRows = row ? [row] : rows;
      const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
      const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `department-wise-report.${format === "xlsx" ? "xls" : "csv"}`;
      link.click();
      URL.revokeObjectURL(link.href);
      notify(`Department report ${format.toUpperCase()} exported`);
      setConfirm(null);
    } catch (err) {
      notify(err.message, "error");
      setConfirm(null);
    }
  };

  const downloadPdf = async (row = detail) => {
    if (!row) {
      notify("No department report data available", "error");
      setConfirm(null);
      return;
    }
    await api.post("/reports/department-wise-report/export", { format: "pdf", action: "download", departmentWiseReportId: row.id });
    makePdf(row).save(`department-wise-report-${row.departmentId}.pdf`);
    notify("Department report PDF downloaded");
    setConfirm(null);
  };

  const printReport = async (row = null) => {
    try {
      await api.post("/reports/department-wise-report/export", { format: "print", action: "print", departmentWiseReportId: row?.id });
      window.print();
      notify("Department report sent to print");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onGenerate={() => setConfirm({ title: "Generate department-wise report?", action: generateReport })} onExport={confirmExport} onPrint={() => confirmPrint()} />
        <Summary cards={dashboard?.summary} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <ReportTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={showDetail} onExport={confirmExport} onPrint={confirmPrint} />
        <AnalyticsSections rows={dashboard?.analytics} />
        <Charts charts={dashboard?.charts} />
        <ReportButtons onExport={confirmExport} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onDownload={() => confirmExport("pdf", detail)} onExport={confirmExport} onPrint={() => confirmPrint(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this department-wise report action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onGenerate, onExport, onPrint }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Reports & Analytics</p><h1 className="mt-1 text-2xl font-black">Department Wise Report</h1><p className="mt-1 text-sm font-semibold text-slate-600">View department-wise employee count, attendance, leave, payroll, performance, hiring, and HR analytics.</p></div><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={onGenerate}>Generate Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={onPrint}><Printer size={16} /> Print Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Bulk Export</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Departments", cards.totalDepartments], ["Total Employees", cards.totalEmployees], ["Largest Department", cards.largestDepartment], ["Smallest Department", cards.smallestDepartment], ["Average Attendance %", `${cards.averageAttendance ?? 0}%`], ["Total Payroll Cost", formatMoney(cards.totalPayrollCost)], ["Open Positions", cards.openPositions], ["Pending Approvals", cards.pendingApprovals]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-4 xl:grid-cols-8"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Department" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["departmentHead", "location", "employeeStatus", "reportType"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{labelize(key)}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Month" value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Year" value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const ReportTable = ({ rows, page, pages, setFilters, onView, onExport, onPrint }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Department Report Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Department ID", "Department Name", "Department Head", "Total Employees", "Active Employees", "Inactive Employees", "Present Today", "Absent Today", "On Leave", "Average Attendance %", "Payroll Cost", "Open Positions", "Performance Score", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.departmentId}</td><td className="px-3 py-3">{row.departmentName}</td><td className="px-3 py-3">{row.departmentHead}</td><td className="px-3 py-3">{row.totalEmployees}</td><td className="px-3 py-3">{row.activeEmployees}</td><td className="px-3 py-3">{row.inactiveEmployees}</td><td className="px-3 py-3">{row.presentToday}</td><td className="px-3 py-3">{row.absentToday}</td><td className="px-3 py-3">{row.onLeave}</td><td className="px-3 py-3 font-bold">{row.averageAttendance}%</td><td className="px-3 py-3">{formatMoney(row.payrollCost)}</td><td className="px-3 py-3">{row.openPositions}</td><td className="px-3 py-3">{row.performanceScore}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>PDF</button><button className="btn-soft px-2" onClick={() => onExport("xlsx", row)}>Excel</button><button className="btn-soft px-2" onClick={() => onExport("csv", row)}>CSV</button><button className="btn-soft px-2" onClick={() => onPrint(row)}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No department reports found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const AnalyticsSections = ({ rows = [] }) => <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rows.map((item) => <div className="carbon-tile" key={item.title}><p className="text-xs font-bold uppercase text-slate-500">{item.title}</p><p className="mt-2 text-sm font-semibold text-slate-700">{item.value}</p></div>)}</section>;
const Charts = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Department Employee Count"><BarChart data={charts.departmentEmployeeCount || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Department Payroll Cost"><BarChart data={charts.departmentPayrollCost || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#24a148" /></BarChart></Chart><Chart title="Department Attendance %"><LineChart data={charts.departmentAttendance || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Department Leave Usage"><PieChart><Pie data={charts.departmentLeaveUsage || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.departmentLeaveUsage || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28", "#8a3ffc"][index % 5]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Department Hiring Trend"><BarChart data={charts.departmentHiringTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#f1c21b" /></BarChart></Chart><Chart title="Department Performance Score"><LineChart data={charts.departmentPerformanceScore || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#8a3ffc" strokeWidth={2} /></LineChart></Chart><Chart title="Active vs Inactive by Department"><BarChart data={charts.activeInactive || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="active" stackId="a" fill="#24a148" /><Bar dataKey="inactive" stackId="a" fill="#da1e28" /></BarChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const ReportButtons = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{reports.map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">No department report notifications</div>}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Employee: No access unless allowed", "Manager: View own department report", "HR: View all department reports", "Payroll: View payroll-related department reports", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div><div className="mt-3 grid gap-3 md:grid-cols-3">{["Frontend and backend permission checks enabled", "Salary and payroll details masked for unauthorized roles", "Download, export, and print activity captured in audit log"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onDownload, onExport, onPrint }) => <Modal title="Department Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Department Information" value={`${row.departmentName} (${row.departmentId}) - ${row.location}`} /><Info label="Department Head" value={row.departmentHead} /><Info label="Employee List" value={row.employeeList} /><Info label="Attendance Summary" value={row.attendanceSummary} /><Info label="Leave Summary" value={row.leaveSummary} /><Info label="Payroll Summary" value={row.payrollSummary} /><Info label="Recruitment Summary" value={row.recruitmentSummary} /><Info label="Performance Summary" value={row.performanceSummary} /><Info label="Pending Approvals" value={row.approvalSummary} /><Info label="Monthly Trends" value={row.monthlyTrends} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={() => onExport("xlsx", row)}>Export Excel</button><button className="btn-soft" onClick={() => onExport("csv", row)}>Export CSV</button><button className="btn-soft" onClick={onPrint}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const labelize = (value) => value.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
const formatMoney = (value) => value === null || value === undefined ? "Masked" : `INR ${Number(value).toLocaleString("en-IN")}`;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Department Wise Report - ${row.departmentId}`, 14, 25); pdf.text(`${row.departmentName} | Head: ${row.departmentHead}`, 14, 35); pdf.text(`Employees: ${row.totalEmployees} | Attendance: ${row.averageAttendance}% | Payroll: ${formatMoney(row.payrollCost)}`, 14, 45); pdf.text(`Open Positions: ${row.openPositions} | Performance Score: ${row.performanceScore}`, 14, 55); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.departmentId}</td><td>${row.departmentName}</td><td>${row.departmentHead}</td><td>${row.totalEmployees}</td><td>${formatMoney(row.payrollCost)}</td><td>${row.averageAttendance}%</td></tr>`).join("")}</table></body></html>`;

export default DepartmentWiseReport;
