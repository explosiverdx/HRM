import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  FilePlus2,
  Pencil,
  Save,
  Search,
  Send,
  Trash2,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const emptyForm = {
  date: "",
  project: "",
  task: "",
  checkInTime: "",
  checkOutTime: "",
  totalHours: "",
  overtime: "0",
  status: "draft",
  notes: ""
};

const sampleRows = [
  {
    _id: "sample-1",
    date: "2026-06-22",
    project: "HRMS Portal",
    task: "Employee self-service review",
    checkInTime: "09:05",
    checkOutTime: "18:00",
    totalHours: 8.5,
    overtime: 0.5,
    status: "submitted",
    notes: "Reviewed employee service workflow."
  },
  {
    _id: "sample-2",
    date: "2026-06-23",
    project: "Payroll",
    task: "Timesheet validation",
    checkInTime: "09:15",
    checkOutTime: "17:45",
    totalHours: 8,
    overtime: 0,
    status: "draft",
    notes: "Prepared validation scenarios."
  }
];

const statusStyles = {
  draft: "bg-[#f4f4f4] text-[#525252]",
  submitted: "bg-[#edf5ff] text-[#0f62fe]",
  approved: "bg-[#defbe6] text-[#198038]",
  rejected: "bg-[#ffd7d9] text-[#da1e28]"
};

const formatDate = (value) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const dayName = (value) => new Date(value).toLocaleDateString("en-US", { weekday: "long" });

const Timesheet = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState({ week: "", month: "", status: "all", search: "" });
  const [loading, setLoading] = useState(false);

  const canApprove = ["admin", "hr", "manager"].includes(user?.role);

  const loadTimesheets = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filters.week) params.week = filters.week;
      if (filters.month) params.month = filters.month;
      if (filters.status !== "all") params.status = filters.status;
      const { data } = await api.get("/timesheets", { params });
      setRows(data.data);
    } catch (requestError) {
      setRows(sampleRows);
      setNotice(`Showing sample entries. ${requestError.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimesheets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.week, filters.month, filters.status]);

  const filteredRows = useMemo(() => {
    const query = filters.search.toLowerCase();
    if (!query) return rows;
    return rows.filter((row) => [row.project, row.task, row.status].some((value) => String(value).toLowerCase().includes(query)));
  }, [filters.search, rows]);

  const summary = useMemo(() => ({
    totalHours: filteredRows.reduce((total, row) => total + Number(row.totalHours || 0), 0),
    overtime: filteredRows.reduce((total, row) => total + Number(row.overtime || 0), 0),
    submitted: filteredRows.filter((row) => row.status === "submitted").length,
    pending: filteredRows.filter((row) => row.status === "submitted").length
  }), [filteredRows]);

  const validateForm = (payload) => {
    if (!payload.date || !payload.project || !payload.task || !payload.checkInTime || !payload.checkOutTime || payload.totalHours === "") {
      return "Date, project, task, check-in, check-out, and total hours are required";
    }
    if (Number(payload.totalHours) > 24) return "Total hours cannot exceed 24";
    if (Number(payload.overtime || 0) > 24) return "Overtime cannot exceed 24";
    const duplicate = rows.find((row) => row.date?.slice(0, 10) === payload.date && row.id !== editingId);
    if (duplicate) return "A timesheet entry already exists for this date";
    return "";
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
  };

  const saveTimesheet = async (status = form.status) => {
    const payload = { ...form, status, totalHours: Number(form.totalHours), overtime: Number(form.overtime || 0) };
    const validationMessage = validateForm(payload);
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setError("");
    try {
      if (editingId) {
        const { data } = await api.put(`/timesheets/${editingId}`, payload);
        setRows((current) => current.map((row) => row.id === editingId ? data.data : row));
        setNotice("Timesheet updated");
      } else {
        const { data } = await api.post("/timesheets", payload);
        setRows((current) => [data.data, ...current]);
        setNotice(status === "submitted" ? "Timesheet submitted" : "Draft saved");
      }
      resetForm();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const editRow = (row) => {
    setEditingId(row.id);
    setForm({
      date: row.date?.slice(0, 10) || "",
      project: row.project || "",
      task: row.task || "",
      checkInTime: row.checkInTime || "",
      checkOutTime: row.checkOutTime || "",
      totalHours: String(row.totalHours ?? ""),
      overtime: String(row.overtime ?? 0),
      status: row.status || "draft",
      notes: row.notes || ""
    });
  };

  const deleteRow = async (row) => {
    try {
      await api.delete(`/timesheets/${row.id}`);
      setRows((current) => current.filter((item) => item.id !== row.id));
      setNotice("Timesheet deleted");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const submitRow = async (row) => {
    try {
      const { data } = await api.patch(`/timesheets/${row.id}/submit`);
      setRows((current) => current.map((item) => item.id === row.id ? data.data : item));
      setNotice("Timesheet submitted");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateStatus = async (row, status) => {
    try {
      const { data } = await api.patch(`/timesheets/${row.id}/status`, { status });
      setRows((current) => current.map((item) => item.id === row.id ? data.data : item));
      setNotice(`Timesheet ${status}`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] p-4 text-[#161616] lg:p-6">
      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate("/hr-dashboard")}
              className="mb-3 inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]"
            >
              <ArrowLeft size={16} />
              Back to Employee Self Service
            </button>
            <h2 className="text-2xl font-bold">Employee Timesheet</h2>
            <p className="mt-1 text-sm font-semibold text-[#525252]">Create, save, submit, and track your timesheet entries.</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <label className="text-xs font-bold text-[#525252]">
              Week
              <input type="date" value={filters.week} onChange={(event) => setFilters((current) => ({ ...current, week: event.target.value, month: "" }))} className="mt-1 h-10 w-full rounded border border-[#e0e0e0] px-3 text-sm" />
            </label>
            <label className="text-xs font-bold text-[#525252]">
              Month
              <input type="month" value={filters.month} onChange={(event) => setFilters((current) => ({ ...current, month: event.target.value, week: "" }))} className="mt-1 h-10 w-full rounded border border-[#e0e0e0] px-3 text-sm" />
            </label>
            <label className="text-xs font-bold text-[#525252]">
              Status
              <select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))} className="mt-1 h-10 w-full rounded border border-[#e0e0e0] px-3 text-sm">
                <option value="all">All</option>
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
            <label className="text-xs font-bold text-[#525252]">
              Search
              <span className="mt-1 flex h-10 items-center gap-2 rounded border border-[#e0e0e0] px-3">
                <Search size={15} />
                <input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} className="w-full bg-transparent text-sm outline-none" placeholder="Search" />
              </span>
            </label>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Hours", value: summary.totalHours.toFixed(1), icon: Clock3 },
          { label: "Overtime Hours", value: summary.overtime.toFixed(1), icon: CalendarDays },
          { label: "Submitted Entries", value: summary.submitted, icon: Send },
          { label: "Pending Approval", value: summary.pending, icon: CheckCircle2 }
        ].map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-lg border border-[#e0e0e0] bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-[#525252]">{label}</p>
              <Icon size={19} className="text-[#0f62fe]" />
            </div>
            <p className="mt-3 text-2xl font-bold">{value}</p>
          </article>
        ))}
      </section>

      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold">{editingId ? "Edit Timesheet" : "Add Timesheet"}</h3>
          {editingId && <button className="text-sm font-bold text-[#0f62fe]" onClick={resetForm}>Cancel edit</button>}
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <input name="date" type="date" value={form.date} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" />
          <input name="project" value={form.project} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" placeholder="Project" />
          <input name="task" value={form.task} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" placeholder="Task" />
          <select name="status" value={form.status} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm">
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
          </select>
          <input name="checkInTime" type="time" value={form.checkInTime} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" />
          <input name="checkOutTime" type="time" value={form.checkOutTime} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" />
          <input name="totalHours" type="number" max="24" min="0" step="0.25" value={form.totalHours} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" placeholder="Total Hours" />
          <input name="overtime" type="number" max="24" min="0" step="0.25" value={form.overtime} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" placeholder="Overtime" />
          <textarea name="notes" value={form.notes} onChange={handleChange} className="min-h-20 rounded border border-[#e0e0e0] px-3 py-2 text-sm md:col-span-2 xl:col-span-4" placeholder="Notes" />
        </div>
        {error && <p className="mt-3 rounded border border-[#ffd7d9] bg-[#fff1f1] px-3 py-2 text-sm font-bold text-[#da1e28]">{error}</p>}
        {notice && <p className="mt-3 rounded border border-[#c6f6d5] bg-[#f0fff4] px-3 py-2 text-sm font-bold text-[#198038]">{notice}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="flex h-10 items-center gap-2 rounded border border-[#0f62fe] bg-white px-4 text-sm font-bold text-[#0f62fe]" onClick={() => saveTimesheet("draft")}>
            <Save size={16} /> Save Draft
          </button>
          <button className="flex h-10 items-center gap-2 rounded bg-[#0f62fe] px-4 text-sm font-bold text-white" onClick={() => saveTimesheet("submitted")}>
            <FilePlus2 size={16} /> Submit Timesheet
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">Timesheet Table</h3>
          {loading && <span className="text-sm font-bold text-[#525252]">Loading...</span>}
        </div>
        <div className="overflow-auto rounded border border-[#e0e0e0]">
          <table className="w-full min-w-[1180px] text-left text-sm">
            <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
              <tr>
                {["Date", "Day", "Project", "Task", "Check-in Time", "Check-out Time", "Total Hours", "Overtime", "Status", "Action"].map((heading) => (
                  <th key={heading} className="px-4 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0e0e0]">
              {filteredRows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-semibold">{formatDate(row.date)}</td>
                  <td className="px-4 py-3">{dayName(row.date)}</td>
                  <td className="px-4 py-3">{row.project}</td>
                  <td className="px-4 py-3">{row.task}</td>
                  <td className="px-4 py-3">{row.checkInTime}</td>
                  <td className="px-4 py-3">{row.checkOutTime}</td>
                  <td className="px-4 py-3">{row.totalHours}</td>
                  <td className="px-4 py-3">{row.overtime}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-1 text-xs font-bold ${statusStyles[row.status]}`}>{row.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button title="View details" onClick={() => setSelected(row)} className="text-[#0f62fe]"><Eye size={16} /></button>
                      <button title="Edit" onClick={() => editRow(row)} className="text-[#0f62fe]"><Pencil size={16} /></button>
                      <button title="Delete" onClick={() => deleteRow(row)} className="text-[#da1e28]"><Trash2 size={16} /></button>
                      {row.status === "draft" && <button title="Submit" onClick={() => submitRow(row)} className="text-[#198038]"><Send size={16} /></button>}
                      {canApprove && row.status === "submitted" && (
                        <>
                          <button className="text-xs font-bold text-[#198038]" onClick={() => updateStatus(row, "approved")}>Approve</button>
                          <button className="text-xs font-bold text-[#da1e28]" onClick={() => updateStatus(row, "rejected")}>Reject</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan="10" className="px-4 py-8 text-center font-semibold text-[#525252]">No timesheet entries found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4">
          <section className="w-full max-w-xl rounded-lg border border-[#e0e0e0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Timesheet Details</h3>
              <button onClick={() => setSelected(null)}><X size={20} /></button>
            </div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              {[
                ["Date", formatDate(selected.date)],
                ["Day", dayName(selected.date)],
                ["Project", selected.project],
                ["Task", selected.task],
                ["Check-in", selected.checkInTime],
                ["Check-out", selected.checkOutTime],
                ["Total Hours", selected.totalHours],
                ["Overtime", selected.overtime],
                ["Status", selected.status],
                ["Notes", selected.notes || "No notes"]
              ].map(([label, value]) => (
                <div key={label} className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                  <p className="text-xs font-bold text-[#525252]">{label}</p>
                  <p className="mt-1 font-bold text-[#161616]">{value}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default Timesheet;
