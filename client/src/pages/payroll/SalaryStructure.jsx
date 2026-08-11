import jsPDF from "jspdf";
import { Check, Download, Edit3, Eye, FileDown, Loader2, Printer, RefreshCw, Search, Send, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const statuses = ["Draft", "HR Review", "Finance Approval", "Admin Approval", "Active", "Rejected"];
const employmentTypes = ["Full Time", "Part Time", "Contract", "Intern"];
const components = {
  earnings: ["Basic Salary", "HRA", "Conveyance Allowance", "Medical Allowance", "Special Allowance", "Performance Allowance", "Bonus", "Incentive", "Overtime", "Arrears", "Other Earnings"],
  deductions: ["Provident Fund", "ESI", "Professional Tax", "TDS / Income Tax", "Loan Deduction", "Advance Salary", "Leave Without Pay", "Late Deduction", "Other Deductions"],
  benefits: ["Gratuity", "Insurance", "Meal Allowance", "Travel Allowance", "Mobile Allowance", "Internet Allowance"],
};

const blankForm = {
  employeeName: "", employeeCode: "", department: "", designation: "", employmentType: "Full Time", effectiveDate: new Date().toISOString().slice(0, 10),
  ctc: "", basicSalary: "", hra: "", allowances: "", bonus: "", deductions: "", employerPf: "", employeePf: "", esi: "", professionalTax: "", tds: "",
  remarks: "", approvalStatus: "Draft",
};

const calc = (row) => {
  const ctc = Number(row.ctc || 0);
  const basic = Number(row.basicSalary || ctc / 24 || 0);
  const hra = Number(row.hra || basic * 0.4);
  const allowances = Number(row.allowances || 0);
  const bonus = Number(row.bonus || 0);
  const employerPf = Number(row.employerPf || basic * 0.12);
  const employeePf = Number(row.employeePf || basic * 0.12);
  const esi = Number(row.esi || 0);
  const professionalTax = Number(row.professionalTax || 200);
  const tds = Number(row.tds || 0);
  const otherDeductions = Number(row.deductions || 0);
  const grossSalary = basic + hra + allowances + bonus;
  const totalDeductions = employeePf + esi + professionalTax + tds + otherDeductions;
  return { monthlyCtc: ctc / 12, annualCtc: ctc, totalEarnings: grossSalary, grossSalary, totalDeductions, netSalary: grossSalary - totalDeductions, employerContribution: employerPf, employeeContribution: employeePf + esi };
};

const SalaryStructure = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ search: "", department: "", designation: "", employmentType: "", status: "", effectiveDate: "", ctcRange: "", page: 1, limit: 10, sortBy: "effectiveDate", sortOrder: "desc" });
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
        api.get(`/payroll/salary-structure/dashboard?${query}`),
        api.get(`/payroll/salary-structure?${query}`),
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
  }, [filters.page, filters.department, filters.designation, filters.employmentType, filters.status, filters.effectiveDate, filters.ctcRange, filters.sortBy, filters.sortOrder]);

  const calculated = useMemo(() => calc(form), [form]);
  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeCode} ${row.structureId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);

  const save = async (status = form.approvalStatus) => {
    if (!form.employeeName || !form.employeeCode || !form.ctc) {
      notify("Employee name, employee ID, and CTC are required", "error");
      return;
    }
    const payload = { ...form, approvalStatus: status, ...calc(form) };
    try {
      if (editing) await api.put(`/payroll/salary-structure/${editing.id}`, payload);
      else await api.post("/payroll/salary-structure", payload);
      notify(editing ? "Salary structure updated" : "Salary structure created");
      setEditing(null);
      setForm(blankForm);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...blankForm, ...row, employeeCode: row.employeeId || row.employeeCode, approvalStatus: row.status || row.approvalStatus });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runAction = async (row, action) => {
    try {
      await api.post(`/payroll/salary-structure/${row.id}/${action}`, { reason: `${action} from salary structure page` });
      notify(`Salary structure ${action}d`);
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  const exportData = async (format) => {
    if (format === "pdf") return downloadPdf(rows[0]);
    await api.post("/payroll/salary-structure/export", { format, filters });
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `salary-structure.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Salary structure ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text("AlishbaTech Human Resource", 14, 15);
    pdf.setFontSize(11);
    pdf.text(`Salary Structure - ${row.structureId}`, 14, 25);
    pdf.text(`${row.employeeName} (${row.employeeId || row.employeeCode})`, 14, 35);
    pdf.text(`CTC: ${money(row.ctc)} | Gross: ${money(row.grossSalary)} | Net: ${money(row.netSalary)}`, 14, 45);
    pdf.save(`salary-structure-${row.structureId}.pdf`);
    notify("Salary structure PDF downloaded");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <FormPanel form={form} setForm={setForm} calculated={calculated} onSave={save} onReset={() => { setForm(blankForm); setEditing(null); }} editing={editing} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <StructureTable rows={rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={openEdit} onDownload={downloadPdf} onConfirm={setConfirm} />
        <ComponentPanel />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Workflow />
        <Notifications rows={dashboard?.notifications} />
        <AccessSecurity />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { openEdit(detail); setDetail(null); }} onRevise={() => setConfirm({ title: "Revise salary structure?", row: detail, action: "revise" })} onDownload={() => downloadPdf(detail)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this salary structure action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => runAction(confirm.row, confirm.action)}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Payroll</p><h1 className="mt-1 text-2xl font-black">Salary Structure</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage employee salary components, CTC, earnings, deductions, benefits, allowances, and payroll structure.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Salary Structure</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Employees", cards.totalEmployees], ["Active Salary Structures", cards.activeSalaryStructures], ["Pending Approvals", cards.pendingApprovals], ["Average CTC", money(cards.averageCtc)], ["Monthly Payroll Cost", money(cards.monthlyPayrollCost)], ["New Salary Structures", cards.newSalaryStructures], ["Revised Structures", cards.revisedStructures], ["Effective This Month", cards.effectiveThisMonth]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const FormPanel = ({ form, setForm, calculated, onSave, onReset, editing }) => <section className="carbon-panel"><h2 className="carbon-title">{editing ? "Edit Salary Structure" : "Add Salary Structure"}</h2><div className="mt-4 grid gap-3 md:grid-cols-4">{["employeeName", "employeeCode", "department", "designation"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Employment Type"><select className={inputClass} value={form.employmentType} onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))}>{employmentTypes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Effective Date"><input className={inputClass} type="date" value={form.effectiveDate} onChange={(e) => setForm((f) => ({ ...f, effectiveDate: e.target.value }))} /></Field>{["ctc", "basicSalary", "hra", "allowances", "bonus", "deductions", "employerPf", "employeePf", "esi", "professionalTax", "tds"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type="number" value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} /></Field>)}<Field label="Approval Status"><select className={inputClass} value={form.approvalStatus} onChange={(e) => setForm((f) => ({ ...f, approvalStatus: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field><label className="md:col-span-4"><span className="text-xs font-bold uppercase text-slate-500">Remarks</span><textarea className={`${inputClass} min-h-[76px]`} value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></label></div><div className="mt-4 grid gap-3 md:grid-cols-4">{[["Monthly CTC", calculated.monthlyCtc], ["Annual CTC", calculated.annualCtc], ["Gross Salary", calculated.grossSalary], ["Net Salary", calculated.netSalary], ["Total Earnings", calculated.totalEarnings], ["Total Deductions", calculated.totalDeductions], ["Employer Contribution", calculated.employerContribution], ["Employee Contribution", calculated.employeeContribution]].map(([label, value]) => <Info key={label} label={label} value={money(value)} />)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={() => onSave("Draft")}><RefreshCw size={16} /> Save Draft</button><button className="btn-primary" onClick={() => onSave("HR Review")}><Send size={16} /> Submit for Approval</button><button className="btn-soft" onClick={onReset}><X size={16} /> Cancel</button><button className="btn-soft" onClick={onReset}>Reset</button></div></section>;
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-7"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.employmentType} onChange={(e) => setFilters((f) => ({ ...f, employmentType: e.target.value, page: 1 }))}><option value="">Employment Type</option>{employmentTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} type="date" value={filters.effectiveDate} onChange={(e) => setFilters((f) => ({ ...f, effectiveDate: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.ctcRange} onChange={(e) => setFilters((f) => ({ ...f, ctcRange: e.target.value, page: 1 }))}><option value="">CTC Range</option><option value="0-600000">0 - 6L</option><option value="600000-1200000">6L - 12L</option><option value="1200000-99999999">12L+</option></select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const StructureTable = ({ rows, page, pages, setFilters, onView, onEdit, onDownload, onConfirm }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Salary Structure Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {page}</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Structure ID", "Employee Name", "Employee ID", "Department", "Designation", "Employment Type", "CTC", "Gross Salary", "Net Salary", "Effective Date", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.structureId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId || row.employeeCode}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.employmentType}</td><td className="px-3 py-3">{money(row.ctc)}</td><td className="px-3 py-3">{money(row.grossSalary)}</td><td className="px-3 py-3">{money(row.netSalary)}</td><td className="px-3 py-3">{new Date(row.effectiveDate).toLocaleDateString()}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button className="btn-soft px-2" onClick={() => onConfirm({ title: "Revise salary structure?", row, action: "revise" })}>Revise</button><button title="Approve" className="btn-soft px-2" onClick={() => onConfirm({ title: "Approve salary structure?", row, action: "approve" })}><Check size={14} /></button><button className="btn-soft px-2" onClick={() => onDownload(row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="12">No salary structures found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const ComponentPanel = () => <section className="grid gap-4 lg:grid-cols-3">{Object.entries(components).map(([title, items]) => <div className="carbon-panel" key={title}><h2 className="carbon-title capitalize">{title}</h2><div className="mt-3 grid gap-2">{items.map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></div>)}</section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Department-wise Payroll Cost"><BarChart data={charts.departmentCost || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="CTC Distribution"><PieChart><Pie data={charts.ctcDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.ctcDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28"][index % 4]} />)}</Pie><Tooltip /></PieChart></Chart><Chart title="Gross vs Net Salary"><BarChart data={charts.grossNet || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="gross" fill="#0f62fe" /><Bar dataKey="net" fill="#24a148" /></BarChart></Chart><Chart title="Monthly Payroll Cost Trend"><LineChart data={charts.monthlyCost || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{["Salary Structure Report", "Department Salary Report", "CTC Report", "Salary Revision Report", "Allowance Report", "Deduction Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-5">{["Payroll Draft", "HR Review", "Finance Approval", "Admin Approval", "Active"].map((item, index) => <div className="border border-[#0f62fe] bg-white p-3 text-center text-sm font-black text-[#0f62fe]" key={item}>{index + 1}. {item}</div>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No salary structure notifications" />}</div></section>;
const AccessSecurity = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-7">{["Employee: View own salary structure only", "Manager: No salary access unless allowed", "HR: View and create salary structures", "Payroll: Full salary structure access", "Finance: Approve salary structures", "Admin: Full access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onEdit, onRevise, onDownload }) => <Modal title="Salary Structure Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId || row.employeeCode}) - ${row.department}`} /><Info label="Salary Components" value={`${components.earnings.length} earnings, ${components.deductions.length} deductions, ${components.benefits.length} benefits`} /><Info label="Earnings Breakdown" value={money(row.totalEarnings || row.grossSalary)} /><Info label="Deductions Breakdown" value={money(row.totalDeductions)} /><Info label="Benefits" value={components.benefits.join(", ")} /><Info label="CTC Breakdown" value={`Annual ${money(row.ctc)} | Monthly ${money(Number(row.ctc || 0) / 12)}`} /><Info label="Net Pay Calculation" value={`${money(row.grossSalary)} - ${money(row.totalDeductions)} = ${money(row.netSalary)}`} /><Info label="Effective Date" value={new Date(row.effectiveDate).toLocaleDateString()} /><Info label="Revision History" value={row.revisions?.map((item) => `${item.revisionId}: ${money(item.previousCtc)} to ${money(item.newCtc)}`).join(", ")} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ")} /><Info label="Comments" value={row.history?.map((item) => item.notes).filter(Boolean).join(", ")} /></div><h3 className="mt-5 font-black">Revision History</h3><RevisionTable rows={row.revisions || []} /><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit</button><button className="btn-soft" onClick={onRevise}>Revise Structure</button><button className="btn-primary" onClick={onDownload}>Download PDF</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const RevisionTable = ({ rows }) => <div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Revision ID", "Previous CTC", "New CTC", "Change Percentage", "Effective Date", "Reason", "Approved By", "Status"].map((item) => <th className="px-3 py-2" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id || row.revisionId}><td className="px-3 py-2">{row.revisionId}</td><td className="px-3 py-2">{money(row.previousCtc)}</td><td className="px-3 py-2">{money(row.newCtc)}</td><td className="px-3 py-2">{row.changePercentage}%</td><td className="px-3 py-2">{new Date(row.effectiveDate).toLocaleDateString()}</td><td className="px-3 py-2">{row.reason}</td><td className="px-3 py-2">{row.approvedBy}</td><td className="px-3 py-2">{row.status}</td></tr>) : <tr><td className="px-3 py-4 text-center text-slate-500" colSpan="8">No revisions yet</td></tr>}</tbody></table></div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.structureId}</td><td>${row.employeeName}</td><td>${row.ctc}</td><td>${row.grossSalary}</td><td>${row.netSalary}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default SalaryStructure;
