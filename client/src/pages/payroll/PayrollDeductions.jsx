import jsPDF from "jspdf";
import { Check, Download, Edit3, Eye, FileDown, Loader2, Printer, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const deductionTypes = ["Provident Fund", "ESI", "Professional Tax", "TDS / Income Tax", "Loan Deduction", "Advance Salary", "Leave Without Pay", "Late Mark Deduction", "Half Day Deduction", "Absence Deduction", "Fine / Penalty", "Insurance Deduction", "Other Deduction"];
const statuses = ["Draft", "Pending Approval", "Approved", "Rejected", "Applied"];
const blankForm = { employeeName: "", employeeId: "", department: "", deductionType: "Provident Fund", payrollMonth: `${new Date().getMonth() + 1}/${new Date().getFullYear()}`, amount: "", reason: "", attachmentName: "", effectiveDate: new Date().toISOString().slice(0, 10), recurring: "No", recurringMonths: "1", approvalStatus: "Draft", remarks: "" };

const calculateDeduction = (form) => {
  const base = Number(form.amount || 0);
  const rule = {
    "Provident Fund": base || 5400,
    ESI: base || 0,
    "Professional Tax": base || 200,
    "TDS / Income Tax": base || 3500,
    "Leave Without Pay": base || 1200,
    "Late Mark Deduction": base || 300,
    "Half Day Deduction": base || 800,
    "Absence Deduction": base || 1500,
    "Loan Deduction": base || 2500,
    "Advance Salary": base || 2000,
  };
  return Number(rule[form.deductionType] ?? base);
};

const PayrollDeductions = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", deductionType: "", status: "", payrollMonth: "", amountRange: "", approvalStatus: "", page: 1, limit: 10, sortBy: "payrollMonth", sortOrder: "desc" });
  const [form, setForm] = useState(blankForm);
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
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
        api.get(`/payroll/deductions/dashboard?${query}`),
        api.get(`/payroll/deductions?${query}`),
      ]);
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
  }, [filters.page, filters.department, filters.deductionType, filters.status, filters.payrollMonth, filters.amountRange, filters.approvalStatus, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeId} ${row.deductionId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);
  const calculatedAmount = useMemo(() => calculateDeduction(form), [form]);

  const save = async (status = form.approvalStatus) => {
    if (!form.employeeName || !form.employeeId || !form.amount) {
      notify("Employee name, employee ID, and amount are required", "error");
      return;
    }
    const payload = { ...form, approvalStatus: status, amount: calculatedAmount };
    try {
      if (editing) await api.put(`/payroll/deductions/${editing.id}`, payload);
      else await api.post("/payroll/deductions", payload);
      notify(editing ? "Deduction updated" : "Deduction created");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row, approvalStatus: row.status || row.approvalStatus, recurring: row.recurring ? "Yes" : "No" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      const method = action === "delete" ? api.delete(`/payroll/deductions/${row.id}`) : api.post(`/payroll/deductions/${row.id}/${action}`, { remarks: `${action} from deductions page` });
      await method;
      notify(`Deduction ${action === "delete" ? "deleted" : `${action}d`}`);
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const exportData = async (format) => {
    if (format === "pdf") return downloadPdf(rows[0]);
    await api.post("/payroll/deductions/export", { format, filters });
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `payroll-deductions.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Deductions ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text("AlishbaTech Human Resource", 14, 15);
    pdf.setFontSize(11);
    pdf.text(`Deduction - ${row.deductionId}`, 14, 25);
    pdf.text(`${row.employeeName} (${row.employeeId})`, 14, 35);
    pdf.text(`${row.deductionType}: ${money(row.amount)} | ${row.status}`, 14, 45);
    pdf.save(`deduction-${row.deductionId}.pdf`);
    notify("Deduction PDF downloaded");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <FormPanel form={form} setForm={setForm} calculatedAmount={calculatedAmount} onSave={save} onReset={() => { setForm(blankForm); setEditing(null); }} editing={editing} />
        <DeductionTypes />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <DeductionsTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onDownload={downloadPdf} onConfirm={setConfirm} />
        <RulesPanel />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${action} deduction?`, row: detail, action })} onDownload={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this deduction action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Payroll</p><h1 className="mt-1 text-2xl font-black">Deductions</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage employee salary deductions including tax, PF, ESI, leave, advance, loan, late marks, and other deductions.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Deduction Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Deductions", money(cards.totalDeductions)], ["Tax Deductions", money(cards.taxDeductions)], ["PF / ESI Deductions", money(cards.pfEsiDeductions)], ["Loan Deductions", money(cards.loanDeductions)], ["Advance Salary Deductions", money(cards.advanceSalaryDeductions)], ["Leave Without Pay Deductions", money(cards.lwpDeductions)], ["Late Deduction Cases", cards.lateDeductionCases], ["Pending Deduction Approvals", cards.pendingDeductionApprovals]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, calculatedAmount, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Deduction" : "Add Deduction"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4"><Field label="Employee Name"><input className={inputClass} value={form.employeeName} onChange={(e) => setForm((f) => ({ ...f, employeeName: e.target.value }))} /></Field><Field label="Employee ID"><input className={inputClass} value={form.employeeId} onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))} /></Field><Field label="Department"><input className={inputClass} value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} /></Field><Field label="Deduction Type"><select className={inputClass} value={form.deductionType} onChange={(e) => setForm((f) => ({ ...f, deductionType: e.target.value }))}>{deductionTypes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Payroll Month"><input className={inputClass} value={form.payrollMonth} onChange={(e) => setForm((f) => ({ ...f, payrollMonth: e.target.value }))} /></Field><Field label="Amount"><input className={inputClass} type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></Field><Field label="Effective Date"><input className={inputClass} type="date" value={form.effectiveDate} onChange={(e) => setForm((f) => ({ ...f, effectiveDate: e.target.value }))} /></Field><Field label="Recurring Deduction"><select className={inputClass} value={form.recurring} onChange={(e) => setForm((f) => ({ ...f, recurring: e.target.value }))}><option>No</option><option>Yes</option></select></Field><Field label="Recurring Months"><input className={inputClass} type="number" value={form.recurringMonths} onChange={(e) => setForm((f) => ({ ...f, recurringMonths: e.target.value }))} /></Field><Field label="Approval Status"><select className={inputClass} value={form.approvalStatus} onChange={(e) => setForm((f) => ({ ...f, approvalStatus: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Attachment Upload"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachmentName: e.target.files?.[0]?.name || "" }))} /></Field><Info label="Auto Calculated Deduction" value={money(calculatedAmount)} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Reason</span><textarea className={`${inputClass} min-h-[76px]`} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} /></label><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Remarks</span><textarea className={`${inputClass} min-h-[76px]`} value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></label></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-primary" onClick={() => onSave("Pending Approval")}>Submit for Approval</button><button className="btn-soft" onClick={onReset}><X size={16} /> Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const DeductionTypes = () => <section className="carbon-panel"><h2 className="carbon-title">Deduction Types</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{deductionTypes.map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-7"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label><select className={inputClass} value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value, page: 1 }))}><option value="">Department</option>{[...new Set(rows.map((row) => row.department).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.deductionType} onChange={(e) => setFilters((f) => ({ ...f, deductionType: e.target.value, page: 1 }))}><option value="">Deduction Type</option>{deductionTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Payroll Month" value={filters.payrollMonth} onChange={(e) => setFilters((f) => ({ ...f, payrollMonth: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.amountRange} onChange={(e) => setFilters((f) => ({ ...f, amountRange: e.target.value, page: 1 }))}><option value="">Amount Range</option><option value="0-1000">0 - 1k</option><option value="1000-5000">1k - 5k</option><option value="5000-999999">5k+</option></select><select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const DeductionsTable = ({ rows, page, pages, setFilters, onView, onEdit, onDownload, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Deductions Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Deduction ID", "Employee Name", "Employee ID", "Department", "Deduction Type", "Amount", "Payroll Month", "Reason", "Status", "Approved By", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.deductionId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.deductionType}</td><td className="px-3 py-3">{money(row.amount)}</td><td className="px-3 py-3">{row.payrollMonth}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.approvedBy || "-"}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button title="Approve" className="btn-soft px-2" onClick={() => onConfirm({ title: "Approve deduction?", row, action: "approve" })}><Check size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reject deduction?", row, action: "reject" })}>Reject</button><button title="Delete" className="btn-soft px-2" onClick={() => onConfirm({ title: "Delete deduction?", row, action: "delete" })}><Trash2 size={14} /></button><button className="btn-soft px-2" onClick={() => onDownload(row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="11">No deductions found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const RulesPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Auto Deduction Rules</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{["PF", "ESI", "Professional Tax", "TDS", "Leave Without Pay", "Late Mark Deduction", "Half Day Deduction", "Absence Deduction", "Loan EMI", "Advance Salary Recovery"].map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Deduction Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-5">{["Deduction Created", "Payroll Review", "HR Verification", "Finance Approval", "Applied in Salary"].map((item, index) => <div className="border border-[#0f62fe] bg-white p-3 text-center text-sm font-black text-[#0f62fe]" key={item}>{index + 1}. {item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Deduction Type Distribution"><PieChart><Pie data={charts.typeDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.typeDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Monthly Deduction Trend"><LineChart data={charts.monthlyTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Department-wise Deductions"><BarChart data={charts.departmentDeductions || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Tax vs Non-Tax Deductions"><BarChart data={charts.taxVsNonTax || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#c7352d" /></BarChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Monthly Deduction Report", "Employee Deduction Report", "Tax Deduction Report", "PF / ESI Deduction Report", "Loan Deduction Report", "LOP Deduction Report", "Late Deduction Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No deduction notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Employee: View own deductions only", "HR: View and request deductions", "Payroll: Create and apply deductions", "Finance: Approve deductions", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onEdit, onAction, onDownload }) => <Modal title="Deduction Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Deduction Details" value={`${row.deductionType} - ${money(row.amount)} - ${row.reason}`} /><Info label="Payroll Impact" value={`Payroll month ${row.payrollMonth}, status ${row.status}`} /><Info label="Salary Slip Impact" value={`Net salary reduced by ${money(row.amount)}`} /><Info label="Recurring Schedule" value={row.recurring ? `${row.recurringMonths} month(s)` : "Not recurring"} /><Info label="Attachment" value={row.attachmentName || "No attachment"} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ")} /><Info label="Comments" value={row.comments?.map((item) => item.message).join(", ")} /><Info label="Deduction History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={() => onAction("approve")}>Approve</button><button className="btn-soft" onClick={() => onAction("reject")}>Reject</button><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.deductionId}</td><td>${row.employeeName}</td><td>${row.deductionType}</td><td>${row.amount}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default PayrollDeductions;
