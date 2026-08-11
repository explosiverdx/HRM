import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Download,
  Edit3,
  FileDown,
  FileText,
  Headphones,
  LifeBuoy,
  MessageSquare,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Star,
  Ticket,
  Upload,
  Users
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const categories = [
  "IT Support",
  "HR Support",
  "Payroll",
  "Attendance",
  "Leave",
  "Recruitment",
  "Finance",
  "Administration",
  "Asset Request",
  "Laptop/Desktop",
  "Printer",
  "Internet",
  "Email",
  "Software Access",
  "Mobile App",
  "Live Tracking",
  "Security",
  "Others"
];

const priorities = ["Low", "Medium", "High", "Critical"];
const statuses = ["Open", "Assigned", "In Progress", "Pending User", "Pending HR", "Pending IT", "Resolved", "Closed", "Rejected"];

const initialForm = {
  employeeName: "",
  employeeCode: "",
  department: "",
  officeLocation: "",
  category: "IT Support",
  priority: "Medium",
  subject: "",
  description: "",
  attachment: "",
  screenshot: ""
};

const quickActions = [
  { label: "Raise New Ticket", icon: Plus },
  { label: "My Tickets", icon: Ticket },
  { label: "Knowledge Base", icon: BookOpen },
  { label: "FAQ", icon: LifeBuoy },
  { label: "Live Chat", icon: MessageSquare },
  { label: "Call Help Desk", icon: Phone },
  { label: "Download Forms", icon: Download },
  { label: "Remote Support", icon: Headphones },
  { label: "Report System Issue", icon: AlertTriangle }
];

const chartItems = [
  "Tickets by Category",
  "Tickets by Department",
  "Monthly Tickets",
  "Resolution Trend",
  "Agent Performance",
  "SLA Compliance"
];

const toneByPriority = {
  Low: "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]",
  Medium: "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  High: "border-[#ff832b] bg-[#fff2e8] text-[#8a3800]",
  Critical: "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]"
};

const toneByStatus = {
  Open: "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]",
  Assigned: "border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]",
  "In Progress": "border-[#4589ff] bg-[#edf5ff] text-[#0043ce]",
  "Pending User": "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  "Pending HR": "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  "Pending IT": "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]",
  Resolved: "border-[#24a148] bg-[#defbe6] text-[#0e6027]",
  Closed: "border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]",
  Rejected: "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]"
};

const StatCard = ({ title, value, icon: Icon, tone, trend }) => (
  <div className="group border border-[#e0e0e0] bg-white p-4 transition hover:border-[#0f62fe] hover:shadow-sm">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-wide text-[#525252]">{title}</p>
        <p className="mt-2 text-2xl font-black text-[#161616]">{value}</p>
        <p className="mt-1 text-xs font-bold text-[#24a148]">{trend}</p>
      </div>
      <span className={`grid h-11 w-11 place-items-center border ${tone}`}>
        <Icon size={20} />
      </span>
    </div>
  </div>
);

const HelpDeskHome = () => {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filters, setFilters] = useState({ search: "", department: "All", category: "All", priority: "All", status: "All", sort: "Newest" });
  const [form, setForm] = useState(initialForm);
  const raiseTicketRef = useRef(null);
  const ticketsRef = useRef(null);
  const knowledgeRef = useRef(null);
  const chatRef = useRef(null);
  const teamRef = useRef(null);

  const fetchHelpDesk = async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboardResponse, ticketsResponse] = await Promise.all([
        api.get("/help-desk/dashboard"),
        api.get("/help-desk/tickets")
      ]);
      setDashboard(dashboardResponse.data.data);
      setTickets(ticketsResponse.data.data || []);
    } catch {
      setError("Help Desk data could not be loaded. Please confirm the server is running and migrations are applied.");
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
      officeLocation: "Head Office"
    }));
    fetchHelpDesk();
  }, [user]);

  const stats = dashboard?.stats || {
    totalTickets: 0,
    openTickets: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    highPriority: 0,
    slaBreached: 0,
    averageResolutionTime: "0h"
  };

  const departments = useMemo(() => ["All", ...new Set(tickets.map((ticketItem) => ticketItem.department).filter(Boolean))], [tickets]);

  const filteredTickets = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    const filtered = tickets.filter((ticketItem) => {
      const matchesSearch =
        !search ||
        ticketItem.ticketNumber.toLowerCase().includes(search) ||
        ticketItem.subject.toLowerCase().includes(search) ||
        ticketItem.category.toLowerCase().includes(search);
      const matchesDepartment = filters.department === "All" || ticketItem.department === filters.department;
      const matchesCategory = filters.category === "All" || ticketItem.category === filters.category;
      const matchesPriority = filters.priority === "All" || ticketItem.priority === filters.priority;
      const matchesStatus = filters.status === "All" || ticketItem.status === filters.status;
      return matchesSearch && matchesDepartment && matchesCategory && matchesPriority && matchesStatus;
    });

    if (filters.sort === "Oldest") return [...filtered].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    if (filters.sort === "Priority") return [...filtered].sort((a, b) => priorities.indexOf(b.priority) - priorities.indexOf(a.priority));
    if (filters.sort === "Status") return [...filtered].sort((a, b) => a.status.localeCompare(b.status));
    return filtered;
  }, [filters, tickets]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const scrollTo = (ref) => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const handleQuickAction = (label) => {
    setError("");
    setSuccess("");

    if (label === "Raise New Ticket") {
      scrollTo(raiseTicketRef);
      return;
    }

    if (label === "My Tickets") {
      scrollTo(ticketsRef);
      return;
    }

    if (label === "Knowledge Base" || label === "FAQ") {
      scrollTo(knowledgeRef);
      return;
    }

    if (label === "Live Chat") {
      scrollTo(chatRef);
      return;
    }

    if (label === "Call Help Desk") {
      scrollTo(teamRef);
      setSuccess("Help Desk phone numbers are shown in the Help Desk Team section.");
      return;
    }

    if (label === "Download Forms") {
      setSuccess("Download Forms request selected. Raise a ticket with category Administration if you need a specific form.");
      updateForm("category", "Administration");
      updateForm("subject", "Download Forms Request");
      scrollTo(raiseTicketRef);
      return;
    }

    if (label === "Remote Support") {
      setSuccess("Remote Support request selected. Submit the pre-filled ticket to contact IT support.");
      updateForm("category", "IT Support");
      updateForm("subject", "Remote Support Request");
      scrollTo(raiseTicketRef);
      return;
    }

    if (label === "Report System Issue") {
      updateForm("category", "IT Support");
      updateForm("priority", "High");
      updateForm("subject", "System Issue Report");
      scrollTo(raiseTicketRef);
    }
  };

  const submitTicket = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      await api.post("/help-desk/tickets", form);
      setSuccess("Ticket submitted successfully.");
      setForm((current) => ({ ...initialForm, employeeName: current.employeeName, employeeCode: current.employeeCode, department: current.department, officeLocation: current.officeLocation }));
      fetchHelpDesk();
    } catch (requestError) {
      setError(requestError.message || "Ticket could not be submitted.");
    }
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] text-[#161616]">
      <section className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#0f62fe]">
              <LifeBuoy size={24} />
              <h1 className="text-2xl font-black text-[#161616]">Help Desk Home</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#525252]">Raise requests, track ticket status, and get support for HR, IT, Payroll, Administration, and Facilities.</p>
          </div>
          <button type="button" onClick={fetchHelpDesk} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {error && <div className="border border-[#da1e28] bg-[#fff1f1] p-3 text-sm font-bold text-[#a2191f]">{error}</div>}
      {success && <div className="border border-[#24a148] bg-[#defbe6] p-3 text-sm font-bold text-[#0e6027]">{success}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Tickets" value={stats.totalTickets} icon={Ticket} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" trend="+12% this month" />
        <StatCard title="Open Tickets" value={stats.openTickets} icon={Clock3} tone="border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]" trend="Needs attention" />
        <StatCard title="In Progress" value={stats.inProgress} icon={RefreshCw} tone="border-[#4589ff] bg-[#edf5ff] text-[#0043ce]" trend="Active queue" />
        <StatCard title="Resolved" value={stats.resolved} icon={CheckCircle2} tone="border-[#24a148] bg-[#defbe6] text-[#0e6027]" trend="+8 resolved" />
        <StatCard title="Closed" value={stats.closed} icon={ShieldCheck} tone="border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]" trend="Completed" />
        <StatCard title="High Priority" value={stats.highPriority} icon={AlertTriangle} tone="border-[#ff832b] bg-[#fff2e8] text-[#8a3800]" trend="Monitor SLA" />
        <StatCard title="SLA Breached" value={stats.slaBreached} icon={AlertTriangle} tone="border-[#da1e28] bg-[#fff1f1] text-[#a2191f]" trend="Escalation ready" />
        <StatCard title="Avg Resolution" value={stats.averageResolutionTime} icon={BarChart3} tone="border-[#8a3ffc] bg-[#f6f2ff] text-[#6929c4]" trend="Across teams" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Quick Actions</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-9">
          {quickActions.map(({ label, icon: Icon }) => (
            <button key={label} type="button" onClick={() => handleQuickAction(label)} className="flex min-h-[86px] flex-col items-center justify-center gap-2 border border-[#e0e0e0] bg-[#f4f4f4] px-3 text-center text-xs font-black text-[#161616] hover:border-[#0f62fe] hover:bg-[#edf5ff]">
              <Icon size={20} className="text-[#0f62fe]" />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <form ref={raiseTicketRef} onSubmit={submitTicket} className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Raise New Ticket</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Employee Name" value={form.employeeName} onChange={(event) => updateForm("employeeName", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Employee ID" value={form.employeeCode} onChange={(event) => updateForm("employeeCode", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Department" value={form.department} onChange={(event) => updateForm("department", event.target.value)} />
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Office Location" value={form.officeLocation} onChange={(event) => updateForm("officeLocation", event.target.value)} />
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={form.category} onChange={(event) => updateForm("category", event.target.value)}>
              {categories.map((category) => <option key={category}>{category}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={form.priority} onChange={(event) => updateForm("priority", event.target.value)}>
              {priorities.map((priority) => <option key={priority}>{priority}</option>)}
            </select>
            <input className="h-11 border border-[#8d8d8d] px-3 text-sm font-semibold sm:col-span-2" placeholder="Subject" value={form.subject} onChange={(event) => updateForm("subject", event.target.value)} />
            <textarea className="min-h-[120px] border border-[#8d8d8d] p-3 text-sm font-semibold sm:col-span-2" placeholder="Description" value={form.description} onChange={(event) => updateForm("description", event.target.value)} />
            <label className="flex h-11 items-center gap-2 border border-[#8d8d8d] px-3 text-sm font-bold text-[#525252]">
              <Upload size={16} />
              Attachment Upload
              <input type="file" className="hidden" onChange={(event) => updateForm("attachment", event.target.files?.[0]?.name || "")} />
            </label>
            <label className="flex h-11 items-center gap-2 border border-[#8d8d8d] px-3 text-sm font-bold text-[#525252]">
              <Upload size={16} />
              Screenshot Upload
              <input type="file" className="hidden" onChange={(event) => updateForm("screenshot", event.target.files?.[0]?.name || "")} />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
              <Send size={16} />
              Submit
            </button>
            <button type="button" className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-bold text-[#393939]">
              <FileText size={16} />
              Save Draft
            </button>
          </div>
        </form>

        <section className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Search & Filter</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <label className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" size={16} />
              <input className="h-11 w-full border border-[#8d8d8d] pl-10 pr-3 text-sm font-semibold" placeholder="Global Search" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} />
            </label>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))}>
              {departments.map((department) => <option key={department}>{department}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.category} onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}>
              {["All", ...categories].map((category) => <option key={category}>{category}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}>
              {["All", ...priorities].map((priority) => <option key={priority}>{priority}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
              {["All", ...statuses].map((status) => <option key={status}>{status}</option>)}
            </select>
            <select className="h-11 border border-[#8d8d8d] px-3 text-sm font-bold" value={filters.sort} onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value }))}>
              {["Newest", "Oldest", "Priority", "Status"].map((sort) => <option key={sort}>{sort}</option>)}
            </select>
          </div>
        </section>
      </section>

      <section ref={ticketsRef} className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">My Recent Tickets</h2>
        {loading ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">Loading help desk tickets...</div>
        ) : filteredTickets.length === 0 ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">No tickets found. Raise a new ticket to get started.</div>
        ) : (
          <div className="mt-4 overflow-auto border border-[#e0e0e0]">
            <table className="w-full min-w-[1180px] text-left text-sm">
              <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
                <tr>
                  {["Ticket ID", "Subject", "Category", "Priority", "Assigned To", "Created Date", "Last Updated", "Status", "SLA", "Actions"].map((heading) => (
                    <th key={heading} className="px-4 py-3">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {filteredTickets.map((ticketItem) => (
                  <tr key={ticketItem.id} className="hover:bg-[#f8fbff]">
                    <td className="px-4 py-3 font-black">{ticketItem.ticketNumber}</td>
                    <td className="max-w-[220px] px-4 py-3 font-bold">{ticketItem.subject}</td>
                    <td className="px-4 py-3">{ticketItem.category}</td>
                    <td className="px-4 py-3"><span className={`border px-2 py-1 text-xs font-black ${toneByPriority[ticketItem.priority]}`}>{ticketItem.priority}</span></td>
                    <td className="px-4 py-3">{ticketItem.assignedTo}</td>
                    <td className="px-4 py-3">{new Date(ticketItem.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{new Date(ticketItem.updatedAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3"><span className={`border px-2 py-1 text-xs font-black ${toneByStatus[ticketItem.status]}`}>{ticketItem.status}</span></td>
                    <td className="px-4 py-3">{ticketItem.sla}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {[FileText, Edit3, MessageSquare, FileDown, Printer].map((Icon, index) => (
                          <button key={index} type="button" className="grid h-8 w-8 place-items-center border border-[#e0e0e0] bg-white text-[#0f62fe]">
                            <Icon size={14} />
                          </button>
                        ))}
                        {ticketItem.status === "Closed" && <button type="button" className="h-8 border border-[#0f62fe] px-2 text-xs font-bold text-[#0f62fe]">Reopen</button>}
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
        <div className="border border-[#e0e0e0] bg-white p-4 xl:col-span-2">
          <h2 className="text-lg font-black">Ticket Details Workspace</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {["Ticket Timeline", "Employee Information", "Conversation Thread", "Internal Notes", "Attachments", "Activity History", "Status History", "Resolution Notes", "Rating after completion"].map((item) => (
              <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm font-black text-[#161616]">{item}</div>
            ))}
          </div>
        </div>
        <div ref={chatRef} className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Live Chat</h2>
          <div className="mt-4 border border-[#24a148] bg-[#defbe6] p-3 text-sm font-bold text-[#0e6027]">Support is online</div>
          <div className="mt-3 space-y-2">
            <div className="border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm font-semibold">Agent is typing...</div>
            <div className="flex gap-2">
              <input className="h-10 flex-1 border border-[#8d8d8d] px-3 text-sm font-semibold" placeholder="Type a message" />
              <button type="button" className="grid h-10 w-10 place-items-center border border-[#0f62fe] bg-[#0f62fe] text-white"><Send size={16} /></button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div ref={teamRef} className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Help Desk Team</h2>
          <div className="mt-4 space-y-3">
            {(dashboard?.agents || []).map((agent) => (
              <div key={agent.id} className="flex items-center gap-3 border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                <span className="grid h-11 w-11 place-items-center border border-[#0f62fe] bg-[#edf5ff] font-black text-[#0f62fe]">{agent.name.slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0">
                  <p className="font-black">{agent.name}</p>
                  <p className="text-xs font-bold text-[#525252]">{agent.team} - {agent.extension}</p>
                  <p className="text-xs font-bold text-[#525252]">{agent.email}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div ref={knowledgeRef} className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Knowledge Base</h2>
          <div className="mt-4 space-y-3">
            {(dashboard?.articles || []).map((article) => (
              <div key={article.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                <p className="font-black">{article.title}</p>
                <p className="text-xs font-bold text-[#525252]">{article.category} - {article.views} views</p>
              </div>
            ))}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Announcements</h2>
          <div className="mt-4 space-y-3">
            {(dashboard?.announcements || []).map((announcement) => (
              <div key={announcement.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                <p className="font-black">{announcement.title}</p>
                <p className="text-xs font-bold text-[#525252]">{announcement.type}</p>
                <p className="mt-1 text-sm font-semibold">{announcement.message}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Help Desk Analytics</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {chartItems.map((item, index) => (
              <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-4">
                <div className="flex items-center justify-between">
                  <p className="font-black">{item}</p>
                  <BarChart3 size={18} className="text-[#0f62fe]" />
                </div>
                <div className="mt-4 h-2 bg-[#e0e0e0]">
                  <div className="h-2 bg-[#0f62fe]" style={{ width: `${45 + index * 7}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="border border-[#e0e0e0] bg-white p-4">
          <h2 className="text-lg font-black">Feedback</h2>
          <div className="mt-4 grid gap-3">
            <div className="flex gap-2 text-[#f1c21b]">{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={24} fill="currentColor" />)}</div>
            <textarea className="min-h-[100px] border border-[#8d8d8d] p-3 text-sm font-semibold" placeholder="Feedback Text" />
            <label className="flex items-center gap-2 text-sm font-bold text-[#393939]">
              <input type="checkbox" defaultChecked />
              Would you recommend support?
            </label>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HelpDeskHome;
