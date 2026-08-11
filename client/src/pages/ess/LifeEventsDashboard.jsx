import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  HeartPulse,
  Printer,
  RefreshCw,
  Search,
  Send,
  Upload,
  UserRoundCheck,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const eventTypes = [
  "Marriage",
  "Child Birth / Adoption",
  "Address Change",
  "Name Change",
  "Emergency Contact Change",
  "Bank Details Change",
  "Family Member Update",
  "Dependent Update",
  "Nominee Update",
  "Education Update",
  "Certification Update",
  "Job Transfer",
  "Promotion",
  "Work Location Change",
  "Medical Event",
  "Insurance Update",
  "Retirement",
  "Resignation",
  "Others"
];

const initialForm = {
  employeeName: "",
  employeeCode: "",
  department: "",
  eventType: "Marriage",
  eventDate: "",
  description: "",
  requiredDocuments: "",
  status: "Pending",
  attachment: ""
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

const LifeEventsDashboard = () => {
  const { user } = useAuth();
  const [lifeEvents, setLifeEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [filters, setFilters] = useState({ search: "", eventType: "All", department: "All", status: "All", approver: "All", dateRange: "" });
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchLifeEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/life-events/dashboard");
      setStats(response.data.data.stats);
      setLifeEvents(response.data.data.lifeEvents || []);
      setNotifications(response.data.data.notifications || []);
    } catch (requestError) {
      setError(requestError.message || "Life Events could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setForm((current) => ({
      ...current,
      employeeName: user?.name || "",
      employeeCode: user?.employeeCode || "",
      department: user?.role || ""
    }));
    fetchLifeEvents();
  }, [user]);

  const options = useMemo(
    () => ({
      departments: ["All", ...new Set(lifeEvents.map((event) => event.department).filter(Boolean))],
      statuses: ["All", ...new Set(lifeEvents.map((event) => event.status).filter(Boolean))],
      approvers: ["All", ...new Set(lifeEvents.map((event) => event.currentApprover).filter(Boolean))]
    }),
    [lifeEvents]
  );

  const filteredEvents = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return lifeEvents.filter((event) => {
      const matchesSearch = !search || event.employeeName.toLowerCase().includes(search) || event.employeeCode.toLowerCase().includes(search) || event.requestId.toLowerCase().includes(search);
      const matchesType = filters.eventType === "All" || event.eventType === filters.eventType;
      const matchesDepartment = filters.department === "All" || event.department === filters.department;
      const matchesStatus = filters.status === "All" || event.status === filters.status;
      const matchesApprover = filters.approver === "All" || event.currentApprover === filters.approver;
      return matchesSearch && matchesType && matchesDepartment && matchesStatus && matchesApprover;
    });
  }, [filters, lifeEvents]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submitLifeEvent = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api.post("/life-events", form);
      setSuccess("Life event request submitted successfully.");
      setForm((current) => ({ ...initialForm, employeeName: current.employeeName, employeeCode: current.employeeCode, department: current.department }));
      fetchLifeEvents();
    } catch (requestError) {
      setError(requestError.message || "Life event request could not be submitted.");
    }
  };

  const openEvent = async (lifeEvent) => {
    try {
      const response = await api.get(`/life-events/${lifeEvent.id}`);
      setSelectedEvent(response.data.data);
    } catch {
      setSelectedEvent(lifeEvent);
    }
  };

  const actionEvent = async (lifeEvent, action) => {
    try {
      await api.post(`/life-events/${lifeEvent.id}/${action}`);
      await fetchLifeEvents();
      setSuccess(`Life event ${action === "approve" ? "approved" : "rejected"} successfully.`);
      if (selectedEvent?.id === lifeEvent.id) {
        const response = await api.get(`/life-events/${lifeEvent.id}`);
        setSelectedEvent(response.data.data);
      }
    } catch (requestError) {
      setError(requestError.message || "Life event action failed.");
    }
  };

  const summary = stats || {
    totalLifeEvents: 0,
    pendingRequests: 0,
    approvedEvents: 0,
    rejectedEvents: 0,
    documentsRequired: 0,
    recentlyUpdated: 0
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] text-[#161616]">
      <section className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#0f62fe]">
              <HeartPulse size={24} />
              <h1 className="text-2xl font-black text-[#161616]">Life Events</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#525252]">Create, track, verify, and approve employee life event changes.</p>
          </div>
          <button type="button" onClick={fetchLifeEvents} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {error && <div className="border border-[#da1e28] bg-[#fff1f1] p-3 text-sm font-bold text-[#a2191f]">{error}</div>}
      {success && <div className="border border-[#24a148] bg-[#defbe6] p-3 text-sm font-bold text-[#0e6027]">{success}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Total Life Events" value={summary.totalLifeEvents} icon={HeartPulse} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" />
        <StatCard title="Pending Requests" value={summary.pendingRequests} icon={AlertTriangle} tone="border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]" />
        <StatCard title="Approved Events" value={summary.approvedEvents} icon={CheckCircle2} tone="border-[#24a148] bg-[#defbe6] text-[#0e6027]" />
        <StatCard title="Rejected Events" value={summary.rejectedEvents} icon={X} tone="border-[#da1e28] bg-[#fff1f1] text-[#a2191f]" />
        <StatCard title="Documents Required" value={summary.documentsRequired} icon={FileText} tone="border-[#ff832b] bg-[#fff2e8] text-[#8a3800]" />
        <StatCard title="Recently Updated" value={summary.recentlyUpdated} icon={RefreshCw} tone="border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Life Event Categories</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {eventTypes.map((type) => (
            <span key={type} className="border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-2 text-xs font-black text-[#393939]">{type}</span>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={submitLifeEvent} className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Raise Life Event Request</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Employee Name" value={form.employeeName} onChange={(event) => updateForm("employeeName", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Employee ID" value={form.employeeCode} onChange={(event) => updateForm("employeeCode", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Department" value={form.department} onChange={(event) => updateForm("department", event.target.value)} />
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={form.eventType} onChange={(event) => updateForm("eventType", event.target.value)}>
              {eventTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={form.eventDate} onChange={(event) => updateForm("eventDate", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Required Documents" value={form.requiredDocuments} onChange={(event) => updateForm("requiredDocuments", event.target.value)} />
            <textarea className="min-h-[110px] border border-[#8d8d8d] p-3 text-sm font-semibold sm:col-span-2" placeholder="Description" value={form.description} onChange={(event) => updateForm("description", event.target.value)} />
            <label className="flex h-11 items-center gap-2 border border-[#8d8d8d] px-3 text-sm font-bold text-[#525252]">
              <Upload size={16} />
              Attachment Upload
              <input type="file" className="hidden" onChange={(event) => updateForm("attachment", event.target.files?.[0]?.name || "")} />
            </label>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={form.status} onChange={(event) => updateForm("status", event.target.value)}>
              {["Pending", "Draft"].map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white"><Send size={16} />Submit</button>
            <button type="button" onClick={() => updateForm("status", "Draft")} className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><FileText size={16} />Save Draft</button>
            <button type="button" onClick={() => setForm(initialForm)} className="inline-flex h-10 items-center gap-2 border border-[#da1e28] bg-[#fff1f1] px-4 text-sm font-bold text-[#a2191f]"><X size={16} />Cancel</button>
          </div>
        </form>

        <section className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Filters</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <label className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" size={16} />
              <input className="h-11 w-full border border-[#8d8d8d] pl-10 pr-3 text-sm font-semibold" placeholder="Search Employee" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} />
            </label>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.eventType} onChange={(event) => setFilters((current) => ({ ...current, eventType: event.target.value }))}>
              {["All", ...eventTypes].map((type) => <option key={type}>{type}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))}>
              {options.departments.map((department) => <option key={department}>{department}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
              {options.statuses.map((status) => <option key={status}>{status}</option>)}
            </select>
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" type="date" value={filters.dateRange} onChange={(event) => setFilters((current) => ({ ...current, dateRange: event.target.value }))} />
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.approver} onChange={(event) => setFilters((current) => ({ ...current, approver: event.target.value }))}>
              {options.approvers.map((approver) => <option key={approver}>{approver}</option>)}
            </select>
          </div>
        </section>
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">My Life Event Requests</h2>
        {loading ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">Loading life event requests...</div>
        ) : filteredEvents.length === 0 ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">No life event requests found.</div>
        ) : (
          <div className="mt-4 overflow-auto border border-[#e0e0e0]">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
                <tr>
                  {["Request ID", "Employee Name", "Event Type", "Event Date", "Submitted Date", "Documents", "Current Approver", "Status", "Actions"].map((heading) => (
                    <th key={heading} className="px-4 py-3">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {filteredEvents.map((lifeEvent) => (
                  <tr key={lifeEvent.id} className="hover:bg-[#f8fbff]">
                    <td className="px-4 py-3 font-black">{lifeEvent.requestId}</td>
                    <td className="px-4 py-3 font-bold">{lifeEvent.employeeName}</td>
                    <td className="px-4 py-3">{lifeEvent.eventType}</td>
                    <td className="px-4 py-3">{new Date(lifeEvent.eventDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{new Date(lifeEvent.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{lifeEvent.documents?.length || 0}</td>
                    <td className="px-4 py-3">{lifeEvent.currentApprover}</td>
                    <td className="px-4 py-3"><span className={`border px-2 py-1 text-xs font-black ${statusTone[lifeEvent.status] || statusTone.Pending}`}>{lifeEvent.status}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => openEvent(lifeEvent)} className="grid h-8 w-8 place-items-center border border-[#0f62fe] bg-white text-[#0f62fe]"><Eye size={14} /></button>
                        <button type="button" className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Edit3 size={14} /></button>
                        <button type="button" className="grid h-8 w-8 place-items-center border border-[#da1e28] bg-[#fff1f1] text-[#a2191f]"><X size={14} /></button>
                        <button type="button" className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]"><Upload size={14} /></button>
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

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Approval Workflow</h2>
          <div className="mt-4 space-y-2">
            {["Employee Submit", "Manager Review", "HR Verification", "Document Verification", "Approved / Rejected"].map((stage, index, list) => (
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
            {(notifications.length ? notifications : [{ title: "New Life Event Submitted", message: "No notifications yet.", type: "Submitted" }]).map((notification, index) => (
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
            {["Employee: Create and view own life events", "Manager: Review team life events", "HR: Verify and approve", "Admin: Full access", "Super Admin: Full control"].map((item) => (
              <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm font-bold">{item}</div>
            ))}
          </div>
        </div>
      </section>

      {selectedEvent && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-auto border border-[#e0e0e0] bg-white">
            <div className="sticky top-0 z-[10001] flex items-center justify-between border-b border-[#e0e0e0] bg-white p-4">
              <div>
                <h2 className="text-xl font-black">{selectedEvent.requestId} - {selectedEvent.eventType}</h2>
                <p className="text-sm font-bold text-[#525252]">{selectedEvent.employeeName} / {selectedEvent.department}</p>
              </div>
              <button type="button" onClick={() => setSelectedEvent(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white"><X size={18} /></button>
            </div>
            <div className="grid gap-4 p-4 xl:grid-cols-2">
              <div className="grid gap-3">
                <DetailBox label="Employee Information" value={`${selectedEvent.employeeName} (${selectedEvent.employeeCode})`} />
                <DetailBox label="Event Details" value={selectedEvent.description} />
                <DetailBox label="Uploaded Documents" value={(selectedEvent.documents || []).map((document) => document.fileName).join(", ")} />
                <DetailBox label="Comments" value={(selectedEvent.comments || []).map((comment) => comment.message).join(" | ")} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => actionEvent(selectedEvent, "approve")} className="inline-flex h-10 items-center gap-2 border border-[#24a148] bg-[#24a148] px-4 text-sm font-bold text-white"><Check size={16} />Approve</button>
                  <button type="button" onClick={() => actionEvent(selectedEvent, "reject")} className="inline-flex h-10 items-center gap-2 border border-[#da1e28] bg-[#da1e28] px-4 text-sm font-bold text-white"><X size={16} />Reject</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#ff832b] bg-[#fff2e8] px-4 text-sm font-bold text-[#8a3800]"><RefreshCw size={16} />Return for Correction</button>
                  <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><Download size={16} />Download PDF</button>
                  <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]"><Printer size={16} />Print</button>
                </div>
              </div>
              <div className="space-y-3">
                <h3 className="font-black">Approval Timeline</h3>
                {(selectedEvent.history || []).map((history) => (
                  <div key={history.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                    <p className="font-black">{history.action} - {history.status}</p>
                    <p className="text-xs font-bold text-[#525252]">{history.actor} / {new Date(history.createdAt).toLocaleString()}</p>
                    <p className="mt-1 text-sm font-semibold">{history.notes}</p>
                  </div>
                ))}
                <DetailBox label="Status History" value={(selectedEvent.history || []).map((history) => history.status).join(" -> ")} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LifeEventsDashboard;
