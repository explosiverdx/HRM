import jsPDF from "jspdf";
import { Check, Download, Edit3, Eye, FileDown, Loader2, Printer, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const payoutTypes = ["Performance Bonus", "Sales Incentive", "Attendance Bonus", "Festival Bonus", "Joining Bonus", "Retention Bonus", "Referral Bonus", "Project Bonus", "Overtime Incentive", "Target Achievement Incentive", "Arrears", "Other Incentive"];
const statuses = ["Draft", "Pending Approval", "Approved", "Rejected", "Added to Payroll"];
const blankForm = { employeeName: "", employeeId: "", department: "", designation: "", payoutType: "Performance Bonus", payrollMonth: `${new Date().getMonth() + 1}/${new Date().getFullYear()}`, amount: "", reason: "", performanceRating: "4", targetAchievedPercent: "90", attachmentName: "", effectiveDate: new Date().toISOString().slice(0, 10), taxable: "Yes", recurring: "No", approvalStatus: "Draft", remarks: "" };

const impact = (form) => {
  const amount = Number(form.amount || 0);
  const taxableAmount = form.taxable === "Yes" ? amount : 0;
  const tdsImpact = taxableAmount * 0.1;
  return { amount, taxableAmount, tdsImpact, netPayImpact: amount - tdsImpact, eligible: Number(form.performanceRating || 0) >= 3 && Number(form.targetAchievedPercent || 0) >= 75 };
};

const BonusIncentive = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", payoutType: "", status: "", payrollMonth: "", amountRange: "", approvalStatus: "", page: 1, limit: 10, sortBy: "payrollMonth", sortOrder: "desc" });
  const [form, setForm] = useState(blankForm);
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const computed = useMemo(() => impact(form), [form]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, listRes] = await Promise.all([api.get(`/payroll/bonus-incentive/dashboard?${query}`), api.get(`/payroll/bonus-incentive?${query}`)]);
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
  }, [filters.page, filters.department, filters.designation, filters.payoutType, filters.status, filters.payrollMonth, filters.amountRange, filters.approvalStatus, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeId} ${row.payoutId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.approvalStatus) => {
    if (!form.employeeName || !form.employeeId || !form.amount) {
      notify("Employee name, employee ID, and amount are required", "error");
      return;
    }
    const payload = { ...form, approvalStatus: status, ...computed };
    try {
      if (editing) await api.put(`/payroll/bonus-incentive/${editing.id}`, payload);
      else await api.post("/payroll/bonus-incentive", payload);
      notify(editing ? "Payout updated" : "Payout created");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row, employeeId: row.employeeId || row.employeeCode, taxable: row.taxable ? "Yes" : "No", recurring: row.recurring ? "Yes" : "No", approvalStatus: row.status || row.approvalStatus });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      if (action === "delete") await api.delete(`/payroll/bonus-incentive/${row.id}`);
      else await api.post(`/payroll/bonus-incentive/${row.id}/${action}`, { remarks: `${action} from bonus incentive page` });
      notify(`Payout ${action === "delete" ? "deleted" : `${action}d`}`);
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const exportData = async (format) => {
    if (format === "pdf") return downloadPdf(rows[0]);
    await api.post("/payroll/bonus-incentive/export", { format, filters });
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `bonus-incentive.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Payouts ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text("AlishbaTech Human Resource", 14, 15);
    pdf.setFontSize(11);
    pdf.text(`Bonus / Incentive - ${row.payoutId}`, 14, 25);
    pdf.text(`${row.employeeName} (${row.employeeId})`, 14, 35);
    pdf.text(`${row.payoutType}: ${money(row.amount)} | ${row.status}`, 14, 45);
    pdf.save(`bonus-incentive-${row.payoutId}.pdf`);
    notify("Payout PDF downloaded");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <FormPanel form={form} setForm={setForm} computed={computed} onSave={save} onReset={() => { setForm(blankForm); setEditing(null); }} editing={editing} />
        <PayoutTypes />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <PayoutTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onDownload={downloadPdf} onConfirm={setConfirm} />
        <EligibilityRules />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${action} payout?`, row: detail, action })} onDownload={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this payout action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Payroll</p><h1 className="mt-1 text-2xl font-black">Bonus / Incentive</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage employee bonus, incentives, arrears, performance payouts, approvals, and payroll impact.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Bonus / Incentive Report</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Bonus Amount", money(cards.totalBonusAmount)], ["Total Incentive Amount", money(cards.totalIncentiveAmount)], ["Pending Approvals", cards.pendingApprovals], ["Approved Payouts", cards.approvedPayouts], ["Rejected Payouts", cards.rejectedPayouts], ["Employees Eligible", cards.employeesEligible], ["Performance Payouts", money(cards.performancePayouts)], ["Arrears Amount", money(cards.arrearsAmount)]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, computed, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Bonus / Incentive" : "Add Bonus / Incentive"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4"><Field label="Employee Name"><input className={inputClass} value={form.employeeName} onChange={(e) => setForm((f) => ({ ...f, employeeName: e.target.value }))} /></Field><Field label="Employee ID"><input className={inputClass} value={form.employeeId} onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))} /></Field><Field label="Department"><input className={inputClass} value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} /></Field><Field label="Designation"><input className={inputClass} value={form.designation} onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))} /></Field><Field label="Payout Type"><select className={inputClass} value={form.payoutType} onChange={(e) => setForm((f) => ({ ...f, payoutType: e.target.value }))}>{payoutTypes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Payroll Month"><input className={inputClass} value={form.payrollMonth} onChange={(e) => setForm((f) => ({ ...f, payrollMonth: e.target.value }))} /></Field><Field label="Amount"><input className={inputClass} type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} /></Field><Field label="Performance Rating"><input className={inputClass} type="number" value={form.performanceRating} onChange={(e) => setForm((f) => ({ ...f, performanceRating: e.target.value }))} /></Field><Field label="Target Achieved %"><input className={inputClass} type="number" value={form.targetAchievedPercent} onChange={(e) => setForm((f) => ({ ...f, targetAchievedPercent: e.target.value }))} /></Field><Field label="Effective Date"><input className={inputClass} type="date" value={form.effectiveDate} onChange={(e) => setForm((f) => ({ ...f, effectiveDate: e.target.value }))} /></Field><Field label="Taxable"><select className={inputClass} value={form.taxable} onChange={(e) => setForm((f) => ({ ...f, taxable: e.target.value }))}><option>Yes</option><option>No</option></select></Field><Field label="Recurring"><select className={inputClass} value={form.recurring} onChange={(e) => setForm((f) => ({ ...f, recurring: e.target.value }))}><option>No</option><option>Yes</option></select></Field><Field label="Approval Status"><select className={inputClass} value={form.approvalStatus} onChange={(e) => setForm((f) => ({ ...f, approvalStatus: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Attachment Upload"><input className={inputClass} type="file" onChange={(e) => setForm((f) => ({ ...f, attachmentName: e.target.files?.[0]?.name || "" }))} /></Field><Info label="Eligibility" value={computed.eligible ? "Eligible" : "Review required"} /><Info label="Net Pay Impact" value={money(computed.netPayImpact)} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Reason</span><textarea className={`${inputClass} min-h-[76px]`} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} /></label><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Remarks</span><textarea className={`${inputClass} min-h-[76px]`} value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></label></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}>Save Draft</button><button className="btn-primary" onClick={() => onSave("Pending Approval")}>Submit for Approval</button><button className="btn-soft" onClick={onReset}><X size={16} /> Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const PayoutTypes = () => <section className="carbon-panel"><h2 className="carbon-title">Bonus / Incentive Types</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{payoutTypes.map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-8"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.payoutType} onChange={(e) => setFilters((f) => ({ ...f, payoutType: e.target.value, page: 1 }))}><option value="">Payout Type</option>{payoutTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="Payroll Month" value={filters.payrollMonth} onChange={(e) => setFilters((f) => ({ ...f, payrollMonth: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.amountRange} onChange={(e) => setFilters((f) => ({ ...f, amountRange: e.target.value, page: 1 }))}><option value="">Amount Range</option><option value="0-5000">0 - 5k</option><option value="5000-25000">5k - 25k</option><option value="25000-999999">25k+</option></select><select className={inputClass} value={filters.approvalStatus} onChange={(e) => setFilters((f) => ({ ...f, approvalStatus: e.target.value, page: 1 }))}><option value="">Approval Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const PayoutTable = ({ rows, page, pages, setFilters, onView, onEdit, onDownload, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Bonus / Incentive Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Payout ID", "Employee Name", "Employee ID", "Department", "Designation", "Payout Type", "Amount", "Payroll Month", "Reason", "Status", "Approved By", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.payoutId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.payoutType}</td><td className="px-3 py-3">{money(row.amount)}</td><td className="px-3 py-3">{row.payrollMonth}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.approvedBy || "-"}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button title="Approve" className="btn-soft px-2" onClick={() => onConfirm({ title: "Approve payout?", row, action: "approve" })}><Check size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Reject payout?", row, action: "reject" })}>Reject</button><button title="Delete" className="btn-soft px-2" onClick={() => onConfirm({ title: "Delete payout?", row, action: "delete" })}><Trash2 size={14} /></button><button className="btn-soft px-2" onClick={() => onDownload(row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No payouts found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const EligibilityRules = () => <section className="carbon-panel"><h2 className="carbon-title">Eligibility Rules</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{["Minimum Attendance %", "Performance Rating", "Target Achievement %", "Employment Type", "Joining Date Eligibility", "Department Eligibility", "Manager Recommendation", "HR Approval Required", "Finance Approval Required"].map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-5">{["Payout Created", "Manager Review", "HR Verification", "Finance Approval", "Added to Payroll"].map((item, index) => <div className="border border-[#0f62fe] bg-white p-3 text-center text-sm font-black text-[#0f62fe]" key={item}>{index + 1}. {item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Bonus vs Incentive"><BarChart data={charts.bonusVsIncentive || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#caa642" /></BarChart></Chart><Chart title="Department-wise Payouts"><BarChart data={charts.departmentPayouts || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Monthly Incentive Trend"><LineChart data={charts.monthlyTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Approved vs Rejected Payouts"><PieChart><Pie data={charts.approvalDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.approvalDistribution || []).map((_, index) => <Cell key={index} fill={["#24a148", "#da1e28", "#f1c21b"][index % 3]} />)}</Pie><Tooltip /></PieChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Monthly Bonus Report", "Incentive Report", "Department Payout Report", "Employee Payout History", "Performance Payout Report", "Arrears Report", "Taxable Payout Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No payout notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-7">{["Employee: View own bonus/incentive only", "Manager: Recommend team incentives", "HR: Create and verify payouts", "Payroll: Add approved payouts to salary", "Finance: Approve payout", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onEdit, onAction, onDownload }) => <Modal title="Bonus / Incentive Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Payout Details" value={`${row.payoutType} - ${money(row.amount)} - ${row.reason}`} /><Info label="Eligibility Details" value={row.eligible ? "Eligible" : "Review required"} /><Info label="Performance Details" value={`Rating ${row.performanceRating}, target ${row.targetAchievedPercent}%`} /><Info label="Payroll Impact" value={`Gross +${money(row.amount)}, net +${money(row.netPayImpact)}`} /><Info label="Tax Impact" value={`Taxable ${money(row.taxableAmount)}, TDS ${money(row.tdsImpact)}`} /><Info label="Attachment" value={row.attachmentName || "No attachment"} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ")} /><Info label="Comments" value={row.comments?.map((item) => item.message).join(", ")} /><Info label="Payout History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Salary Slip Component" value={`${row.payoutType} in ${row.payrollMonth}`} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={() => onAction("approve")}>Approve</button><button className="btn-soft" onClick={() => onAction("reject")}>Reject</button><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.payoutId}</td><td>${row.employeeName}</td><td>${row.payoutType}</td><td>${row.amount}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default BonusIncentive;
