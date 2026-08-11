import {
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Printer,
  RefreshCw,
  Search,
  Users,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";

const exportOptions = ["Export Excel", "Export CSV", "Export PDF", "Print Report"];
const chartItems = ["Department-wise Employees", "Location-wise Employees", "Monthly New Joiners", "Attendance Trend", "Leave Trend", "Attrition Trend", "Gender Diversity", "Employment Type Distribution"];

const StatCard = ({ title, value, icon: Icon, tone }) => (
  <div className="border border-[#e0e0e0] bg-white p-4">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-wide text-[#525252]">{title}</p>
        <p className="mt-2 text-2xl font-black text-[#161616]">{value}</p>
      </div>
      <span className={`grid h-11 w-11 place-items-center border ${tone}`}>
        <Icon size={20} />
      </span>
    </div>
  </div>
);

const DetailBox = ({ label, value }) => (
  <div className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-[11px] font-black uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 text-sm font-bold text-[#161616]">{value || "N/A"}</p>
  </div>
);

const EmployeeReportsDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [filters, setFilters] = useState({ search: "", department: "All", designation: "All", manager: "All", location: "All", employmentType: "All", status: "All", dateRange: "" });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchReports = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/employee-reports/dashboard");
      setDashboard(response.data.data);
      setReports(response.data.data.reports || []);
    } catch (requestError) {
      setError(requestError.message || "Employee reports could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const options = useMemo(
    () => ({
      departments: ["All", ...new Set(reports.map((item) => item.department).filter(Boolean))],
      designations: ["All", ...new Set(reports.map((item) => item.designation).filter(Boolean))],
      managers: ["All", ...new Set(reports.map((item) => item.manager).filter(Boolean))],
      locations: ["All", ...new Set(reports.map((item) => item.location).filter(Boolean))],
      employmentTypes: ["All", ...new Set(reports.map((item) => item.employmentType).filter(Boolean))],
      statuses: ["All", ...new Set(reports.map((item) => item.status).filter(Boolean))]
    }),
    [reports]
  );

  const filteredReports = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return reports.filter((report) => {
      const matchesSearch = !search || report.employeeName.toLowerCase().includes(search) || report.employeeCode.toLowerCase().includes(search);
      return matchesSearch &&
        (filters.department === "All" || report.department === filters.department) &&
        (filters.designation === "All" || report.designation === filters.designation) &&
        (filters.manager === "All" || report.manager === filters.manager) &&
        (filters.location === "All" || report.location === filters.location) &&
        (filters.employmentType === "All" || report.employmentType === filters.employmentType) &&
        (filters.status === "All" || report.status === filters.status);
    });
  }, [filters, reports]);

  const pageSize = 6;
  const paginatedReports = filteredReports.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(Math.ceil(filteredReports.length / pageSize), 1);

  const openReport = async (report) => {
    try {
      const response = await api.get(`/employee-reports/${report.id}`);
      setSelectedReport(response.data.data);
    } catch {
      setSelectedReport(report);
    }
  };

  const exportReport = async (exportType, report = null) => {
    try {
      await api.post("/employee-reports/export", { exportType: exportType.replace("Export ", ""), employeeReportId: report?.id });
      setSuccess(`${exportType} requested successfully.`);
      if (exportType === "Print Report") window.print();
    } catch (requestError) {
      setError(requestError.message || "Report export failed.");
    }
  };

  const stats = dashboard?.stats || {
    totalEmployees: 0,
    activeEmployees: 0,
    inactiveEmployees: 0,
    newJoiners: 0,
    employeesOnLeave: 0,
    attritionRate: "0%",
    averageAttendance: "0%",
    pendingDocuments: 0
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] text-[#161616]">
      <section className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#0f62fe]">
              <FileSpreadsheet size={24} />
              <h1 className="text-2xl font-black text-[#161616]">Employee Reports</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#525252]">Generate, filter, export, schedule, and review employee reports across HRMS modules.</p>
          </div>
          <button type="button" onClick={fetchReports} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {error && <div className="border border-[#da1e28] bg-[#fff1f1] p-3 text-sm font-bold text-[#a2191f]">{error}</div>}
      {success && <div className="border border-[#24a148] bg-[#defbe6] p-3 text-sm font-bold text-[#0e6027]">{success}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Employees" value={stats.totalEmployees} icon={Users} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" />
        <StatCard title="Active Employees" value={stats.activeEmployees} icon={CheckCircle2} tone="border-[#24a148] bg-[#defbe6] text-[#0e6027]" />
        <StatCard title="Inactive Employees" value={stats.inactiveEmployees} icon={X} tone="border-[#da1e28] bg-[#fff1f1] text-[#a2191f]" />
        <StatCard title="New Joiners" value={stats.newJoiners} icon={BriefcaseBusiness} tone="border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]" />
        <StatCard title="Employees on Leave" value={stats.employeesOnLeave} icon={Users} tone="border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]" />
        <StatCard title="Attrition Rate" value={stats.attritionRate} icon={BarChart3} tone="border-[#ff832b] bg-[#fff2e8] text-[#8a3800]" />
        <StatCard title="Average Attendance" value={stats.averageAttendance} icon={BarChart3} tone="border-[#4589ff] bg-[#edf5ff] text-[#0043ce]" />
        <StatCard title="Pending Documents" value={stats.pendingDocuments} icon={FileText} tone="border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Report Categories</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {(dashboard?.categories || []).map((category) => (
            <span key={category.id} className="border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-2 text-xs font-black text-[#393939]">{category.name}</span>
          ))}
        </div>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Filters</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" size={16} /><input className="h-11 w-full border border-[#8d8d8d] pl-10 pr-3 text-sm font-semibold" placeholder="Search Employee" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} /></label>
          {[["department", options.departments], ["designation", options.designations], ["manager", options.managers], ["location", options.locations], ["employmentType", options.employmentTypes], ["status", options.statuses]].map(([key, values]) => (
            <select key={key} className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters[key]} onChange={(event) => setFilters((current) => ({ ...current, [key]: event.target.value }))}>{values.map((value) => <option key={value}>{value}</option>)}</select>
          ))}
          <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={filters.dateRange} onChange={(event) => setFilters((current) => ({ ...current, dateRange: event.target.value }))} />
        </div>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h2 className="text-lg font-black">Employee Master Report</h2>
          <div className="flex flex-wrap gap-2">{exportOptions.map((option) => <button key={option} type="button" onClick={() => exportReport(option)} className="inline-flex h-9 items-center gap-2 border border-[#0f62fe] bg-white px-3 text-xs font-black text-[#0f62fe]"><Download size={14} />{option}</button>)}</div>
        </div>
        {loading ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">Loading employee reports...</div>
        ) : paginatedReports.length === 0 ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">No employee reports found.</div>
        ) : (
          <div className="mt-4 overflow-auto border border-[#e0e0e0]">
            <table className="w-full min-w-[1280px] text-left text-sm">
              <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
                <tr>{["Employee ID", "Employee Name", "Department", "Designation", "Manager", "Location", "Joining Date", "Employment Type", "Status", "Email", "Phone", "Actions"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {paginatedReports.map((report) => (
                  <tr key={report.id} className="hover:bg-[#f8fbff]">
                    <td className="px-4 py-3 font-black">{report.employeeCode}</td>
                    <td className="px-4 py-3 font-bold">{report.employeeName}</td>
                    <td className="px-4 py-3">{report.department}</td>
                    <td className="px-4 py-3">{report.designation}</td>
                    <td className="px-4 py-3">{report.manager}</td>
                    <td className="px-4 py-3">{report.location}</td>
                    <td className="px-4 py-3">{new Date(report.joiningDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{report.employmentType}</td>
                    <td className="px-4 py-3">{report.status}</td>
                    <td className="px-4 py-3">{report.email}</td>
                    <td className="px-4 py-3">{report.phone}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openReport(report)} className="grid h-8 w-8 place-items-center border border-[#0f62fe] bg-white text-[#0f62fe]"><Eye size={14} /></button>
                        <button type="button" onClick={() => exportReport("Export PDF", report)} className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Download size={14} /></button>
                        <button type="button" onClick={() => window.print()} className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Printer size={14} /></button>
                        <button type="button" onClick={() => exportReport("Export CSV", report)} className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><FileSpreadsheet size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 flex items-center justify-end gap-2">
          <button type="button" disabled={page === 1} onClick={() => setPage((value) => Math.max(value - 1, 1))} className="h-9 border border-[#8d8d8d] px-3 text-sm font-bold disabled:opacity-50">Prev</button>
          <span className="text-sm font-bold">Page {page} of {totalPages}</span>
          <button type="button" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(value + 1, totalPages))} className="h-9 border border-[#8d8d8d] px-3 text-sm font-bold disabled:opacity-50">Next</button>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="border border-[#e0e0e0] bg-white p-4 xl:col-span-2">
          <h2 className="text-lg font-black">Charts / Analytics</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {chartItems.map((item, index) => <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><div className="flex items-center justify-between"><p className="text-sm font-black">{item}</p><BarChart3 size={16} className="text-[#0f62fe]" /></div><div className="mt-3 h-2 bg-[#e0e0e0]"><div className="h-2 bg-[#0f62fe]" style={{ width: `${38 + index * 7}%` }} /></div></div>)}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Scheduled Reports</h2>
          <div className="mt-4 space-y-3">{(dashboard?.schedules || []).map((schedule) => <div key={schedule.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><p className="font-black">{schedule.name}</p><p className="text-sm font-semibold text-[#525252]">{schedule.frequency} / {schedule.recipients}</p></div>)}</div>
        </div>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Role Based Access</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">{["Employee: View own reports only", "Manager: View team reports", "HR: View all employee reports", "Payroll: View payroll reports", "Admin: Full access", "Super Admin: Full control"].map((item) => <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm font-bold">{item}</div>)}</div>
      </section>

      {selectedReport && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-auto border border-[#e0e0e0] bg-white">
            <div className="sticky top-0 z-[10001] flex items-center justify-between border-b border-[#e0e0e0] bg-white p-4">
              <div><h2 className="text-xl font-black">{selectedReport.employeeName} Report</h2><p className="text-sm font-bold text-[#525252]">{selectedReport.employeeCode} / {selectedReport.department}</p></div>
              <button type="button" onClick={() => setSelectedReport(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white"><X size={18} /></button>
            </div>
            <div className="grid gap-3 p-4 md:grid-cols-2">
              <DetailBox label="Employee Information" value={`${selectedReport.employeeName}, ${selectedReport.designation}, ${selectedReport.location}`} />
              <DetailBox label="Attendance Summary" value={selectedReport.attendanceSummary} />
              <DetailBox label="Leave Summary" value={selectedReport.leaveSummary} />
              <DetailBox label="Payroll Summary" value={selectedReport.payrollSummary} />
              <DetailBox label="Performance Summary" value={selectedReport.performanceSummary} />
              <DetailBox label="Documents" value={selectedReport.documents} />
              <DetailBox label="Assets" value={selectedReport.assets} />
              <DetailBox label="Training Details" value={selectedReport.trainingDetails} />
              <DetailBox label="History" value={selectedReport.historyNotes} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeReportsDashboard;
