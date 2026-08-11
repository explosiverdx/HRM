import jsPDF from "jspdf";
import { Download, Eye, FileDown, Loader2, Mail, Printer, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const money = (value) => `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;

const SalarySlip = () => {
  const [dashboard, setDashboard] = useState({ current: null, history: [] });
  const [history, setHistory] = useState({ rows: [], total: 0, page: 1, pages: 1, notifications: [] });
  const [filters, setFilters] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), financialYear: "2026-2027", status: "", page: 1, limit: 10, sortBy: "year", sortOrder: "desc", search: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const slipRef = useRef(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, historyRes] = await Promise.all([
        api.get(`/salary-slip/dashboard?${params}`),
        api.get(`/salary-slip/my/history?${params}`),
      ]);
      setDashboard(dashRes.data.data);
      setHistory(historyRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.month, filters.year, filters.financialYear, filters.status, filters.page, filters.sortBy, filters.sortOrder]);

  const slip = dashboard.current;
  const filteredHistory = useMemo(() => history.rows?.filter((row) => `${row.payPeriod} ${row.status} ${row.slipNumber}`.toLowerCase().includes(filters.search.toLowerCase())) || [], [history.rows, filters.search]);

  const downloadPdf = async (row = slip) => {
    if (!row) return;
    await api.get(`/salary-slip/my/download/${row.id}?format=pdf`);
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text("AlishbaTech Human Resource", 14, 15);
    pdf.setFontSize(11);
    pdf.text(`Salary Slip - ${row.payPeriod}`, 14, 25);
    pdf.text(`${row.employee?.firstName} ${row.employee?.lastName} (${row.employee?.employeeId})`, 14, 35);
    pdf.text(`Gross: ${money(row.grossSalary)} | Deductions: ${money(row.totalDeductions)} | Net: ${money(row.netSalary)}`, 14, 45);
    row.earnings?.forEach((item, index) => pdf.text(`${item.component}: ${money(item.amount)}`, 14, 58 + index * 6));
    row.deductions?.forEach((item, index) => pdf.text(`${item.component}: ${money(item.amount)}`, 110, 58 + index * 6));
    pdf.save(`salary-slip-${row.employee?.employeeId}-${row.month}-${row.year}.pdf`);
    notify("Salary slip downloaded");
  };

  const exportData = (format) => {
    const rows = history.rows || [];
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `salary-slip-history.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const emailSlip = async (row = slip) => {
    if (!row) return;
    await api.post(`/salary-slip/my/email/${row.id}`);
    notify("Salary slip email queued");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Employee Payroll</p><h1 className="mt-1 text-2xl font-black">Salary Slip</h1><p className="mt-1 text-sm font-semibold text-slate-600">View, download, print, and manage monthly salary slips, earnings, deductions, tax details, and payroll history.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => setConfirm({ title: "Download salary slip?", action: () => downloadPdf() })}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Salary Slip</button><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => setConfirm({ title: "Email salary slip?", action: () => emailSlip() })}><Mail size={16} /> Email Salary Slip</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Current Month Net Salary", slip?.netSalary],
            ["Gross Salary", slip?.grossSalary],
            ["Total Earnings", slip?.totalEarnings],
            ["Total Deductions", slip?.totalDeductions],
            ["Tax Deducted", slip?.taxDeducted],
            ["PF / ESI Deduction", slip?.pfEsiDeduction],
            ["Bonus / Incentive", slip?.bonusIncentive],
            ["Last Salary Processed Date", slip?.lastProcessedDate ? new Date(slip.lastProcessedDate).toLocaleDateString() : "Not processed"],
          ].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{typeof value === "number" ? money(value) : value || "Not available"}</p></div>)}
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Month & Year Selection</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-5"><select className={inputClass} value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2026, i, 1).toLocaleString("en-US", { month: "long" })}</option>)}</select><input className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))} /><input className={inputClass} value={filters.financialYear} onChange={(e) => setFilters((f) => ({ ...f, financialYear: e.target.value }))} /><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}><option value="">All Salary Status</option><option>Generated</option><option>Paid</option><option>Failed</option></select><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search history" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /></label></div>
        </section>

        {slip ? <SalaryPreview slip={slip} slipRef={slipRef} /> : <section className="carbon-panel"><Empty text="No salary slip found for selected period" /></section>}
        <HistoryTable rows={filteredHistory} page={history.page} pages={history.pages} setFilters={setFilters} onView={setDetail} onDownload={(row) => setConfirm({ title: "Download salary slip?", action: () => downloadPdf(row) })} onEmail={(row) => setConfirm({ title: "Email salary slip?", action: () => emailSlip(row) })} />
        <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 space-y-2">{history.notifications?.length ? history.notifications.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-xs font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No salary notifications" />}</div></section>
      </div>
      {detail && <SalaryDetail row={detail} onClose={() => setDetail(null)} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this salary slip action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;

const SalaryPreview = ({ slip, slipRef }) => <section ref={slipRef} className="carbon-panel print:bg-white"><div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4"><div><h2 className="text-xl font-black">AlishbaTech Human Resource</h2><p className="text-sm font-semibold text-slate-600">Hyderabad HQ, Telangana, India</p><p className="text-xs font-bold text-slate-500">CIN/GST: Available on request</p></div><div className="grid h-16 w-16 place-items-center border border-slate-200 text-lg font-black text-[#0f62fe]">AT</div></div><div className="mt-4 grid gap-3 md:grid-cols-4"><Info label="Employee Name" value={`${slip.employee?.firstName} ${slip.employee?.lastName}`} /><Info label="Employee ID" value={slip.employee?.employeeId} /><Info label="Department" value={slip.employee?.department?.name} /><Info label="Designation" value={slip.employee?.designation} /><Info label="Joining Date" value={new Date(slip.employee?.joiningDate).toLocaleDateString()} /><Info label="PAN Number" value={slip.displayPanNumber} /><Info label="Bank Name" value={slip.bankName} /><Info label="Bank Account" value={slip.displayBankAccountNumber} /><Info label="UAN / PF Number" value={`${slip.displayUanNumber} / ${slip.pfNumber}`} /><Info label="ESIC Number" value={slip.esicNumber} /><Info label="Pay Period" value={slip.payPeriod} /><Info label="Paid / LOP Days" value={`${slip.paidDays} / ${slip.lopDays}`} /></div><div className="mt-4 grid gap-4 lg:grid-cols-2"><ComponentTable title="Earnings" rows={slip.earnings} /><ComponentTable title="Deductions" rows={slip.deductions} /></div><div className="mt-4 grid gap-3 md:grid-cols-3"><Info label="Gross Earnings" value={money(slip.grossSalary)} /><Info label="Total Deductions" value={money(slip.totalDeductions)} /><Info label="Net Pay" value={money(slip.netSalary)} /><Info label="Net Pay in Words" value={slip.netPayWords} /><Info label="Attendance & Leave Impact" value={`Working ${slip.totalWorkingDays}, Paid ${slip.paidDays}, Present ${slip.presentDays}, Leave ${slip.leaveDays}, LOP ${slip.lopDays}, OT ${slip.overtimeHours}, Late ${slip.lateMarks}`} /></div></section>;

const ComponentTable = ({ title, rows = [] }) => <div className="border border-slate-200 bg-white"><h3 className="border-b border-slate-200 px-3 py-2 font-black">{title}</h3><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Component</th><th className="px-3 py-2">Amount</th></tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-2">{row.component}</td><td className="px-3 py-2 font-bold">{money(row.amount)}</td></tr>)}</tbody></table></div>;

const HistoryTable = ({ rows, page, pages, setFilters, onView, onDownload, onEmail }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Payroll History</h2><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Month", "Year", "Gross Salary", "Deductions", "Net Salary", "Payment Date", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3">{row.payPeriod}</td><td className="px-3 py-3">{row.year}</td><td className="px-3 py-3">{money(row.grossSalary)}</td><td className="px-3 py-3">{money(row.totalDeductions)}</td><td className="px-3 py-3">{money(row.netSalary)}</td><td className="px-3 py-3">{row.paymentDate ? new Date(row.paymentDate).toLocaleDateString() : "-"}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onDownload(row)}>PDF</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button><button className="btn-soft px-2" onClick={() => onEmail(row)}>Email</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="8">No payroll history found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const SalaryDetail = ({ row, onClose }) => <Modal title="Salary Slip Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Details" value={`${row.employee?.firstName} ${row.employee?.lastName} · ${row.employee?.employeeId}`} /><Info label="Salary Components" value={`${row.earnings?.length || 0} earnings, ${row.deductions?.length || 0} deductions`} /><Info label="Attendance Impact" value={`Present ${row.presentDays}, Late ${row.lateMarks}, Overtime ${row.overtimeHours}`} /><Info label="Leave Impact" value={`Leave ${row.leaveDays}, LOP ${row.lopDays}`} /><Info label="Tax Details" value={`TDS ${money(row.taxDeducted)}, PF/ESI ${money(row.pfEsiDeduction)}`} /><Info label="Bank Payment Details" value={`${row.bankName} · ${row.displayBankAccountNumber}`} /><Info label="Approval Status" value={row.approvalStatus} /><Info label="Payroll Processing History" value={row.history?.map((item) => `${item.action}: ${item.status}`).join(", ")} /></div></Modal>;

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.payPeriod}</td><td>${row.grossSalary}</td><td>${row.totalDeductions}</td><td>${row.netSalary}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default SalarySlip;
