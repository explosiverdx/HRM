import jsPDF from "jspdf";
import { Check, Download, Edit3, Eye, FileDown, Loader2, PauseCircle, PlayCircle, Printer, RefreshCw, Search, Send, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
const statuses = ["Draft", "Generated", "Pending Review", "Pending HR Approval", "Pending Finance Approval", "Approved", "On Hold", "Released", "Paid", "Rejected"];
const cycles = ["Regular", "Off Cycle", "Final Settlement", "Arrears"];
const employmentTypes = ["Full Time", "Part Time", "Contract", "Intern"];

const initialFilters = {
  month: new Date().getMonth() + 1,
  year: new Date().getFullYear(),
  payrollCycle: "Regular",
  department: "",
  location: "",
  employmentType: "",
  salaryStatus: "",
  designation: "",
  netSalaryRange: "",
  search: "",
  page: 1,
  limit: 10,
  sortBy: "employeeName",
  sortOrder: "asc",
};

const GenerateSalary = () => {
  const [dashboard, setDashboard] = useState(null);
  const [data, setData] = useState({ rows: [], total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState(initialFilters);
  const [selected, setSelected] = useState([]);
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

  const query = () => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [dashRes, listRes] = await Promise.all([
        api.get(`/payroll/generate-salary/dashboard?${query()}`),
        api.get(`/payroll/generate-salary?${query()}`),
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
  }, [filters.page, filters.month, filters.year, filters.payrollCycle, filters.department, filters.location, filters.employmentType, filters.salaryStatus, filters.designation, filters.netSalaryRange, filters.sortOrder]);

  const rows = useMemo(() => (data.rows || []).filter((row) => `${row.employeeName} ${row.employeeId}`.toLowerCase().includes(filters.search.toLowerCase())), [data.rows, filters.search]);
  const allSelected = rows.length > 0 && rows.every((row) => selected.includes(row.id));

  const toggleSelected = (id) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);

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

  const runRowAction = (row, action) => {
    const label = action === "hold" ? "held" : action === "release" ? "released" : action === "approve" ? "approved" : "recalculated";
    runPost(`/payroll/generate-salary/${row.id}/${action}`, { month: filters.month, year: filters.year }, `Salary ${label}`);
  };

  const runBulk = (action) => {
    if (!selected.length) {
      notify("Select at least one employee", "error");
      return;
    }
    const endpoint = action === "generate-payslips" ? "/payroll/generate-salary/generate-payslips" : "/payroll/generate-salary";
    runPost(endpoint, { employeeIds: selected, action, filters }, `${action.replaceAll("-", " ")} completed`);
  };

  const exportData = async (format, selectedOnly = false) => {
    if (format === "pdf") return downloadPdf(rows[0]);
    const exportRows = selectedOnly ? rows.filter((row) => selected.includes(row.id)) : rows;
    await api.post("/payroll/generate-salary/export", { format, employeeIds: selectedOnly ? selected : [], filters });
    const content = format === "xlsx" ? toExcel(exportRows) : toCsv(exportRows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `generate-salary.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(link.href);
    notify(`Payroll ${format.toUpperCase()} exported`);
  };

  const downloadPdf = (row = detail) => {
    if (!row) return;
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text("AlishbaTech Human Resource", 14, 15);
    pdf.setFontSize(11);
    pdf.text(`Generate Salary - ${filters.month}/${filters.year}`, 14, 25);
    pdf.text(`${row.employeeName} (${row.employeeId})`, 14, 35);
    pdf.text(`Gross: ${money(row.grossSalary)} | Deductions: ${money(row.deductions)} | Net: ${money(row.netSalary)}`, 14, 45);
    pdf.save(`salary-${row.employeeId}-${filters.month}-${filters.year}.pdf`);
    notify("Payslip downloaded");
  };

  const saveEdit = async () => {
    try {
      await api.put(`/payroll/generate-salary/${editing.id}`, editing);
      notify("Salary record updated");
      setEditing(null);
      loadAll();
    } catch (err) {
      notify(err.response?.data?.message || err.message, "error");
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportData} />
        <Summary cards={dashboard?.summary} />
        <SelectionPanel filters={filters} setFilters={setFilters} onLoad={() => runPost("/payroll/generate-salary/load-employees", { filters }, "Employees loaded")} onGenerate={() => setConfirm({ title: "Generate salary?", action: () => runPost("/payroll/generate-salary", { filters }, "Salary generated") })} onRecalculate={() => setConfirm({ title: "Recalculate payroll?", action: () => runPost("/payroll/generate-salary/recalculate", { filters }, "Payroll recalculated") })} onSubmit={() => setConfirm({ title: "Submit payroll for approval?", action: () => runPost("/payroll/generate-salary", { filters, status: "Pending Review" }, "Payroll submitted") })} />
        <PayrollWarnings rows={rows} />
        <Filters filters={filters} setFilters={setFilters} rows={data.rows || []} onSearch={loadAll} />
        <BulkActions onRun={runBulk} onExport={() => exportData("csv", true)} />
        <SalaryTable rows={rows} selected={selected} allSelected={allSelected} toggleSelected={toggleSelected} toggleAll={() => setSelected(allSelected ? [] : rows.map((row) => row.id))} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={setEditing} onAction={(row, action) => setConfirm({ title: `${action} salary?`, action: () => runRowAction(row, action) })} onDownload={downloadPdf} />
        <RulesPanel />
        <Workflow />
        <Analytics charts={dashboard?.charts} />
        <Reports onExport={exportData} />
        <Notifications rows={dashboard?.notifications} />
        <AccessPanel />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { setEditing(detail); setDetail(null); }} onAction={(action) => setConfirm({ title: `${action} salary?`, action: () => runRowAction(detail, action) })} onDownload={() => downloadPdf(detail)} />}
      {editing && <EditModal row={editing} setRow={setEditing} onClose={() => setEditing(null)} onSave={saveEdit} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this payroll action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Payroll Processing</p><h1 className="mt-1 text-2xl font-black">Generate Salary</h1><p className="mt-1 text-sm font-semibold text-slate-600">Process monthly salary, calculate earnings, deductions, attendance impact, taxes, approvals, and payslips.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => onExport("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => onExport("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Payroll Report</button><button className="btn-soft" onClick={() => onExport("csv")}><Download size={16} /> Bank Transfer File</button></div></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Employees", cards.totalEmployees], ["Employees Processed", cards.employeesProcessed], ["Pending Salary", cards.pendingSalary], ["Approved Salary", cards.approvedSalary], ["Total Gross Salary", money(cards.totalGrossSalary)], ["Total Deductions", money(cards.totalDeductions)], ["Total Net Pay", money(cards.totalNetPay)], ["Payroll Cost", money(cards.payrollCost)]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const Field = ({ label, children }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span>{children}</label>;
const SelectionPanel = ({ filters, setFilters, onLoad, onGenerate, onRecalculate, onSubmit }) => <section className="carbon-panel"><h2 className="carbon-title">Payroll Month Selection</h2><div className="mt-3 grid gap-3 md:grid-cols-7"><Field label="Month"><select className={inputClass} value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, page: 1 }))}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2026, i, 1).toLocaleString("en-US", { month: "long" })}</option>)}</select></Field><Field label="Year"><input className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))} /></Field><Field label="Payroll Cycle"><select className={inputClass} value={filters.payrollCycle} onChange={(e) => setFilters((f) => ({ ...f, payrollCycle: e.target.value, page: 1 }))}>{cycles.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Department"><input className={inputClass} value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value, page: 1 }))} /></Field><Field label="Location"><input className={inputClass} value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value, page: 1 }))} /></Field><Field label="Employment Type"><select className={inputClass} value={filters.employmentType} onChange={(e) => setFilters((f) => ({ ...f, employmentType: e.target.value, page: 1 }))}><option value="">All</option>{employmentTypes.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Salary Status"><select className={inputClass} value={filters.salaryStatus} onChange={(e) => setFilters((f) => ({ ...f, salaryStatus: e.target.value, page: 1 }))}><option value="">All</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field></div><div className="mt-4 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onLoad}><RefreshCw size={16} /> Load Employees</button><button className="btn-primary" onClick={onGenerate}><PlayCircle size={16} /> Generate Salary</button><button className="btn-soft" onClick={onRecalculate}><RefreshCw size={16} /> Recalculate</button><button className="btn-soft" onClick={onSubmit}><Send size={16} /> Submit for Approval</button><button className="btn-soft" onClick={() => setFilters(initialFilters)}><X size={16} /> Cancel</button></div></section>;
const PayrollWarnings = ({ rows }) => {
  const warnings = [];
  if (rows.some((row) => Number(row.attendanceDays || 0) === 0)) warnings.push("Attendance data is missing for one or more employees.");
  if (rows.some((row) => Number(row.basicSalary || 0) === 0 || Number(row.grossSalary || 0) === 0)) warnings.push("Salary structure is missing for one or more employees.");
  if (!warnings.length) return null;
  return <section className="border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-800">{warnings.map((item) => <p key={item}>{item}</p>)}</section>;
};
const Filters = ({ filters, setFilters, rows, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-8"><label className="relative md:col-span-2"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label>{["department", "designation", "location"].map((key) => <select key={key} className={inputClass} value={filters[key]} onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }))}><option value="">{key}</option>{[...new Set(rows.map((row) => row[key]).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select>)}<select className={inputClass} value={filters.employmentType} onChange={(e) => setFilters((f) => ({ ...f, employmentType: e.target.value, page: 1 }))}><option value="">Employment Type</option>{employmentTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.salaryStatus} onChange={(e) => setFilters((f) => ({ ...f, salaryStatus: e.target.value, page: 1 }))}><option value="">Salary Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.netSalaryRange} onChange={(e) => setFilters((f) => ({ ...f, netSalaryRange: e.target.value, page: 1 }))}><option value="">Net Salary Range</option><option value="0-50000">0 - 50k</option><option value="50000-100000">50k - 1L</option><option value="100000-9999999">1L+</option></select></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const BulkActions = ({ onRun, onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Bulk Actions</h2><div className="mt-3 flex flex-wrap gap-2">{[["Generate Selected", "generate-selected"], ["Approve Selected", "approve-selected"], ["Hold Selected", "hold-selected"], ["Release Selected", "release-selected"], ["Generate Payslips", "generate-payslips"]].map(([label, action]) => <button className="btn-soft" key={action} onClick={() => onRun(action)}>{label}</button>)}<button className="btn-soft" onClick={onExport}>Export Selected</button></div></section>;
const SalaryTable = ({ rows, selected, allSelected, toggleSelected, toggleAll, page, pages, setFilters, onView, onEdit, onAction, onDownload }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Employee Salary Processing Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3"><input type="checkbox" checked={allSelected} onChange={toggleAll} /></th>{["Employee Name", "Employee ID", "Department", "Designation", "Gross Salary", "Earnings", "Deductions", "Attendance Days", "Paid Days", "LOP Days", "Overtime", "Net Salary", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3"><input type="checkbox" checked={selected.includes(row.id)} onChange={() => toggleSelected(row.id)} /></td><td className="px-3 py-3 font-bold">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{money(row.grossSalary)}</td><td className="px-3 py-3">{money(row.earnings)}</td><td className="px-3 py-3">{money(row.deductions)}</td><td className="px-3 py-3">{row.attendanceDays}</td><td className="px-3 py-3">{row.paidDays}</td><td className="px-3 py-3">{row.lopDays}</td><td className="px-3 py-3">{row.overtimeHours}</td><td className="px-3 py-3 font-bold">{money(row.netSalary)}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit3 size={14} /></button><button title="Recalculate" className="btn-soft px-2" onClick={() => onAction(row, "recalculate")}><RefreshCw size={14} /></button><button title="Hold Salary" className="btn-soft px-2" onClick={() => onAction(row, "hold")}><PauseCircle size={14} /></button><button title="Release Salary" className="btn-soft px-2" onClick={() => onAction(row, "release")}><Check size={14} /></button><button className="btn-soft px-2" onClick={() => onDownload(row)}>Slip</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="15">No payroll employees found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const RulesPanel = () => <section className="grid gap-4 lg:grid-cols-2"><InfoList title="Salary Calculation Rules" items={["Basic Salary", "HRA", "Allowances", "Bonus", "Incentive", "Overtime Pay", "Arrears", "PF", "ESI", "Professional Tax", "TDS", "Loan Deduction", "Advance Salary", "Leave Without Pay Deduction", "Late Deduction", "Net Salary"]} /><InfoList title="Attendance Integration" items={["Total Working Days", "Present Days", "Paid Leaves", "Unpaid Leaves", "LOP Days", "Late Marks", "Half Days", "Overtime Hours", "Attendance Correction Impact"]} /></section>;
const InfoList = ({ title, items }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 grid gap-2 sm:grid-cols-2">{items.map((item) => <div className="border border-slate-200 bg-white p-2 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Workflow = () => <section className="carbon-panel"><h2 className="carbon-title">Payroll Approval Workflow</h2><div className="mt-4 grid gap-2 md:grid-cols-7">{["Payroll Generated", "Payroll Review", "HR Approval", "Finance Approval", "Admin Approval", "Salary Released", "Payslip Generated"].map((item, index) => <div className="border border-[#0f62fe] bg-white p-3 text-center text-sm font-black text-[#0f62fe]" key={item}>{index + 1}. {item}</div>)}</div></section>;
const Analytics = ({ charts = {} }) => <section className="grid gap-4 xl:grid-cols-2"><Chart title="Payroll Cost Trend"><LineChart data={charts.costTrend || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line dataKey="value" stroke="#0f62fe" strokeWidth={2} /></LineChart></Chart><Chart title="Department-wise Payroll Cost"><BarChart data={charts.departmentCost || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#0f62fe" /></BarChart></Chart><Chart title="Earnings vs Deductions"><BarChart data={charts.earningsDeductions || []}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="earnings" fill="#24a148" /><Bar dataKey="deductions" fill="#da1e28" /></BarChart></Chart><Chart title="Payroll Status Distribution"><PieChart><Pie data={charts.statusDistribution || []} dataKey="value" nameKey="name" outerRadius={90}>{(charts.statusDistribution || []).map((_, index) => <Cell key={index} fill={["#0f62fe", "#24a148", "#f1c21b", "#da1e28", "#8a3ffc"][index % 5]} />)}</Pie><Tooltip /></PieChart></Chart></section>;
const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-4 h-72"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div></section>;
const Reports = ({ onExport }) => <section className="carbon-panel"><h2 className="carbon-title">Reports</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{["Monthly Payroll Report", "Department Payroll Report", "Employee Salary Report", "Deduction Report", "Tax Report", "PF / ESI Report", "LOP Report", "Overtime Report", "Bank Transfer Statement"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => onExport("pdf")}>{item}</button>)}</div></section>;
const Notifications = ({ rows = [] }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{rows.length ? rows.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id || item.title}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No payroll notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access & Security</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-6">{["Employee: Cannot generate salary, own payslip only", "HR: View and review payroll", "Payroll: Generate and process salary", "Finance: Approve payroll and bank transfer", "Admin: Full payroll access", "Super Admin: Full control"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const DetailModal = ({ row, onClose, onEdit, onAction, onDownload }) => <Modal title="Generate Salary Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} (${row.employeeId}) - ${row.department}`} /><Info label="Salary Structure" value={`${money(row.basicSalary)} basic, ${money(row.hra)} HRA`} /><Info label="Earnings Breakdown" value={`Earnings ${money(row.earnings)}, Bonus ${money(row.bonus)}, Overtime ${money(row.overtimePay)}`} /><Info label="Deductions Breakdown" value={`PF ${money(row.pf)}, ESI ${money(row.esi)}, TDS ${money(row.tds)}`} /><Info label="Attendance Impact" value={`Working ${row.attendanceDays}, Present ${row.presentDays}, Paid ${row.paidDays}, LOP ${row.lopDays}`} /><Info label="Leave Impact" value={`Paid leaves ${row.paidLeaves}, unpaid ${row.unpaidLeaves}, late ${row.lateMarks}, half days ${row.halfDays}`} /><Info label="Tax Details" value={`Professional Tax ${money(row.professionalTax)}, TDS ${money(row.tds)}`} /><Info label="Bank Details" value={`${row.bankName} - ${row.maskedAccount}`} /><Info label="Net Pay Calculation" value={`${money(row.grossSalary)} - ${money(row.deductions)} = ${money(row.netSalary)}`} /><Info label="Payroll History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /><Info label="Approval Timeline" value={row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(", ")} /><Info label="Comments" value={row.comments?.map((item) => item.message).join(", ")} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit Salary</button><button className="btn-soft" onClick={() => onAction("recalculate")}>Recalculate</button><button className="btn-soft" onClick={() => onAction("hold")}>Hold</button><button className="btn-soft" onClick={() => onAction("release")}>Release</button><button className="btn-primary" onClick={onDownload}>Download Payslip</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
const EditModal = ({ row, setRow, onClose, onSave }) => <Modal title="Edit Salary" onClose={onClose}><div className="grid gap-3 md:grid-cols-3">{["grossSalary", "earnings", "deductions", "netSalary", "lopDays", "overtimeHours", "lateMarks", "tds", "pf", "esi"].map((key) => <Field key={key} label={key.replace(/([A-Z])/g, " $1")}><input className={inputClass} type="number" value={row[key] || 0} onChange={(e) => setRow((current) => ({ ...current, [key]: Number(e.target.value) }))} /></Field>)}<Field label="Status"><select className={inputClass} value={row.status} onChange={(e) => setRow((current) => ({ ...current, status: e.target.value }))}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></Field></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSave}>Save</button></div></Modal>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.employeeName}</td><td>${row.employeeId}</td><td>${row.grossSalary}</td><td>${row.deductions}</td><td>${row.netSalary}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default GenerateSalary;
