import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Mail, Printer, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const months = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: new Date(2026, i, 1).toLocaleString("en-US", { month: "long" }) }));
const blankEmail = { employeeEmail: "", cc: "", subject: "Your payslip is available", message: "Please find your payslip attached.", attachmentPdf: true };

const PayslipDownload = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", employeeId: "", department: "", designation: "", month: "", year: new Date().getFullYear(), financialYear: "2026-2027", payslipStatus: "", salaryStatus: "", page: 1, limit: 10, sortBy: "generatedDate", sortOrder: "desc" });
  const [detail, setDetail] = useState(null);
  const [history, setHistory] = useState(null);
  const [emailRow, setEmailRow] = useState(null);
  const [emailForm, setEmailForm] = useState(blankEmail);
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
      const [dashRes, listRes] = await Promise.all([api.get(`/payroll/payslip-download/dashboard?${query}`), api.get(`/payroll/payslip-download?${query}`)]);
      setDashboard(dashRes.data.data);
      setData(listRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.employeeId, filters.department, filters.designation, filters.month, filters.year, filters.financialYear, filters.payslipStatus, filters.salaryStatus, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeId} ${row.payslipId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const downloadPdf = async (row = detail) => {
    if (!row) return;
    await api.get(`/payroll/payslip-download/${row.id}/pdf`);
    makePdf(row).save(`payslip-${row.employeeId}-${row.month}-${row.year}.pdf`);
    notify("Payslip downloaded");
    loadAll();
  };

  const runPost = async (url, body, message) => {
    try {
      await api.post(url, body);
      notify(message);
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const openEmail = (row) => {
    setEmailRow(row);
    setEmailForm({ ...blankEmail, employeeEmail: row.employeeEmail || "", subject: `Payslip for ${row.monthName} ${row.year}` });
  };

  const sendEmail = async () => {
    if (!emailForm.employeeEmail) {
      notify("Employee email is required", "error");
      return;
    }
    await runPost(`/payroll/payslip-download/${emailRow.id}/email`, emailForm, "Payslip email sent");
    setEmailRow(null);
  };

  const loadHistory = async (row) => {
    try {
      const res = await api.get(`/payroll/payslip-download/${row.id}/history`);
      setHistory({ row, rows: res.data.data });
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const exportData = async (format) => {
    if (format === "pdf") return downloadPdf(rows[0]);
    await api.post("/payroll/payslip-download/export", { format, filters });
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `payslip-download.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Payslip report ${format.toUpperCase()} exported`);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} onBulk={() => runPost("/payroll/payslip-download/bulk-download", { filters }, "Bulk payslip ZIP queued")} />
        <Summary cards={dashboard?.summary} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <DownloadOptions onBulk={() => runPost("/payroll/payslip-download/bulk-download", { filters, mode: "bulk" }, "Bulk payslip ZIP queued")} onMonth={() => runPost("/payroll/payslip-download/bulk-download", { filters, mode: "month" }, "Month-wise payslips queued")} onEmployee={() => runPost("/payroll/payslip-download/bulk-download", { filters, mode: "employee" }, "Employee-wise payslips queued")} onDepartment={() => runPost("/payroll/payslip-download/bulk-download", { filters, mode: "department" }, "Department-wise payslips queued")} />
        <PayslipTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onDownload={(row) => setConfirm({ title: "Download payslip?", action: () => downloadPdf(row) })} onEmail={openEmail} onRegenerate={(row) => setConfirm({ title: "Regenerate payslip?", action: () => runPost(`/payroll/payslip-download/${row.id}/regenerate`, {}, "Payslip regenerated") })} onHistory={loadHistory} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <PreviewModal row={detail} onClose={() => setDetail(null)} onDownload={() => downloadPdf(detail)} />}
      {history && <HistoryModal history={history} onClose={() => setHistory(null)} />}
      {emailRow && <EmailModal form={emailForm} setForm={setEmailForm} onClose={() => setEmailRow(null)} onSend={sendEmail} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this payslip action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport, onBulk }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Payroll</p><h1 className="mt-1 text-2xl font-black">Payslip Download</h1><p className="mt-1 text-sm font-semibold text-slate-600">View, download, print, email, and manage employee payslips and payroll records.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Report</button><button className="btn-primary" onClick={onBulk}><Download size={16} /> Bulk ZIP</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Payslips Generated", cards.totalPayslipsGenerated], ["Payslips Downloaded", cards.payslipsDownloaded], ["Pending Payslips", cards.pendingPayslips], ["Current Month Payslips", cards.currentMonthPayslips], ["Salary Released", cards.salaryReleased], ["Email Sent", cards.emailSent], ["Failed Downloads", cards.failedDownloads], ["Payroll Month Status", cards.payrollMonthStatus || "Open"]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-9"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label><input className={inputClass} placeholder="Employee ID" value={filters.employeeId} onChange={(e) => setFilters((f) => ({ ...f, employeeId: e.target.value, page: 1 }))} />{["department", "designation"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, page: 1 }))}><option value="">Month</option>{months.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select><input className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))} /><input className={inputClass} value={filters.financialYear} onChange={(e) => setFilters((f) => ({ ...f, financialYear: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.payslipStatus} onChange={(e) => setFilters((f) => ({ ...f, payslipStatus: e.target.value, page: 1 }))}><option value="">Payslip Status</option><option>Generated</option><option>Pending</option><option>Failed</option></select><select className={inputClass} value={filters.salaryStatus} onChange={(e) => setFilters((f) => ({ ...f, salaryStatus: e.target.value, page: 1 }))}><option value="">Salary Status</option><option>Released</option><option>Paid</option><option>Pending</option></select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const DownloadOptions = ({ onBulk, onMonth, onEmployee, onDepartment }) => <section className="carbon-panel"><h2 className="carbon-title">Download Options</h2><div className="mt-3 flex flex-wrap gap-2"><button className="btn-soft" onClick={onBulk}>Bulk Payslip ZIP</button><button className="btn-soft" onClick={onMonth}>Month-wise Payslip</button><button className="btn-soft" onClick={onEmployee}>Employee-wise Payslip</button><button className="btn-soft" onClick={onDepartment}>Department-wise Payslip</button><button className="btn-soft" onClick={() => window.print()}>Print Payslip</button></div></section>;
const PayslipTable = ({ rows, page, pages, setFilters, onView, onDownload, onEmail, onRegenerate, onHistory }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Payslip Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Payslip ID", "Employee Name", "Employee ID", "Department", "Designation", "Month", "Year", "Gross Salary", "Total Deductions", "Net Salary", "Generated Date", "Download Status", "Salary Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.payslipId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.monthName}</td><td className="px-3 py-3">{row.year}</td><td className="px-3 py-3">{money(row.grossSalary)}</td><td className="px-3 py-3">{money(row.totalDeductions)}</td><td className="px-3 py-3 font-bold">{money(row.netSalary)}</td><td className="px-3 py-3">{new Date(row.generatedDate).toLocaleDateString()}</td><td className="px-3 py-3">{row.downloadStatus}</td><td className="px-3 py-3">{row.salaryStatus}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onDownload(row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button><button title="Email" className="btn-soft px-2" onClick={() => onEmail(row)}><Mail size={14} /></button><button title="Regenerate" className="btn-soft px-2" onClick={() => onRegenerate(row)}><RefreshCw size={14} /></button><button className="btn-soft px-2" onClick={() => onHistory(row)}>History</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No payslips found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const PreviewModal = ({ row, onClose, onDownload }) => <Modal title="Payslip Preview" onClose={onClose}><div className="print:bg-white"><div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4"><div><h2 className="text-xl font-black">AlishbaTech Human Resource</h2><p className="text-sm font-semibold text-slate-600">Hyderabad HQ, Telangana, India</p><p className="text-xs font-bold text-slate-500">CIN/GST/PAN: Available on request</p></div><div className="grid h-16 w-16 place-items-center border border-slate-200 text-lg font-black text-[#0f62fe]">AT</div></div><div className="mt-4 grid gap-3 md:grid-cols-4"><Info label="Employee Name" value={row.employeeName} /><Info label="Employee ID" value={row.employeeId} /><Info label="Department" value={row.department} /><Info label="Designation" value={row.designation} /><Info label="Joining Date" value={new Date(row.joiningDate).toLocaleDateString()} /><Info label="Pay Period" value={`${row.monthName} ${row.year}`} /><Info label="Paid / LOP Days" value={`${row.paidDays} / ${row.lopDays}`} /><Info label="Bank Name" value={row.bankName} /><Info label="Bank Account" value={row.maskedBankAccount} /><Info label="PAN" value={row.maskedPan} /><Info label="UAN / PF" value={`${row.maskedUan} / ${row.maskedPfNumber}`} /><Info label="ESIC" value={row.maskedEsicNumber} /></div><div className="mt-4 grid gap-4 lg:grid-cols-2"><ComponentTable title="Earnings" rows={row.earnings || []} /><ComponentTable title="Deductions" rows={row.deductions || []} /></div><div className="mt-4 grid gap-3 md:grid-cols-4"><Info label="Gross Earnings" value={money(row.grossSalary)} /><Info label="Total Deductions" value={money(row.totalDeductions)} /><Info label="Net Pay" value={money(row.netSalary)} /><Info label="Net Pay in Words" value={row.netPayWords} /></div><div className="mt-5 border-t border-slate-200 pt-4 text-sm font-semibold text-slate-600"><p>This is a system generated payslip.</p><p className="mt-3 font-black text-slate-900">HR / Payroll Signature</p></div></div><div className="mt-5 flex justify-end gap-2"><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const ComponentTable = ({ title, rows }) => <div className="border border-slate-200 bg-white"><h3 className="border-b border-slate-200 px-3 py-2 font-black">{title}</h3><table className="min-w-full text-left text-sm"><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.component}><td className="px-3 py-2">{row.component}</td><td className="px-3 py-2 font-bold">{money(row.amount)}</td></tr>)}</tbody></table></div>;
const HistoryModal = ({ history, onClose }) => <Modal title="Download History" onClose={onClose}><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Download Date", "Downloaded By", "IP Address", "Device", "Payslip Month", "Status"].map((item) => <th className="px-3 py-2" key={item}>{item}</th>)}</tr></thead><tbody>{history.rows.length ? history.rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-2">{new Date(row.downloadDate).toLocaleString()}</td><td className="px-3 py-2">{row.downloadedBy}</td><td className="px-3 py-2">{row.ipAddress}</td><td className="px-3 py-2">{row.device}</td><td className="px-3 py-2">{row.payslipMonth}</td><td className="px-3 py-2">{row.status}</td></tr>) : <tr><td className="px-3 py-6 text-center text-slate-500" colSpan="6">No download history found</td></tr>}</tbody></table></div></Modal>;
const EmailModal = ({ form, setForm, onClose, onSend }) => <Modal title="Email Payslip" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Field label="Employee Email"><input className={inputClass} value={form.employeeEmail} onChange={(e) => setForm((f) => ({ ...f, employeeEmail: e.target.value }))} /></Field><Field label="CC"><input className={inputClass} value={form.cc} onChange={(e) => setForm((f) => ({ ...f, cc: e.target.value }))} /></Field><Field label="Subject"><input className={inputClass} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} /></Field><Info label="Attachment PDF" value={form.attachmentPdf ? "Attached" : "Not attached"} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Message</span><textarea className={`${inputClass} min-h-[90px]`} value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} /></label></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSend}>Send Email</button></div></Modal>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Monthly Payslip Download Report", "Employee Payslip Report", "Department Payslip Report", "Pending Payslip Report", "Email Sent Report", "Download Audit Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No payslip notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Employee: Own payslips only", "HR: View permitted payslips", "Payroll: Generate, download, email and manage", "Finance: View released payslips", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Payslip - ${row.monthName} ${row.year}`, 14, 25); pdf.text(`${row.employeeName} (${row.employeeId})`, 14, 35); pdf.text(`Gross: ${money(row.grossSalary)} | Deductions: ${money(row.totalDeductions)} | Net: ${money(row.netSalary)}`, 14, 45); return pdf; };
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.payslipId}</td><td>${row.employeeName}</td><td>${row.grossSalary}</td><td>${row.totalDeductions}</td><td>${row.netSalary}</td><td>${row.salaryStatus}</td></tr>`).join("")}</table></body></html>`;

export default PayslipDownload;
