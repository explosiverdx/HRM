import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Upload,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const leaveTypes = [
  "Casual Leave",
  "Sick Leave",
  "Annual Leave",
  "Earned Leave",
  "Maternity Leave",
  "Paternity Leave",
  "Emergency Leave",
  "Bereavement Leave",
  "Marriage Leave",
  "Study Leave",
  "Leave Without Pay",
  "Comp Off",
  "Half Day",
  "Work From Home",
  "Short Leave",
  "Outdoor Duty"
];

const tabs = ["Dashboard", "My Leave Requests", "Team Absences", "Leave Calendar", "Leave Balance", "Attendance Corrections", "Holidays", "Reports"];

const initialForm = {
  employeeName: "",
  employeeCode: "",
  department: "",
  manager: "",
  leaveType: "Casual Leave",
  startDate: "",
  endDate: "",
  halfDayOption: "None",
  reason: "",
  emergencyContact: "",
  commentsText: "",
  priority: "Medium",
  location: "Head Office",
  documentUpload: "",
  medicalCertificate: ""
};

const statusTone = {
  Pending: "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  Approved: "border-[#24a148] bg-[#defbe6] text-[#0e6027]",
  Rejected: "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]",
  Returned: "border-[#ff832b] bg-[#fff2e8] text-[#8a3800]"
};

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

const ManageAbsences = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [filters, setFilters] = useState({ search: "", department: "All", manager: "All", leaveType: "All", status: "All", dateRange: "", location: "All", priority: "All" });
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchAbsences = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/absences/dashboard");
      setDashboard(response.data.data);
      setLeaveRequests(response.data.data.leaveRequests || []);
    } catch (requestError) {
      setError(requestError.message || "Absence data could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setForm((current) => ({
      ...current,
      employeeName: user?.name || "",
      employeeCode: user?.employeeCode || "",
      department: user?.role || "",
      manager: "Reporting Manager"
    }));
    fetchAbsences();
  }, [user]);

  const options = useMemo(
    () => ({
      departments: ["All", ...new Set(leaveRequests.map((item) => item.department).filter(Boolean))],
      managers: ["All", ...new Set(leaveRequests.map((item) => item.manager).filter(Boolean))],
      statuses: ["All", ...new Set(leaveRequests.map((item) => item.status).filter(Boolean))],
      locations: ["All", ...new Set(leaveRequests.map((item) => item.location).filter(Boolean))]
    }),
    [leaveRequests]
  );

  const filteredRequests = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return leaveRequests.filter((item) => {
      const matchesSearch = !search || item.employeeName.toLowerCase().includes(search) || item.employeeCode.toLowerCase().includes(search) || item.requestId.toLowerCase().includes(search);
      const matchesDepartment = filters.department === "All" || item.department === filters.department;
      const matchesManager = filters.manager === "All" || item.manager === filters.manager;
      const matchesType = filters.leaveType === "All" || item.leaveType === filters.leaveType;
      const matchesStatus = filters.status === "All" || item.status === filters.status;
      const matchesLocation = filters.location === "All" || item.location === filters.location;
      const matchesPriority = filters.priority === "All" || item.priority === filters.priority;
      return matchesSearch && matchesDepartment && matchesManager && matchesType && matchesStatus && matchesLocation && matchesPriority;
    });
  }, [filters, leaveRequests]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submitLeave = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api.post("/absences", form);
      setSuccess("Leave request submitted successfully.");
      setForm((current) => ({ ...initialForm, employeeName: current.employeeName, employeeCode: current.employeeCode, department: current.department, manager: current.manager }));
      fetchAbsences();
    } catch (requestError) {
      setError(requestError.message || "Leave request could not be submitted.");
    }
  };

  const openRequest = async (request) => {
    try {
      const response = await api.get(`/absences/${request.id}`);
      setSelectedRequest(response.data.data);
    } catch {
      setSelectedRequest(request);
    }
  };

  const actionRequest = async (request, action) => {
    try {
      await api.post(`/absences/${request.id}/${action}`);
      setSuccess(`Leave request ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "returned"} successfully.`);
      await fetchAbsences();
      if (selectedRequest?.id === request.id) {
        const response = await api.get(`/absences/${request.id}`);
        setSelectedRequest(response.data.data);
      }
    } catch (requestError) {
      setError(requestError.message || "Leave action failed.");
    }
  };

  const stats = dashboard?.stats || {
    totalLeaveRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    employeesOnLeaveToday: 0,
    upcomingLeaves: 0,
    leaveBalanceAlerts: 0,
    averageLeaveDuration: "0 days"
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] text-[#161616]">
      <section className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#0f62fe]">
              <BriefcaseBusiness size={24} />
              <h1 className="text-2xl font-black text-[#161616]">Manage Absences</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#525252]">Manage employee leave requests, attendance corrections, leave balances, approvals, holidays, and absence records.</p>
          </div>
          <button type="button" onClick={fetchAbsences} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {error && <div className="border border-[#da1e28] bg-[#fff1f1] p-3 text-sm font-bold text-[#a2191f]">{error}</div>}
      {success && <div className="border border-[#24a148] bg-[#defbe6] p-3 text-sm font-bold text-[#0e6027]">{success}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Leave Requests" value={stats.totalLeaveRequests} icon={FileText} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" />
        <StatCard title="Pending Requests" value={stats.pendingRequests} icon={AlertTriangle} tone="border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]" />
        <StatCard title="Approved Requests" value={stats.approvedRequests} icon={CheckCircle2} tone="border-[#24a148] bg-[#defbe6] text-[#0e6027]" />
        <StatCard title="Rejected Requests" value={stats.rejectedRequests} icon={X} tone="border-[#da1e28] bg-[#fff1f1] text-[#a2191f]" />
        <StatCard title="Employees On Leave Today" value={stats.employeesOnLeaveToday} icon={CalendarDays} tone="border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]" />
        <StatCard title="Upcoming Leaves" value={stats.upcomingLeaves} icon={CalendarDays} tone="border-[#4589ff] bg-[#edf5ff] text-[#0043ce]" />
        <StatCard title="Leave Balance Alerts" value={stats.leaveBalanceAlerts} icon={AlertTriangle} tone="border-[#ff832b] bg-[#fff2e8] text-[#8a3800]" />
        <StatCard title="Average Leave Duration" value={stats.averageLeaveDuration} icon={BarChart3} tone="border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map((tab) => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`h-10 shrink-0 border px-3 text-sm font-black ${activeTab === tab ? "border-[#0f62fe] bg-[#0f62fe] text-white" : "border-[#e0e0e0] bg-white text-[#393939]"}`}>
              {tab}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={submitLeave} className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">New Leave Request</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Employee Name" value={form.employeeName} onChange={(event) => updateForm("employeeName", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Employee ID" value={form.employeeCode} onChange={(event) => updateForm("employeeCode", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Department" value={form.department} onChange={(event) => updateForm("department", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Reporting Manager" value={form.manager} onChange={(event) => updateForm("manager", event.target.value)} />
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={form.leaveType} onChange={(event) => updateForm("leaveType", event.target.value)}>
              {leaveTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={form.halfDayOption} onChange={(event) => updateForm("halfDayOption", event.target.value)}>
              {["None", "First Half", "Second Half"].map((item) => <option key={item}>{item}</option>)}
            </select>
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={form.startDate} onChange={(event) => updateForm("startDate", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={form.endDate} onChange={(event) => updateForm("endDate", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Emergency Contact" value={form.emergencyContact} onChange={(event) => updateForm("emergencyContact", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Location" value={form.location} onChange={(event) => updateForm("location", event.target.value)} />
            <textarea className="min-h-[100px] border border-[#8d8d8d] p-3 text-sm font-semibold sm:col-span-2" placeholder="Reason" value={form.reason} onChange={(event) => updateForm("reason", event.target.value)} />
            <label className="flex h-11 items-center gap-2 border border-[#8d8d8d] px-3 text-sm font-bold text-[#525252]"><Upload size={16} />Document Upload<input type="file" className="hidden" onChange={(event) => updateForm("documentUpload", event.target.files?.[0]?.name || "")} /></label>
            <label className="flex h-11 items-center gap-2 border border-[#8d8d8d] px-3 text-sm font-bold text-[#525252]"><Upload size={16} />Medical Certificate Upload<input type="file" className="hidden" onChange={(event) => updateForm("medicalCertificate", event.target.files?.[0]?.name || "")} /></label>
            <textarea className="min-h-[76px] border border-[#8d8d8d] p-3 text-sm font-semibold sm:col-span-2" placeholder="Comments" value={form.commentsText} onChange={(event) => updateForm("commentsText", event.target.value)} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white"><Send size={16} />Submit</button>
            <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><FileText size={16} />Save Draft</button>
            <button type="button" onClick={() => setForm(initialForm)} className="inline-flex h-10 items-center gap-2 border border-[#da1e28] bg-[#fff1f1] px-4 text-sm font-bold text-[#a2191f]"><X size={16} />Cancel</button>
          </div>
        </form>

        <section className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Filters</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <label className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" size={16} /><input className="h-11 w-full border border-[#8d8d8d] pl-10 pr-3 text-sm font-semibold" placeholder="Search Employee" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} /></label>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))}>{options.departments.map((item) => <option key={item}>{item}</option>)}</select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.manager} onChange={(event) => setFilters((current) => ({ ...current, manager: event.target.value }))}>{options.managers.map((item) => <option key={item}>{item}</option>)}</select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.leaveType} onChange={(event) => setFilters((current) => ({ ...current, leaveType: event.target.value }))}>{["All", ...leaveTypes].map((item) => <option key={item}>{item}</option>)}</select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>{options.statuses.map((item) => <option key={item}>{item}</option>)}</select>
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={filters.dateRange} onChange={(event) => setFilters((current) => ({ ...current, dateRange: event.target.value }))} />
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.location} onChange={(event) => setFilters((current) => ({ ...current, location: event.target.value }))}>{options.locations.map((item) => <option key={item}>{item}</option>)}</select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}>{["All", "Low", "Medium", "High", "Critical"].map((item) => <option key={item}>{item}</option>)}</select>
          </div>
        </section>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Leave Request Table</h2>
        {loading ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">Loading absence records...</div>
        ) : filteredRequests.length === 0 ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">No absence requests found.</div>
        ) : (
          <div className="mt-4 overflow-auto border border-[#e0e0e0]">
            <table className="w-full min-w-[1380px] text-left text-sm">
              <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
                <tr>{["Request ID", "Employee", "Employee ID", "Department", "Manager", "Leave Type", "Start Date", "End Date", "Total Days", "Reason", "Submitted Date", "Current Approver", "Status", "Actions"].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {filteredRequests.map((request) => (
                  <tr key={request.id} className="hover:bg-[#f8fbff]">
                    <td className="px-4 py-3 font-black">{request.requestId}</td>
                    <td className="px-4 py-3 font-bold">{request.employeeName}</td>
                    <td className="px-4 py-3">{request.employeeCode}</td>
                    <td className="px-4 py-3">{request.department}</td>
                    <td className="px-4 py-3">{request.manager}</td>
                    <td className="px-4 py-3">{request.leaveType}</td>
                    <td className="px-4 py-3">{new Date(request.startDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{new Date(request.endDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{request.totalDays}</td>
                    <td className="max-w-[220px] px-4 py-3">{request.reason}</td>
                    <td className="px-4 py-3">{new Date(request.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{request.currentApprover}</td>
                    <td className="px-4 py-3"><span className={`border px-2 py-1 text-xs font-black ${statusTone[request.status] || statusTone.Pending}`}>{request.status}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => openRequest(request)} className="grid h-8 w-8 place-items-center border border-[#0f62fe] bg-white text-[#0f62fe]"><Eye size={14} /></button>
                        <button type="button" className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Edit3 size={14} /></button>
                        <button type="button" onClick={() => actionRequest(request, "approve")} className="grid h-8 w-8 place-items-center border border-[#24a148] bg-[#defbe6] text-[#0e6027]"><Check size={14} /></button>
                        <button type="button" onClick={() => actionRequest(request, "reject")} className="grid h-8 w-8 place-items-center border border-[#da1e28] bg-[#fff1f1] text-[#a2191f]"><X size={14} /></button>
                        <button type="button" onClick={() => actionRequest(request, "return")} className="grid h-8 w-8 place-items-center border border-[#ff832b] bg-[#fff2e8] text-[#8a3800]"><RotateCcw size={14} /></button>
                        <button type="button" className="grid h-8 w-8 place-items-center border border-[#8d8d8d] bg-white text-[#393939]"><X size={14} /></button>
                        <button type="button" className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Download size={14} /></button>
                        <button type="button" onClick={() => window.print()} className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Printer size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-4">
        <div className="border border-[#e0e0e0] bg-white p-4 xl:col-span-2">
          <h2 className="text-lg font-black">Leave Balance</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(dashboard?.balances || []).map((balance) => (
              <div key={`${balance.employeeCode}-${balance.leaveType}`} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                <p className="font-black">{balance.leaveType}</p>
                <p className="mt-1 text-sm font-bold text-[#525252]">Allocated {balance.allocated} / Used {balance.used} / Remaining {balance.remaining} / Pending {balance.pending}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Attendance Corrections</h2>
          <div className="mt-4 space-y-3">
            {(dashboard?.corrections || []).map((item) => <div key={item.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm"><p className="font-black">{item.employeeName}</p><p>{new Date(item.date).toLocaleDateString()} / {item.issue}</p><p className="font-bold text-[#525252]">{item.status} / {item.approver}</p></div>)}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Holidays</h2>
          <div className="mt-4 space-y-3">
            {(dashboard?.holidays || []).map((item) => <div key={item.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm"><p className="font-black">{item.name}</p><p>{new Date(item.date).toLocaleDateString()}</p><p className="font-bold text-[#525252]">{item.type}</p></div>)}
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Workflow</h2>
          <div className="mt-4 space-y-2">{["Employee Submit", "Reporting Manager Approval", "HR Verification", "Payroll Validation", "Final Approval", "Completed"].map((stage, index, list) => <div key={stage} className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center border border-[#0f62fe] bg-[#edf5ff] text-sm font-black text-[#0f62fe]">{index + 1}</span><span className="flex-1 border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-2 text-sm font-black">{stage}</span>{index < list.length - 1 && <ArrowRight size={16} className="text-[#525252]" />}</div>)}</div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Notifications</h2>
          <div className="mt-4 space-y-3">{(dashboard?.notifications || []).map((item) => <div key={item.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><p className="font-black">{item.title}</p><p className="text-sm font-semibold">{item.message}</p></div>)}</div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Reports & Analytics</h2>
          <div className="mt-4 grid gap-3">{["Monthly Leave Report", "Department Leave Report", "Employee Leave Report", "Leave Trend", "Absence Rate", "Leave Balance Report", "Leave Type Distribution", "Approved vs Rejected"].map((item, index) => <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><div className="flex items-center justify-between"><p className="text-sm font-black">{item}</p><BarChart3 size={16} className="text-[#0f62fe]" /></div><div className="mt-3 h-2 bg-[#e0e0e0]"><div className="h-2 bg-[#0f62fe]" style={{ width: `${42 + index * 6}%` }} /></div></div>)}</div>
        </div>
      </section>

      {selectedRequest && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-auto border border-[#e0e0e0] bg-white">
            <div className="sticky top-0 z-[10001] flex items-center justify-between border-b border-[#e0e0e0] bg-white p-4">
              <div><h2 className="text-xl font-black">{selectedRequest.requestId} - {selectedRequest.leaveType}</h2><p className="text-sm font-bold text-[#525252]">{selectedRequest.employeeName} / {selectedRequest.department}</p></div>
              <button type="button" onClick={() => setSelectedRequest(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white"><X size={18} /></button>
            </div>
            <div className="grid gap-4 p-4 xl:grid-cols-2">
              <div className="grid gap-3">
                <DetailBox label="Employee Profile" value={`${selectedRequest.employeeName} (${selectedRequest.employeeCode})`} />
                <DetailBox label="Leave Details" value={`${selectedRequest.leaveType}: ${new Date(selectedRequest.startDate).toLocaleDateString()} - ${new Date(selectedRequest.endDate).toLocaleDateString()}`} />
                <DetailBox label="Reason" value={selectedRequest.reason} />
                <DetailBox label="Attachments" value={(selectedRequest.attachments || []).map((item) => item.fileName).join(", ")} />
                <DetailBox label="Medical Certificate" value="Available when uploaded" />
                <DetailBox label="Leave Balance Impact" value={`${selectedRequest.totalDays} day(s) pending deduction`} />
                <DetailBox label="Payroll Impact" value={selectedRequest.leaveType === "Leave Without Pay" ? "Deduction required" : "No direct deduction"} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => actionRequest(selectedRequest, "approve")} className="inline-flex h-10 items-center gap-2 border border-[#24a148] bg-[#24a148] px-4 text-sm font-bold text-white"><Check size={16} />Approve</button>
                  <button type="button" onClick={() => actionRequest(selectedRequest, "reject")} className="inline-flex h-10 items-center gap-2 border border-[#da1e28] bg-[#da1e28] px-4 text-sm font-bold text-white"><X size={16} />Reject</button>
                  <button type="button" onClick={() => actionRequest(selectedRequest, "return")} className="inline-flex h-10 items-center gap-2 border border-[#ff832b] bg-[#fff2e8] px-4 text-sm font-bold text-[#8a3800]"><RotateCcw size={16} />Return</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8a3ffc] bg-[#f6f2ff] px-4 text-sm font-bold text-[#6929c4]"><AlertTriangle size={16} />Escalate</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><Download size={16} />Download PDF</button>
                  <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><Printer size={16} />Print</button>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="font-black">Approval Timeline</h3>
                {(selectedRequest.history || []).map((item) => <div key={item.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><p className="font-black">{item.action} - {item.status}</p><p className="text-xs font-bold text-[#525252]">{item.actor} / {new Date(item.createdAt).toLocaleString()}</p><p className="mt-1 text-sm font-semibold">{item.notes}</p></div>)}
                <DetailBox label="Comments" value={(selectedRequest.comments || []).map((item) => item.message).join(" | ")} />
                <DetailBox label="Previous History" value={(selectedRequest.history || []).map((item) => item.action).join(" -> ")} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageAbsences;
