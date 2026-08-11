import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Eye,
  FileText,
  Paperclip,
  Send,
  XCircle
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const initialRequests = [
  {
    id: 1,
    requestType: "Base Schedule Request",
    date: "2026-06-24",
    startTime: "09:00",
    endTime: "18:00",
    reason: "Update base schedule for project delivery week.",
    attachment: "schedule-note.pdf",
    status: "Pending",
    submittedDate: "2026-06-24",
    managerComment: "Awaiting manager review"
  },
  {
    id: 2,
    requestType: "Absence Request",
    date: "2026-06-20",
    startTime: "09:00",
    endTime: "13:00",
    reason: "Medical appointment.",
    attachment: "",
    status: "Approved",
    submittedDate: "2026-06-19",
    managerComment: "Approved"
  },
  {
    id: 3,
    requestType: "Additional Time Request",
    date: "2026-06-18",
    startTime: "18:00",
    endTime: "20:00",
    reason: "Production deployment support.",
    attachment: "deployment-summary.docx",
    status: "Rejected",
    submittedDate: "2026-06-18",
    managerComment: "Use compensatory time policy"
  }
];

const emptyForm = {
  requestType: "Base Schedule Request",
  date: "",
  startTime: "",
  endTime: "",
  reason: "",
  attachment: ""
};

const statusClasses = {
  Pending: "bg-[#fff8e1] text-[#8a6100] border-[#f1c21b]",
  Approved: "bg-[#defbe6] text-[#198038] border-[#a7f0ba]",
  Rejected: "bg-[#fff1f1] text-[#da1e28] border-[#ffd7d9]"
};

const formatDate = (value) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const TimeRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState(initialRequests);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  const summary = useMemo(() => ({
    total: requests.length,
    pending: requests.filter((item) => item.status === "Pending").length,
    approved: requests.filter((item) => item.status === "Approved").length,
    rejected: requests.filter((item) => item.status === "Rejected").length
  }), [requests]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;
    setForm((current) => ({ ...current, [name]: files?.[0]?.name || value }));
  };

  const submitRequest = (event) => {
    event.preventDefault();
    if (!form.requestType || !form.date || !form.startTime || !form.endTime || !form.reason.trim()) {
      setError("Request type, date, start time, end time, and reason are required.");
      return;
    }

    setRequests((current) => [
      {
        ...form,
        id: Date.now(),
        status: "Pending",
        submittedDate: new Date().toISOString().slice(0, 10),
        managerComment: "Awaiting manager review"
      },
      ...current
    ]);
    setForm(emptyForm);
    setError("");
  };

  return (
    <div className="min-h-[calc(100vh-160px)] space-y-5 bg-[#f4f4f4] p-4 text-[#161616] lg:p-6">
      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate("/hr-dashboard")}
              className="mb-3 inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]"
            >
              <ArrowLeft size={16} />
              Back to Employee Self Service
            </button>
            <h2 className="text-2xl font-bold">Employee Time Requests</h2>
            <p className="mt-1 text-sm font-semibold text-[#525252]">Submit schedule, absence, and additional time requests for manager review.</p>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total Requests", value: summary.total, icon: FileText },
          { label: "Pending Requests", value: summary.pending, icon: CalendarCheck },
          { label: "Approved Requests", value: summary.approved, icon: CheckCircle2 },
          { label: "Rejected Requests", value: summary.rejected, icon: XCircle }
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
        <h3 className="text-lg font-bold">Create New Time Request</h3>
        <form className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4" onSubmit={submitRequest}>
          <select name="requestType" value={form.requestType} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm">
            <option>Base Schedule Request</option>
            <option>Absence Request</option>
            <option>Additional Time Request</option>
          </select>
          <input name="date" type="date" value={form.date} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" />
          <input name="startTime" type="time" value={form.startTime} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" />
          <input name="endTime" type="time" value={form.endTime} onChange={handleChange} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm" />
          <textarea
            name="reason"
            value={form.reason}
            onChange={handleChange}
            className="min-h-24 rounded border border-[#e0e0e0] px-3 py-2 text-sm md:col-span-2 xl:col-span-3"
            placeholder="Reason / Description"
          />
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded border border-dashed border-[#c6c6c6] bg-[#f4f4f4] px-3 py-2 text-center text-sm font-bold text-[#525252]">
            <Paperclip size={18} className="text-[#0f62fe]" />
            {form.attachment || "Upload attachment"}
            <input type="file" name="attachment" onChange={handleChange} className="hidden" />
          </label>
          {error && <p className="rounded border border-[#ffd7d9] bg-[#fff1f1] px-3 py-2 text-sm font-bold text-[#da1e28] md:col-span-2 xl:col-span-4">{error}</p>}
          <div className="md:col-span-2 xl:col-span-4">
            <button type="submit" className="inline-flex h-10 items-center gap-2 rounded bg-[#0f62fe] px-4 text-sm font-bold text-white hover:bg-[#0043ce]">
              <Send size={16} />
              Submit Request
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <h3 className="text-lg font-bold">Request History</h3>
        <div className="mt-4 overflow-auto rounded border border-[#e0e0e0]">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
              <tr>
                {["Request Type", "Date", "Status", "Submitted Date", "Manager Comment", "Action"].map((heading) => (
                  <th key={heading} className="px-4 py-3">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0e0e0]">
              {requests.map((request) => (
                <tr key={request.id} className="hover:bg-[#f8fbff]">
                  <td className="px-4 py-3 font-bold text-[#161616]">{request.requestType}</td>
                  <td className="px-4 py-3">{formatDate(request.date)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded border px-2 py-1 text-xs font-bold ${statusClasses[request.status]}`}>{request.status}</span>
                  </td>
                  <td className="px-4 py-3">{formatDate(request.submittedDate)}</td>
                  <td className="px-4 py-3">{request.managerComment}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => setSelected(request)} className="inline-flex items-center gap-1 text-xs font-bold text-[#0f62fe]">
                      <Eye size={15} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4">
          <section className="w-full max-w-lg rounded-lg border border-[#e0e0e0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Request Details</h3>
              <button onClick={() => setSelected(null)} className="text-[#525252]">Close</button>
            </div>
            <div className="mt-4 grid gap-3 text-sm">
              {[
                ["Request Type", selected.requestType],
                ["Date", formatDate(selected.date)],
                ["Start Time", selected.startTime],
                ["End Time", selected.endTime],
                ["Reason", selected.reason],
                ["Attachment", selected.attachment || "No attachment"],
                ["Status", selected.status],
                ["Manager Comment", selected.managerComment]
              ].map(([label, value]) => (
                <div key={label} className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{label}</p>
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

export default TimeRequests;
