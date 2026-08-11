import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { AlertTriangle, BarChart3, Download, Eye, FileDown, Loader2, Printer, RefreshCw, Search, UserCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const colors = ["#0f62fe", "#24a148", "#fa4d56", "#f1c21b", "#8a3ffc", "#1192e8"];
const statuses = ["Present", "Absent", "Leave", "Work From Home", "Half Day", "Late", "Holiday", "Week Off", "Overtime"];
const years = Array.from({ length: 6 }, (_, index) => 2024 + index);
const now = new Date();
const employeeName = (employee) => [employee?.firstName, employee?.lastName].filter(Boolean).join(" ") || "Employee";

const AttendanceGraph = () => {
  const [data, setData] = useState({ summary: {}, charts: {}, employeeRows: [], notifications: [], page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ from: "", to: "", day: "", week: "", month: now.getMonth() + 1, year: now.getFullYear(), department: "", designation: "", location: "", shift: "", employee: "", attendanceStatus: "", page: 1, limit: 10, sortOrder: "asc" });
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const chartRef = useRef(null);
  const params = useMemo(() => new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString(), [filters]);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get(`/attendance/graph/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.day, filters.month, filters.year, filters.page, filters.attendanceStatus, filters.sortOrder]);

  const exportData = async (format) => {
    const response = await api.post("/attendance/graph/export", { ...filters, format });
    const records = response.data.data.records || {};
    const rows = records.employees || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Attendance Graph Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 26).forEach((row, index) => pdf.text(`${employeeName(row.employee)} ${row.presentDays}P ${row.absentDays}A ${row.attendancePercentage}%`, 14, 28 + index * 7));
      pdf.save("attendance-graph-report.pdf");
      notify("Attendance report generated");
      return;
    }
    const lines = [["Employee Name", "Employee ID", "Department", "Designation", "Present", "Absent", "Leave", "Late", "Half Day", "Overtime", "Attendance %", "Status"]];
    rows.forEach((row) => lines.push([employeeName(row.employee), row.employee?.employeeId, row.employee?.department?.name, row.employee?.designation, row.presentDays, row.absentDays, row.leaveDays, row.lateMarks, row.halfDays, row.overtimeHours, row.attendancePercentage, row.status]));
    const csv = lines.map((line) => line.map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const excel = `<table>${lines.map((line) => `<tr>${line.map((cell) => `<td>${String(cell ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const blob = new Blob([format === "excel" ? excel : csv], { type: format === "excel" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `attendance-graph.${format === "excel" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
    notify("Attendance report generated");
  };

  const downloadChartImage = async () => {
    if (!chartRef.current) return;
    const canvas = await html2canvas(chartRef.current);
    const link = document.createElement("a");
    link.download = "attendance-graph.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    notify("Chart image downloaded");
  };

  const openEmployeeGraph = async (row) => {
    try {
      const response = await api.get(`/attendance/graph/employee/${row.employee.id}?${params}`);
      setDetail(response.data.data);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  const charts = data.charts || {};
  const daily = charts.daily || [];
  const weekly = charts.weekly || [];
  const monthly = charts.monthly || [];
  const department = charts.department || [];
  const location = charts.location || [];
  const shift = charts.shift || [];
  const pie = charts.pie || [];

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Analytics</p><h1 className="mt-1 text-2xl font-black">Attendance Graph</h1><p className="mt-1 text-sm font-semibold text-slate-600">Analyze attendance trends, weekly reports, monthly reports, late trends, absence trends, overtime, and department-wise attendance analytics.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("excel")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Graph Report</button><button className="btn-soft" onClick={downloadChartImage}><Download size={16} /> Chart Image</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[["Total Employees", data.summary?.totalEmployees, UserCheck], ["Average Attendance %", `${data.summary?.averageAttendancePercentage || 0}%`, BarChart3], ["Present Today", data.summary?.presentToday, UserCheck], ["Absent Today", data.summary?.absentToday, AlertTriangle], ["Late Employees", data.summary?.lateEmployees, AlertTriangle], ["Half Day Employees", data.summary?.halfDayEmployees, AlertTriangle], ["Work From Home", data.summary?.workFromHome, UserCheck], ["Overtime Hours", data.summary?.overtimeHours, BarChart3], ["Leave Count", data.summary?.leaveCount, AlertTriangle], ["Attendance Growth %", `${data.summary?.attendanceGrowthPercentage || 0}%`, BarChart3]].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Graph Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, day: "", page: 1 }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, day: "", page: 1 }))} /><input className={inputClass} type="date" value={filters.day} onChange={(e) => setFilters((f) => ({ ...f, day: e.target.value, from: "", to: "", page: 1 }))} /><input className={inputClass} type="week" value={filters.week} onChange={(e) => setFilters((f) => ({ ...f, week: e.target.value }))} /><select className={inputClass} value={filters.month} onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value, day: "", page: 1 }))}>{Array.from({ length: 12 }, (_, index) => <option value={index + 1} key={index + 1}>Month {index + 1}</option>)}</select><select className={inputClass} value={filters.year} onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value, page: 1 }))}>{years.map((year) => <option key={year}>{year}</option>)}</select><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Designation" value={filters.designation} onChange={(e) => setFilters((f) => ({ ...f, designation: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Location" value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Shift" value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value }))} onBlur={loadDashboard} /><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Employee" value={filters.employee} onChange={(e) => setFilters((f) => ({ ...f, employee: e.target.value }))} onBlur={loadDashboard} /></label><select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><button className="btn-primary" onClick={loadDashboard}><RefreshCw size={16} /> Refresh</button></div>
        </section>

        <section ref={chartRef} className="grid gap-4 xl:grid-cols-2">
          <Chart title="Daily Attendance Trend"><LineGraph data={daily} /></Chart>
          <Chart title="Weekly Attendance Trend"><AreaGraph data={weekly} /></Chart>
          <Chart title="Monthly Attendance Trend"><BarGraph data={monthly} /></Chart>
          <Chart title="Present vs Absent"><PieGraph data={pie} donut={false} /></Chart>
          <Chart title="Late Check-in Trend"><SingleBar data={daily} keyName="late" color="#f1c21b" /></Chart>
          <Chart title="Half Day Trend"><SingleBar data={daily} keyName="halfDay" color="#8a3ffc" /></Chart>
          <Chart title="Leave Trend"><SingleBar data={daily} keyName="leave" color="#fa4d56" /></Chart>
          <Chart title="Overtime Trend"><LineGraph data={daily} lineKey="overtime" color="#ff832b" /></Chart>
          <Chart title="Work From Home Trend"><SingleBar data={daily} keyName="wfh" color="#1192e8" /></Chart>
          <Chart title="Department-wise Attendance"><DepartmentChart data={department} /></Chart>
          <Chart title="Location-wise Attendance"><SingleBar data={location} keyName="present" /></Chart>
          <Chart title="Shift-wise Attendance"><SingleBar data={shift} keyName="present" /></Chart>
          <Chart title="Attendance Percentage Trend"><LineGraph data={daily} lineKey="attendancePercentage" color="#24a148" /></Chart>
          <Chart title="Donut Attendance Split"><PieGraph data={pie} donut /></Chart>
          <Chart title="Stacked Status Trend"><StackedGraph data={daily} /></Chart>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Weekly Attendance Report"><ReportTable rows={weekly} columns={["weekStartDate", "weekEndDate", "present", "absent", "leave", "late", "wfh", "attendancePercentage"]} /></Panel>
          <Panel title="Monthly Attendance Report"><ReportTable rows={monthly} columns={["label", "total", "present", "absent", "leave", "late", "halfDay", "overtime", "attendancePercentage"]} /></Panel>
          <Panel title="Department Analytics"><ReportTable rows={department} columns={["department", "totalEmployees", "present", "absent", "onLeave", "late", "attendancePercentage"]} /></Panel>
          <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="mb-2 border border-slate-200 p-3 text-sm" key={item.id}><p className="font-black">{item.title}</p><p>{item.message}</p></div>) : <Empty text="No graph notifications." />}</Panel>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Employee Analytics Table</h2>
          <div className="mt-3 overflow-x-auto"><table className="min-w-[1200px] w-full border-collapse text-sm"><thead><tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">{["Employee Name", "Employee ID", "Department", "Designation", "Present Days", "Absent Days", "Leave Days", "Late Marks", "Half Days", "Overtime Hours", "Attendance %", "Status", "Actions"].map((head) => <th className="border border-slate-200 px-3 py-2" key={head}>{head}</th>)}</tr></thead><tbody>{data.employeeRows?.length ? data.employeeRows.map((row) => <tr key={row.employee.id}><td className="border border-slate-200 px-3 py-2 font-bold">{employeeName(row.employee)}</td><td className="border border-slate-200 px-3 py-2">{row.employee.employeeId}</td><td className="border border-slate-200 px-3 py-2">{row.employee.department?.name}</td><td className="border border-slate-200 px-3 py-2">{row.employee.designation}</td><td className="border border-slate-200 px-3 py-2">{row.presentDays}</td><td className="border border-slate-200 px-3 py-2">{row.absentDays}</td><td className="border border-slate-200 px-3 py-2">{row.leaveDays}</td><td className="border border-slate-200 px-3 py-2">{row.lateMarks}</td><td className="border border-slate-200 px-3 py-2">{row.halfDays}</td><td className="border border-slate-200 px-3 py-2">{row.overtimeHours}</td><td className="border border-slate-200 px-3 py-2 font-black">{row.attendancePercentage}%</td><td className="border border-slate-200 px-3 py-2">{row.status}</td><td className="border border-slate-200 px-3 py-2"><div className="flex gap-1"><button className="btn-soft px-2 py-1" onClick={() => openEmployeeGraph(row)}><Eye size={14} /> View Graph</button><button className="btn-soft px-2 py-1" onClick={() => exportData("pdf")}><Download size={14} /> Download</button><button className="btn-soft px-2 py-1" onClick={() => window.print()}><Printer size={14} /> Print</button></div></td></tr>) : <tr><td className="border border-slate-200 px-3 py-8 text-center font-bold text-slate-500" colSpan={13}>No employee analytics found.</td></tr>}</tbody></table></div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-bold"><span>Page {data.page || filters.page} of {data.pages || 1} | Total {data.total || 0}</span><div className="flex gap-2"><button className="btn-soft" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: Math.max(f.page - 1, 1) }))}>Previous</button><button className="btn-soft" disabled={filters.page >= (data.pages || 1)} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></div>
        </section>

        <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Daily Graph Report", "Weekly Graph Report", "Monthly Graph Report", "Department Graph Report", "Employee Graph Report", "Late Trend Report", "Overtime Report", "Absence Trend Report"].map((item) => <button className="btn-soft justify-center" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
      </div>

      {detail && <GraphDetails detail={detail} onClose={() => setDetail(null)} />}
    </div>
  );
};

const Chart = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 h-72">{children}</div></section>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3">{children}</div></section>;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "-"}</p></div>;

const LineGraph = ({ data, lineKey = "present", color = "#0f62fe" }) => <ResponsiveContainer width="100%" height="100%"><LineChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Line dataKey={lineKey} stroke={color} strokeWidth={2} /></LineChart></ResponsiveContainer>;
const AreaGraph = ({ data }) => <ResponsiveContainer width="100%" height="100%"><AreaChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Area dataKey="present" stackId="1" stroke="#0f62fe" fill="#0f62fe" /><Area dataKey="absent" stackId="1" stroke="#fa4d56" fill="#fa4d56" /></AreaChart></ResponsiveContainer>;
const BarGraph = ({ data }) => <ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Bar dataKey="present" fill="#24a148" /><Bar dataKey="absent" fill="#fa4d56" /></BarChart></ResponsiveContainer>;
const SingleBar = ({ data, keyName, color = "#0f62fe" }) => <ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Bar dataKey={keyName} fill={color} /></BarChart></ResponsiveContainer>;
const DepartmentChart = ({ data }) => <ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="department" /><YAxis /><Tooltip /><Legend /><Bar dataKey="present" fill="#24a148" /><Bar dataKey="absent" fill="#fa4d56" /><Bar dataKey="onLeave" fill="#f1c21b" /></BarChart></ResponsiveContainer>;
const StackedGraph = ({ data }) => <ResponsiveContainer width="100%" height="100%"><BarChart data={data}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="label" /><YAxis /><Tooltip /><Legend /><Bar dataKey="present" stackId="a" fill="#24a148" /><Bar dataKey="absent" stackId="a" fill="#fa4d56" /><Bar dataKey="leave" stackId="a" fill="#f1c21b" /><Bar dataKey="wfh" stackId="a" fill="#1192e8" /></BarChart></ResponsiveContainer>;
const PieGraph = ({ data, donut }) => <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={donut ? 55 : 0} outerRadius={90} label>{data.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer>;

const ReportTable = ({ rows = [], columns = [] }) => rows.length ? <div className="overflow-x-auto"><table className="min-w-full border-collapse text-sm"><thead><tr className="bg-slate-100 text-left text-xs uppercase text-slate-600">{columns.map((column) => <th className="border border-slate-200 px-3 py-2" key={column}>{column}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={`${row.label || row.department}-${index}`}>{columns.map((column) => <td className="border border-slate-200 px-3 py-2" key={column}>{row[column] ?? "-"}</td>)}</tr>)}</tbody></table></div> : <Empty text="No report data found." />;

const GraphDetails = ({ detail, onClose }) => {
  const employee = detail.employee || {};
  const charts = detail.charts || {};
  return <Modal title="Graph Details" onClose={onClose}><div className="space-y-4"><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${employeeName(employee)} (${employee.employeeId || "-"})`} /><Info label="Payroll Impact" value={`${detail.payrollImpact?.absentDays || 0} absent, ${detail.payrollImpact?.lateMarks || 0} late, ${detail.payrollImpact?.overtimeHours || 0} overtime hours`} /><Info label="Comments" value={detail.comments?.join(", ")} /></div><Panel title="Daily Graph"><div className="h-64"><LineGraph data={charts.daily || []} /></div></Panel><Panel title="Weekly Graph"><div className="h-64"><AreaGraph data={charts.weekly || []} /></div></Panel><Panel title="Monthly Graph"><div className="h-64"><BarGraph data={charts.monthly || []} /></div></Panel><Panel title="Attendance Breakdown"><div className="h-64"><PieGraph data={charts.pie || []} donut /></div></Panel><div className="grid gap-3 md:grid-cols-3"><Info label="Late Trend" value={(charts.daily || []).reduce((sum, row) => sum + (row.late || 0), 0)} /><Info label="Leave Trend" value={(charts.daily || []).reduce((sum, row) => sum + (row.leave || 0), 0)} /><Info label="Overtime Trend" value={(charts.daily || []).reduce((sum, row) => sum + (row.overtime || 0), 0)} /></div></div></Modal>;
};

export default AttendanceGraph;
