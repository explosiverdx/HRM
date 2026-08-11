import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Mail, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const categories = ["Monthly Payroll Report", "Employee Payroll Report", "Department Payroll Report", "Salary Structure Report", "Deduction Report", "Bonus / Incentive Report", "Payslip Report", "Tax Report", "PF / ESI Report", "Bank Transfer Report", "Pending Payout Report", "Paid Salary History"];

const PayrollReport = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [pending, setPending] = useState([]);
  const [paidHistory, setPaidHistory] = useState([]);
  const [filters, setFilters] = useState({ search: "", employeeId: "", department: "", designation: "", payrollMonth: "", year: new Date().getFullYear(), financialYear: "2026-2027", paymentStatus: "", payslipStatus: "", salaryRange: "", page: 1, limit: 10, sortBy: "payrollMonth", sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [emailRow, setEmailRow] = useState(null);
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
      const [dashRes, listRes, pendingRes, paidRes] = await Promise.all([
        api.get(`/payroll/payroll-report/dashboard?${query}`),
        api.get(`/payroll/payroll-report?${query}`),
        api.get(`/payroll/payroll-report/pending-payouts?${query}`),
        api.get(`/payroll/payroll-report/paid-history?${query}`),
      ]);
      setDashboard(dashRes.data.data);
      setData(listRes.data.data);
      setPending(pendingRes.data.data);
      setPaidHistory(paidRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.employeeId, filters.department, filters.designation, filters.payrollMonth, filters.year, filters.financialYear, filters.paymentStatus, filters.payslipStatus, filters.salaryRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeId} ${row.reportId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const exportData = async (format, row = null) => {
    if (format === "pdf") return downloadPdf(row || rows[0]);
    await api.post("/payroll/payroll-report/export", { format, filters, reportId: row?.id });
    const exportRows = row ? [row] : rows;
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `payroll-report.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Payroll report ${format.toUpperCase()} exported`);
  };

  const downloadPdf = async (row = detail) => {
    if (!row) return;
    await api.post("/payroll/payroll-report/export", { format: "pdf", reportId: row.id });
    makePdf(row).save(`payroll-report-${row.reportId}.pdf`);
    notify("Payroll report PDF downloaded");
  };

  const emailReport = async (row) => {
    await api.post("/payroll/payroll-report/email", { reportId: row.id, employeeEmail: row.employeeEmail });
    notify("Payroll report emailed");
    setEmailRow(null);
  };

  const generateReport = async () => {
    await api.post("/payroll/payroll-report/generate", { filters });
    notify("Payroll report generated");
    setConfirm(null);
    loadAll();
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} onGenerate={() => setConfirm({ title: "Generate payroll report?", action: generateReport })} />
        <Summary cards={dashboard?.summary} />
        <Categories onExport={exportData} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <ReportTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onExport={exportData} onEmail={setEmailRow} />
        <PendingPayouts rows={pending} onView={setDetail} onDownload={downloadPdf} />
        <PaidHistory rows={paidHistory} />
        <Analytics charts={dashboard?.charts} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onDownload={() => downloadPdf(detail)} onExport={() => exportData("xlsx", detail)} onEmail={() => setEmailRow(detail)} />}
      {emailRow && <Modal title="Email Report" onClose={() => setEmailRow(null)}><p className="text-sm font-semibold text-slate-600">Send payroll report to {emailRow.employeeName}?</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setEmailRow(null)}>Cancel</button><button className="btn-primary" onClick={() => emailReport(emailRow)}>Email</button></div></Modal>}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this payroll report action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport, onGenerate }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Payroll</p><h1 className="mt-1 text-2xl font-black">Payroll Report</h1><p className="mt-1 text-sm font-semibold text-slate-600">View payroll reports, pending payouts, paid salary history, deductions, bonuses, payslips, and monthly payroll analytics.</p></div><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={onGenerate}>Generate Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Excel Export</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> CSV Export</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> PDF Download</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Report</button><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Bulk Export</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Payroll Cost", money(cards.totalPayrollCost)], ["Total Employees Paid", cards.totalEmployeesPaid], ["Pending Payouts", cards.pendingPayouts], ["Paid Salaries", money(cards.paidSalaries)], ["Total Deductions", money(cards.totalDeductions)], ["Total Bonus / Incentive", money(cards.totalBonusIncentive)], ["Payslips Generated", cards.payslipsGenerated], ["Failed Payments", cards.failedPayments]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Categories = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Report Categories</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{categories.map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label><input className={inputClass} placeholder="Employee ID" value={filters.employeeId} onChange={(e) => setFilters((f) => ({ ...f, employeeId: e.target.value, page: 1 }))} />{["department", "designation"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<input className={inputClass} placeholder="Payroll Month" value={filters.payrollMonth} onChange={(e) => setFilters((f) => ({ ...f, payrollMonth: e.target.value, page: 1 }))} /><input className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))} /><input className={inputClass} value={filters.financialYear} onChange={(e) => setFilters((f) => ({ ...f, financialYear: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.paymentStatus} onChange={(e) => setFilters((f) => ({ ...f, paymentStatus: e.target.value, page: 1 }))}><option value="">Payment Status</option><option>Paid</option><option>Pending</option><option>Failed</option><option>On Hold</option></select><select className={inputClass} value={filters.payslipStatus} onChange={(e) => setFilters((f) => ({ ...f, payslipStatus: e.target.value, page: 1 }))}><option value="">Payslip Status</option><option>Generated</option><option>Pending</option><option>Failed</option></select><select className={inputClass} value={filters.salaryRange} onChange={(e) => setFilters((f) => ({ ...f, salaryRange: e.target.value, page: 1 }))}><option value="">Salary Range</option><option value="0-50000">0 - 50k</option><option value="50000-100000">50k - 1L</option><option value="100000-9999999">1L+</option></select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const ReportTable = ({ rows, page, pages, setFilters, onView, onExport, onEmail }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Payroll Report Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Report ID", "Employee Name", "Employee ID", "Department", "Designation", "Payroll Month", "Gross Salary", "Total Deductions", "Bonus / Incentive", "Net Salary", "Payment Status", "Payslip Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.reportId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.payrollMonth}</td><td className="px-3 py-3">{money(row.grossSalary)}</td><td className="px-3 py-3">{money(row.totalDeductions)}</td><td className="px-3 py-3">{money(row.bonusIncentive)}</td><td className="px-3 py-3 font-bold">{money(row.netSalary)}</td><td className="px-3 py-3">{row.paymentStatus}</td><td className="px-3 py-3">{row.payslipStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onExport("pdf", row)}>PDF</button><button className="btn-soft px-2" onClick={() => onExport("xlsx", row)}>Excel</button><button className="btn-soft px-2" onClick={() => onExport("csv", row)}>CSV</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button><button title="Email" className="btn-soft px-2" onClick={() => onEmail(row)}><Mail size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="13">No payroll reports found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const PendingPayouts = ({ rows, onView, onDownload }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Pending Payouts</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Employee Name", "Employee ID", "Department", "Payroll Month", "Net Pay", "Reason Pending", "Approval Status", "Payment Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.payrollMonth}</td><td className="px-3 py-3">{money(row.netSalary)}</td><td className="px-3 py-3">{row.reasonPending}</td><td className="px-3 py-3">{row.approvalStatus}</td><td className="px-3 py-3">{row.paymentStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}>View</button><button className="btn-soft px-2">Approve</button><button className="btn-soft px-2">Hold</button><button className="btn-soft px-2">Release</button><button className="btn-soft px-2" onClick={() => onDownload(row)}>Download</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="9">No pending payouts</td></tr>}</tbody></table></div></section>;
const PaidHistory = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Paid Salary History</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Employee Name", "Employee ID", "Payroll Month", "Payment Date", "Gross Salary", "Deductions", "Net Salary", "Payment Mode", "Transaction ID", "Status"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.payrollMonth}</td><td className="px-3 py-3">{new Date(row.paymentDate).toLocaleDateString()}</td><td className="px-3 py-3">{money(row.grossSalary)}</td><td className="px-3 py-3">{money(row.totalDeductions)}</td><td className="px-3 py-3">{money(row.netSalary)}</td><td className="px-3 py-3">{row.paymentMode}</td><td className="px-3 py-3">{row.transactionId}</td><td className="px-3 py-3">{row.paymentStatus}</td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="10">No paid salary history</td></tr>}</tbody></table></div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Monthly Payroll Cost Trend"><LineChart data={charts.costTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Department-wise Payroll Cost"><BarChart data={charts.departmentCost || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Gross vs Net Salary"><BarChart data={charts.grossNet || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="gross" fill="#0f62fe" /><Bar dataKey="net" fill="#24a148" /></BarChart></Chart><Chart title="Payment Status Distribution"><PieChart><Pie data={charts.paymentStatus || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.paymentStatus || []).map((_, index) => <Cell key={index} fill={["#24a148", "#f1c21b", "#da1e28"][index % 3]} />)}</Pie><Tooltip /></PieChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const DetailModal = ({ row, onClose, onDownload, onExport, onEmail }) => <Modal title="Payroll Report Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Salary Structure" value={`Gross ${money(row.grossSalary)}, Net ${money(row.netSalary)}`} /><Info label="Earnings Breakdown" value={row.earningsBreakdown} /><Info label="Deductions Breakdown" value={money(row.totalDeductions)} /><Info label="Bonus / Incentive Details" value={money(row.bonusIncentive)} /><Info label="Attendance Impact" value={row.attendanceImpact} /><Info label="Leave / LOP Impact" value={row.lopImpact} /><Info label="Tax Details" value={row.taxDetails} /><Info label="Bank Payment Details" value={`${row.paymentMode} - ${row.maskedBankAccount} - ${row.transactionId}`} /><Info label="Payslip Details" value={row.payslipStatus} /><Info label="Approval History" value={row.approvalHistory} /><Info label="Download History" value={row.downloadHistory} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={onExport}>Export Excel</button><button className="btn-soft" onClick={() => window.print()}>Print</button><button className="btn-soft" onClick={onEmail}>Email</button></div></Modal>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No payroll report notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Employee: Own payroll history only", "HR: View permitted payroll reports", "Payroll: Full report access", "Finance: Payment and bank transfer reports", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Payroll Report - ${row.reportId}`, 14, 25); pdf.text(`${row.employeeName} (${row.employeeId})`, 14, 35); pdf.text(`Gross: ${money(row.grossSalary)} | Deductions: ${money(row.totalDeductions)} | Net: ${money(row.netSalary)}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.reportId}</td><td>${row.employeeName}</td><td>${row.grossSalary}</td><td>${row.totalDeductions}</td><td>${row.netSalary}</td><td>${row.paymentStatus}</td></tr>`).join("")}</table></body></html>`;

export default PayrollReport;
