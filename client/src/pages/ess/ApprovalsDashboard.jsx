import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Filter,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import api from "../../services/api";

const tabs = [
  "Pending Approvals",
  "Leave Approvals",
  "Attendance Approvals",
  "Timesheet Approvals",
  "Expense Approvals",
  "Payroll Approvals",
  "Recruitment Approvals",
  "Employee Requests",
  "Asset Requests",
  "Training Approvals",
  "Travel Approvals",
  "Document Approvals"
];

const tabCategoryMap = {
  "Pending Approvals": null,
  "Leave Approvals": "Leave",
  "Attendance Approvals": "Attendance",
  "Timesheet Approvals": "Timesheet",
  "Expense Approvals": "Expense",
  "Payroll Approvals": "Payroll",
  "Recruitment Approvals": "Recruitment",
  "Employee Requests": "Employee Request",
  "Asset Requests": "Asset",
  "Training Approvals": "Training",
  "Travel Approvals": "Travel",
  "Document Approvals": "Document"
};

const requestGroups = {
  "Leave Approvals": ["Casual Leave", "Sick Leave", "Annual Leave", "Maternity Leave", "Work From Home"],
  "Attendance Approvals": ["Late Check-in", "Early Check-out", "Missing Punch", "Overtime", "Attendance Correction"],
  "Payroll Approvals": ["Pending Salary", "Bonus", "Incentive", "Deduction", "Tax Adjustment", "Overtime", "Generate Payroll", "Approve Payroll"],
  "Recruitment Approvals": ["Job Requisition", "Interview Feedback", "Candidate Selection", "Offer Letter", "Hiring Approval"],
  "Employee Requests": ["Profile Update", "Address Change", "Bank Details", "Emergency Contact", "ID Card", "Letter Request", "Transfer Request", "Promotion Request"],
  "Asset Requests": ["Laptop", "Desktop", "Monitor", "Keyboard", "Mouse", "ID Card", "SIM Card", "Access Card"],
  "Training Approvals": ["Training Request", "Course Enrollment", "Certification", "Budget Approval"],
  "Travel Approvals": ["Travel Request", "Hotel", "Flight", "Cab", "Advance", "Expense"],
  "Document Approvals": ["Experience Letter", "Salary Certificate", "Employment Verification", "NOC", "Resignation", "Relieving Letter"]
};

const statusTone = {
  Pending: "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  Approved: "border-[#24a148] bg-[#defbe6] text-[#0e6027]",
  Rejected: "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]",
  Returned: "border-[#ff832b] bg-[#fff2e8] text-[#8a3800]",
  Escalated: "border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]"
};

const priorityTone = {
  Low: "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]",
  Medium: "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  High: "border-[#ff832b] bg-[#fff2e8] text-[#8a3800]",
  Critical: "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]"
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

const ApprovalsDashboard = () => {
  const [activeTab, setActiveTab] = useState("Pending Approvals");
  const [approvals, setApprovals] = useState([]);
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [filters, setFilters] = useState({ search: "", department: "All", status: "All", priority: "All", requestType: "All", manager: "All", dateRange: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchApprovals = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/approvals/dashboard");
      setApprovals(response.data.data.approvals || []);
      setStats(response.data.data.stats);
      setNotifications(response.data.data.notifications || []);
      setPermissions(response.data.data.permissions || []);
    } catch (requestError) {
      setError(requestError.message || "Approvals could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  const filterOptions = useMemo(
    () => ({
      departments: ["All", ...new Set(approvals.map((item) => item.department).filter(Boolean))],
      statuses: ["All", ...new Set(approvals.map((item) => item.status).filter(Boolean))],
      priorities: ["All", ...new Set(approvals.map((item) => item.priority).filter(Boolean))],
      requestTypes: ["All", ...new Set(approvals.map((item) => item.requestType).filter(Boolean))],
      managers: ["All", ...new Set(approvals.map((item) => item.manager || item.currentApprover).filter(Boolean))]
    }),
    [approvals]
  );

  const filteredApprovals = useMemo(() => {
    const tabCategory = tabCategoryMap[activeTab];
    const search = filters.search.trim().toLowerCase();

    return approvals.filter((approval) => {
      const matchesTab = activeTab === "Pending Approvals" ? approval.status === "Pending" : !tabCategory || approval.category === tabCategory;
      const matchesSearch =
        !search ||
        approval.employeeName.toLowerCase().includes(search) ||
        approval.employeeCode.toLowerCase().includes(search) ||
        approval.requestId.toLowerCase().includes(search);
      const matchesDepartment = filters.department === "All" || approval.department === filters.department;
      const matchesStatus = filters.status === "All" || approval.status === filters.status;
      const matchesPriority = filters.priority === "All" || approval.priority === filters.priority;
      const matchesType = filters.requestType === "All" || approval.requestType === filters.requestType;
      const matchesManager = filters.manager === "All" || approval.manager === filters.manager || approval.currentApprover === filters.manager;

      return matchesTab && matchesSearch && matchesDepartment && matchesStatus && matchesPriority && matchesType && matchesManager;
    });
  }, [activeTab, approvals, filters]);

  const actionApproval = async (approval, action) => {
    try {
      await api.post(`/approvals/${approval.id}/${action}`);
      await fetchApprovals();
      if (selectedApproval?.id === approval.id) {
        const response = await api.get(`/approvals/${approval.id}`);
        setSelectedApproval(response.data.data);
      }
    } catch (requestError) {
      setError(requestError.message || "Approval action failed.");
    }
  };

  const openApproval = async (approval) => {
    try {
      const response = await api.get(`/approvals/${approval.id}`);
      setSelectedApproval(response.data.data);
    } catch {
      setSelectedApproval(approval);
    }
  };

  const summary = stats || {
    pendingApprovals: 0,
    approvedToday: 0,
    rejected: 0,
    escalated: 0,
    totalRequests: 0,
    averageApprovalTime: "0h"
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] text-[#161616]">
      <section className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#0f62fe]">
              <ShieldCheck size={24} />
              <h1 className="text-2xl font-black text-[#161616]">Approvals Dashboard</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#525252]">Review, approve, reject, return, and track employee workflow requests.</p>
          </div>
          <button type="button" onClick={fetchApprovals} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {error && <div className="border border-[#da1e28] bg-[#fff1f1] p-3 text-sm font-bold text-[#a2191f]">{error}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Pending Approvals" value={summary.pendingApprovals} icon={Clock3} tone="border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]" />
        <StatCard title="Approved Today" value={summary.approvedToday} icon={CheckCircle2} tone="border-[#24a148] bg-[#defbe6] text-[#0e6027]" />
        <StatCard title="Rejected" value={summary.rejected} icon={X} tone="border-[#da1e28] bg-[#fff1f1] text-[#a2191f]" />
        <StatCard title="Escalated" value={summary.escalated} icon={AlertTriangle} tone="border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]" />
        <StatCard title="Total Requests" value={summary.totalRequests} icon={FileText} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" />
        <StatCard title="Avg Approval Time" value={summary.averageApprovalTime} icon={TrendingUp} tone="border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-[#0f62fe]" />
          <h2 className="text-lg font-black">Filters</h2>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-7">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" size={16} />
            <input className="h-11 w-full border border-[#8d8d8d] pl-10 pr-3 text-sm font-semibold" placeholder="Search Employee" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} />
          </label>
          {[
            ["department", "Department", filterOptions.departments],
            ["status", "Status", filterOptions.statuses],
            ["priority", "Priority", filterOptions.priorities],
            ["requestType", "Request Type", filterOptions.requestTypes],
            ["manager", "Manager", filterOptions.managers]
          ].map(([key, label, options]) => (
            <select key={key} className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters[key]} onChange={(event) => setFilters((current) => ({ ...current, [key]: event.target.value }))}>
              {options.map((option) => <option key={option}>{option}</option>)}
            </select>
          ))}
          <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={filters.dateRange} onChange={(event) => setFilters((current) => ({ ...current, dateRange: event.target.value }))} />
        </div>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <div className="flex gap-2 overflow-x-auto">
          {tabs.map((tab) => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`h-10 shrink-0 border px-3 text-sm font-black ${activeTab === tab ? "border-[#0f62fe] bg-[#0f62fe] text-white" : "border-[#e0e0e0] bg-white text-[#393939]"}`}>
              {tab}
            </button>
          ))}
        </div>

        {requestGroups[activeTab] && (
          <div className="mt-4 flex flex-wrap gap-2">
            {requestGroups[activeTab].map((item) => (
              <span key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-2 text-xs font-black text-[#393939]">{item}</span>
            ))}
          </div>
        )}
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">{activeTab}</h2>
        {loading ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">Loading approvals...</div>
        ) : filteredApprovals.length === 0 ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">No approval requests found.</div>
        ) : (
          <div className="mt-4 overflow-auto border border-[#e0e0e0]">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
                <tr>
                  {["Request ID", "Employee Name", "Employee ID", "Department", "Request Type", "Submitted Date", "Priority", "Current Approver", "Status", "Actions"].map((heading) => (
                    <th key={heading} className="px-4 py-3">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {filteredApprovals.map((approval) => (
                  <tr key={approval.id} className="hover:bg-[#f8fbff]">
                    <td className="px-4 py-3 font-black">{approval.requestId}</td>
                    <td className="px-4 py-3 font-bold">{approval.employeeName}</td>
                    <td className="px-4 py-3">{approval.employeeCode}</td>
                    <td className="px-4 py-3">{approval.department}</td>
                    <td className="px-4 py-3">{approval.requestType}</td>
                    <td className="px-4 py-3">{new Date(approval.submittedDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3"><span className={`border px-2 py-1 text-xs font-black ${priorityTone[approval.priority]}`}>{approval.priority}</span></td>
                    <td className="px-4 py-3">{approval.currentApprover}</td>
                    <td className="px-4 py-3"><span className={`border px-2 py-1 text-xs font-black ${statusTone[approval.status] || statusTone.Pending}`}>{approval.status}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => openApproval(approval)} className="inline-flex h-8 items-center gap-1 border border-[#0f62fe] bg-white px-2 text-xs font-black text-[#0f62fe]"><Eye size={13} />View</button>
                        <button type="button" onClick={() => actionApproval(approval, "approve")} className="inline-flex h-8 items-center gap-1 border border-[#24a148] bg-[#defbe6] px-2 text-xs font-black text-[#0e6027]"><Check size={13} />Approve</button>
                        <button type="button" onClick={() => actionApproval(approval, "reject")} className="inline-flex h-8 items-center gap-1 border border-[#da1e28] bg-[#fff1f1] px-2 text-xs font-black text-[#a2191f]"><X size={13} />Reject</button>
                        <button type="button" onClick={() => actionApproval(approval, "return")} className="inline-flex h-8 items-center gap-1 border border-[#ff832b] bg-[#fff2e8] px-2 text-xs font-black text-[#8a3800]"><RotateCcw size={13} />Return</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Workflow</h2>
          <div className="mt-4 flex flex-col gap-2">
            {["Employee Submit", "Manager Approval", "HR Approval", "Finance Approval if required", "Admin Approval", "Completed"].map((stage, index, list) => (
              <div key={stage} className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center border border-[#0f62fe] bg-[#edf5ff] text-sm font-black text-[#0f62fe]">{index + 1}</span>
                <span className="flex-1 border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-2 text-sm font-black">{stage}</span>
                {index < list.length - 1 && <ArrowRight size={16} className="text-[#525252]" />}
              </div>
            ))}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Notifications</h2>
          <div className="mt-4 space-y-3">
            {(notifications.length ? notifications : [
              { title: "New Approval Assigned", message: "No new notification data.", type: "Assignment" }
            ]).map((notification, index) => (
              <div key={notification.id || index} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                <p className="font-black">{notification.title}</p>
                <p className="text-xs font-bold text-[#525252]">{notification.type}</p>
                <p className="mt-1 text-sm font-semibold">{notification.message}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Role Based Access</h2>
          <div className="mt-4 space-y-2">
            {["Employee: View own requests only", "Manager: Approve team requests", "HR: Leave, Attendance, Employee Requests", "Finance: Payroll and Expense", "Admin: All approvals", "Super Admin: Full control"].map((item) => (
              <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm font-bold">{item}</div>
            ))}
            <div className="border border-[#0f62fe] bg-[#edf5ff] p-3 text-sm font-black text-[#0f62fe]">Current access: {permissions.join(", ") || "Own Requests"}</div>
          </div>
        </div>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Charts</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          {["Pending Requests", "Department-wise Requests", "Approval Time", "Approval Trend", "Monthly Approvals", "Rejected vs Approved"].map((chart, index) => (
            <div key={chart} className="border border-[#e0e0e0] bg-[#f4f4f4] p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-black">{chart}</p>
                <BarChart3 size={17} className="text-[#0f62fe]" />
              </div>
              <div className="mt-4 h-2 bg-[#e0e0e0]">
                <div className="h-2 bg-[#0f62fe]" style={{ width: `${42 + index * 8}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {selectedApproval && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-6xl overflow-auto border border-[#e0e0e0] bg-white">
            <div className="sticky top-0 z-[10001] flex items-center justify-between border-b border-[#e0e0e0] bg-white p-4">
              <div>
                <h2 className="text-xl font-black">{selectedApproval.requestId} - {selectedApproval.requestType}</h2>
                <p className="text-sm font-bold text-[#525252]">{selectedApproval.employeeName} / {selectedApproval.department}</p>
              </div>
              <button type="button" onClick={() => setSelectedApproval(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white"><X size={18} /></button>
            </div>
            <div className="grid gap-4 p-4 xl:grid-cols-[1fr_0.9fr]">
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <DetailBox label="Employee Information" value={`${selectedApproval.employeeName} (${selectedApproval.employeeCode})`} />
                  <DetailBox label="Request Details" value={selectedApproval.details} />
                  <DetailBox label="Priority" value={selectedApproval.priority} />
                  <DetailBox label="Current Approver" value={selectedApproval.currentApprover} />
                  <DetailBox label="Attachments" value={(selectedApproval.attachments || []).map((item) => item.fileName).join(", ")} />
                  <DetailBox label="Comments" value={(selectedApproval.comments || []).map((item) => item.message).join(" | ")} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => actionApproval(selectedApproval, "approve")} className="inline-flex h-10 items-center gap-2 border border-[#24a148] bg-[#24a148] px-4 text-sm font-bold text-white"><Check size={16} />Approve</button>
                  <button type="button" onClick={() => actionApproval(selectedApproval, "reject")} className="inline-flex h-10 items-center gap-2 border border-[#da1e28] bg-[#da1e28] px-4 text-sm font-bold text-white"><X size={16} />Reject</button>
                  <button type="button" onClick={() => actionApproval(selectedApproval, "return")} className="inline-flex h-10 items-center gap-2 border border-[#ff832b] bg-[#fff2e8] px-4 text-sm font-bold text-[#8a3800]"><RotateCcw size={16} />Return</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-white px-4 text-sm font-bold text-[#0f62fe]"><Send size={16} />Forward</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8a3ffc] bg-[#f6f2ff] px-4 text-sm font-bold text-[#6929c4]"><AlertTriangle size={16} />Escalate</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><Download size={16} />Download PDF</button>
                  <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><Printer size={16} />Print</button>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="font-black">Approval Timeline</h3>
                {(selectedApproval.history || []).map((item) => (
                  <div key={item.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                    <p className="font-black">{item.action} - {item.status}</p>
                    <p className="text-xs font-bold text-[#525252]">{item.actor} / {new Date(item.createdAt).toLocaleString()}</p>
                    <p className="mt-1 text-sm font-semibold">{item.notes}</p>
                  </div>
                ))}
                <h3 className="font-black">Workflow Stages</h3>
                {(selectedApproval.workflow?.stages || []).map((stage) => (
                  <div key={stage.id} className="flex items-center justify-between border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm">
                    <span className="font-black">{stage.name}</span>
                    <span className={`border px-2 py-1 text-xs font-black ${statusTone[stage.status] || statusTone.Pending}`}>{stage.status}</span>
                  </div>
                ))}
                <DetailBox label="Previous Approvals" value="Manager review, HR validation, Finance check where required" />
                <DetailBox label="Status History" value={(selectedApproval.history || []).map((item) => item.status).join(" -> ")} />
                <DetailBox label="Approval History" value={(selectedApproval.history || []).map((item) => item.action).join(" -> ")} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApprovalsDashboard;
