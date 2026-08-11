import { BookOpen, CheckCircle2, Headphones, HelpCircle, Loader2, MessageSquare, Search, Send, Ticket, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const categories = ["Getting Started", "HRMS User Guide", "Attendance", "Leave", "Payroll", "Recruitment", "Performance", "Reports", "Contact Support", "FAQs"];
const priorities = ["Low", "Medium", "High", "Critical"];
const issueCategories = ["HR Support", "Attendance", "Leave", "Payroll", "Recruitment", "Performance", "Reports", "System", "Access", "Others"];
const inputClass = "input min-h-[42px]";

const initialForm = {
  employeeName: "",
  employeeCode: "",
  department: "",
  category: "HR Support",
  subject: "",
  description: "",
  priority: "Medium",
  attachment: "",
};

const HelpCenter = () => {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2800);
  };

  const loadHelp = async (searchText = search) => {
    setLoading(true);
    setError("");
    try {
      const params = searchText ? `?search=${encodeURIComponent(searchText)}` : "";
      const [articleRes, faqRes, ticketRes] = await Promise.all([
        api.get(`/help/articles${params}`),
        api.get(`/help/faqs${params}`),
        api.get("/help/tickets/my?limit=8"),
      ]);
      setArticles(articleRes.data.data || []);
      setFaqs(faqRes.data.data || []);
      setTickets(ticketRes.data.data || []);
    } catch (err) {
      setError(err.message || "Help Center could not be loaded.");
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
    }));
    loadHelp();
  }, [user]);

  const visibleArticles = useMemo(() => articles.slice(0, 8), [articles]);
  const visibleFaqs = useMemo(() => faqs.slice(0, 8), [faqs]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const openArticle = async (article) => {
    try {
      const res = await api.get(`/help/articles/${article.id}`);
      setSelectedArticle(res.data.data);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const submitTicket = async (event) => {
    event.preventDefault();
    try {
      await api.post("/help/tickets", form);
      notify("Support ticket submitted");
      setForm((current) => ({ ...initialForm, employeeName: current.employeeName, employeeCode: current.employeeCode, department: current.department }));
      loadHelp();
    } catch (err) {
      notify(err.message || "Ticket could not be submitted", "error");
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadHelp}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Support</p>
              <h1 className="mt-1 text-2xl font-black">Help Center</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">Search HRMS help articles, read FAQs, raise support tickets, and contact HR/Admin support.</p>
            </div>
            <label className="relative w-full lg:max-w-md">
              <Search className="absolute left-3 top-3 text-slate-400" size={16} />
              <input className={`${inputClass} pl-9`} placeholder="Search Help Center" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && loadHelp()} />
            </label>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {categories.map((category) => (
            <button key={category} className="carbon-tile text-left hover:border-[#0f62fe]" onClick={() => { setSearch(category); loadHelp(category); }}>
              <HelpCircle className="text-[#0f62fe]" size={20} />
              <p className="mt-3 text-sm font-black">{category}</p>
            </button>
          ))}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_390px]">
          <div className="space-y-4">
            <section className="carbon-panel">
              <h2 className="carbon-title">User Guide</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {visibleArticles.length ? visibleArticles.map((article) => (
                  <button key={article.id} className="border border-slate-200 bg-white p-4 text-left hover:border-[#0f62fe]" onClick={() => openArticle(article)}>
                    <div className="flex items-start gap-3">
                      <BookOpen className="mt-1 text-[#0f62fe]" size={18} />
                      <div>
                        <p className="font-black">{article.title}</p>
                        <p className="mt-1 text-xs font-bold text-slate-500">{article.category} - {article.views || 0} views</p>
                        <p className="mt-2 line-clamp-2 text-sm font-semibold text-slate-600">{article.content}</p>
                      </div>
                    </div>
                  </button>
                )) : <Empty text="No help articles found" />}
              </div>
            </section>

            <section className="carbon-panel">
              <h2 className="carbon-title">FAQ Section</h2>
              <div className="mt-4 grid gap-3">
                {visibleFaqs.length ? visibleFaqs.map((faq) => (
                  <div className="border border-slate-200 bg-white p-4" key={faq.id}>
                    <p className="font-black">{faq.question}</p>
                    <p className="mt-2 text-sm font-semibold text-slate-600">{faq.answer}</p>
                    <p className="mt-2 text-xs font-bold text-[#0f62fe]">{faq.category}</p>
                  </div>
                )) : <Empty text="No FAQs found" />}
              </div>
            </section>

            <section className="carbon-panel">
              <h2 className="carbon-title">Recent Tickets</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Ticket ID", "Subject", "Category", "Priority", "Status", "Updated"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead>
                  <tbody>
                    {tickets.length ? tickets.map((ticket) => (
                      <tr className="border-t border-slate-100" key={ticket.id}>
                        <td className="px-3 py-3 font-bold">{ticket.ticketNumber}</td>
                        <td className="px-3 py-3">{ticket.subject}</td>
                        <td className="px-3 py-3">{ticket.category}</td>
                        <td className="px-3 py-3"><Badge tone={["High", "Critical"].includes(ticket.priority) ? "red" : "blue"}>{ticket.priority}</Badge></td>
                        <td className="px-3 py-3"><Badge tone={ticket.status === "Closed" || ticket.status === "Resolved" ? "green" : "slate"}>{ticket.status}</Badge></td>
                        <td className="px-3 py-3">{new Date(ticket.updatedAt).toLocaleString()}</td>
                      </tr>
                    )) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="6">No tickets found</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <form className="carbon-panel" onSubmit={submitTicket}>
              <h2 className="carbon-title">Support Ticket Form</h2>
              <div className="mt-4 grid gap-3">
                <input className={inputClass} placeholder="Employee Name" value={form.employeeName} onChange={(event) => updateForm("employeeName", event.target.value)} />
                <input className={inputClass} placeholder="Employee ID" value={form.employeeCode} onChange={(event) => updateForm("employeeCode", event.target.value)} />
                <input className={inputClass} placeholder="Department" value={form.department} onChange={(event) => updateForm("department", event.target.value)} />
                <select className={inputClass} value={form.category} onChange={(event) => updateForm("category", event.target.value)}>{issueCategories.map((item) => <option key={item}>{item}</option>)}</select>
                <input className={inputClass} placeholder="Subject" value={form.subject} onChange={(event) => updateForm("subject", event.target.value)} />
                <textarea className="input min-h-[120px]" placeholder="Description" value={form.description} onChange={(event) => updateForm("description", event.target.value)} />
                <select className={inputClass} value={form.priority} onChange={(event) => updateForm("priority", event.target.value)}>{priorities.map((item) => <option key={item}>{item}</option>)}</select>
                <label className="flex min-h-[42px] items-center gap-2 border border-[#8d8d8d] bg-white px-3 text-sm font-bold text-slate-600">
                  <Upload size={16} />
                  Attachment Upload
                  <input type="file" className="hidden" onChange={(event) => updateForm("attachment", event.target.files?.[0]?.name || "")} />
                </label>
              </div>
              <button className="btn-primary mt-4 w-full" type="submit"><Send size={16} /> Raise Support Ticket</button>
            </form>

            <section className="carbon-panel">
              <h2 className="carbon-title">Contact Support</h2>
              <div className="mt-4 space-y-3">
                <div className="border border-slate-200 bg-white p-3">
                  <p className="font-black">HR/Admin Support</p>
                  <p className="text-sm font-semibold text-slate-600">hr.support@alishbatech.com</p>
                  <p className="text-sm font-semibold text-slate-600">Extension 2101</p>
                </div>
                <div className="border border-slate-200 bg-white p-3">
                  <p className="font-black">Payroll Support</p>
                  <p className="text-sm font-semibold text-slate-600">payroll.support@alishbatech.com</p>
                  <p className="text-sm font-semibold text-slate-600">Extension 2302</p>
                </div>
                <button className="btn-soft w-full" onClick={() => notify("Contact HR/Admin details are shown above")}><Headphones size={16} /> Contact HR/Admin</button>
              </div>
            </section>
          </aside>
        </section>
      </div>

      {selectedArticle && (
        <Modal title={selectedArticle.title} onClose={() => setSelectedArticle(null)}>
          <div className="border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase text-[#0f62fe]">{selectedArticle.category}</p>
            <p className="mt-3 text-sm font-semibold text-slate-700">{selectedArticle.content}</p>
          </div>
          <div className="mt-5 flex justify-end"><button className="btn-primary" onClick={() => setSelectedArticle(null)}><CheckCircle2 size={16} /> Done</button></div>
        </Modal>
      )}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Badge = ({ children, tone = "slate" }) => <span className={`inline-flex items-center border px-2 py-1 text-xs font-bold ${tone === "red" ? "border-red-200 bg-red-50 text-red-700" : tone === "blue" ? "border-blue-200 bg-blue-50 text-blue-700" : tone === "green" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>{children}</span>;

export default HelpCenter;
