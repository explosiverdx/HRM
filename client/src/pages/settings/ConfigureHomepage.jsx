import { BriefcaseBusiness, Building2, CalendarCheck, Download, Eye, FileBarChart, LayoutDashboard, Loader2, MapPin, Pencil, Plus, RotateCcw, Save, Search, Settings, TrendingUp, Trash2, Users, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const iconMap = { LayoutDashboard, Users, CalendarCheck, Wallet, BriefcaseBusiness, TrendingUp, FileBarChart, Settings, MapPin, Building2 };
const emptyCard = { title: "", description: "", icon: "LayoutDashboard", route: "/", displayOrder: 1, enabled: true, featured: false, roles: [], quickActions: ["View"] };

const ConfigureHomepage = () => {
  const [data, setData] = useState({ config: {}, cards: [], roles: [], iconOptions: [], audits: [] });
  const [filters, setFilters] = useState({ search: "", status: "", role: "", page: 1, limit: 6 });
  const [draft, setDraft] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2400);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/homepage-config");
      setData(response.data.data || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const filteredCards = useMemo(() => {
    const search = filters.search.toLowerCase();
    return (data.cards || [])
      .filter((row) => (!search || JSON.stringify(row).toLowerCase().includes(search))
        && (!filters.status || (filters.status === "Enabled" ? row.enabled : !row.enabled))
        && (!filters.role || row.roles?.includes(filters.role)))
      .sort((a, b) => Number(a.displayOrder) - Number(b.displayOrder));
  }, [data.cards, filters.search, filters.status, filters.role]);
  const pageCount = Math.ceil(filteredCards.length / filters.limit) || 1;
  const pageRows = filteredCards.slice((filters.page - 1) * filters.limit, filters.page * filters.limit);

  const run = async (label, request) => {
    try {
      await request();
      notify(label);
      await loadAll();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const updateConfig = (patch) => setData((state) => ({ ...state, config: { ...state.config, ...patch } }));
  const updateCardLocal = (id, patch) => setData((state) => ({ ...state, cards: state.cards.map((row) => String(row.id) === String(id) ? { ...row, ...patch } : row) }));
  const reorderCard = (id, direction) => {
    const cards = [...data.cards].sort((a, b) => a.displayOrder - b.displayOrder);
    const index = cards.findIndex((row) => String(row.id) === String(id));
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= cards.length) return;
    const currentOrder = cards[index].displayOrder;
    cards[index].displayOrder = cards[targetIndex].displayOrder;
    cards[targetIndex].displayOrder = currentOrder;
    setData((state) => ({ ...state, cards }));
  };

  const saveAll = () => run("Homepage changes saved", () => api.put("/homepage-config", data));
  const resetDefault = () => run("Homepage reset to default", () => api.post("/homepage/reset"));
  const saveCard = () => {
    if (!draft.title || !draft.route) return notify("Card title and route are required", "error");
    const request = draft.id ? api.put(`/homepage-card/${draft.id}`, draft) : api.post("/homepage-card", draft);
    return run(draft.id ? "Homepage card updated" : "Homepage card created", () => request).then(() => setDraft(null));
  };
  const deleteCard = (row) => setConfirm({ title: "Delete homepage card?", action: () => run("Homepage card deleted", () => api.delete(`/homepage-card/${row.id}`)) });

  if (loading) return <Skeleton />;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onSave={() => setConfirm({ title: "Save homepage changes?", action: saveAll })} onReset={() => setConfirm({ title: "Reset homepage to default?", action: resetDefault })} />
        <HomepageConfiguration config={data.config || {}} update={updateConfig} roles={data.roles || []} />
        <Toolbar filters={filters} setFilters={setFilters} roles={data.roles || []} onAdd={() => setDraft({ ...emptyCard, roles: data.roles || [], displayOrder: (data.cards || []).length + 1 })} />
        <CardManagement rows={pageRows} roles={data.roles || []} updateCard={updateCardLocal} reorderCard={reorderCard} onView={setDetail} onEdit={setDraft} onDelete={deleteCard} />
        <Pagination page={filters.page} pages={pageCount} setFilters={setFilters} />
        <section className="grid gap-4 xl:grid-cols-[1fr_0.9fr]">
          <RoleConfiguration roles={data.roles || []} cards={data.cards || []} updateCard={updateCardLocal} />
          <LivePreview config={data.config || {}} cards={data.cards || []} />
        </section>
        <QuickActions cards={data.cards || []} updateCard={updateCardLocal} />
        <Audit rows={data.audits || []} />
      </div>
      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onEdit={() => { setDraft(detail); setDetail(null); }} />}
      {draft && <CardModal draft={draft} setDraft={setDraft} roles={data.roles || []} icons={data.iconOptions || Object.keys(iconMap)} onClose={() => setDraft(null)} onSave={() => setConfirm({ title: draft.id ? "Update homepage card?" : "Create homepage card?", action: saveCard })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this homepage configuration action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onSave, onReset }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Administration</p><h1 className="mt-1 text-2xl font-black">Configure Homepage</h1><p className="mt-1 text-sm font-semibold text-slate-600">Configure homepage cards, module visibility, quick actions, role access, ordering, routes, and live preview.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={onReset}><RotateCcw size={16} /> Reset to Default</button><button className="btn-primary" onClick={onSave}><Save size={16} /> Save Changes</button></div></div></section>;
const HomepageConfiguration = ({ config, update, roles }) => <section className="carbon-panel"><h2 className="carbon-title">Homepage Configuration</h2><div className="mt-3 grid gap-3 md:grid-cols-4"><Input label="Default Homepage Selection" value={config.defaultHomepage || "/"} onChange={(value) => update({ defaultHomepage: value })} /><Select label="Layout" value={config.layout} options={["grid", "compact", "featured"]} onChange={(value) => update({ layout: value })} /><Select label="Cards Per Row" value={String(config.columns || 5)} options={["3", "4", "5"]} onChange={(value) => update({ columns: Number(value) })} /><Select label="Default Role Preview" value={config.previewRole || roles[0] || ""} options={roles} onChange={(value) => update({ previewRole: value })} /></div></section>;
const Toolbar = ({ filters, setFilters, roles, onAdd }) => <section className="carbon-panel"><div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div className="grid gap-3 md:grid-cols-3 lg:flex-1"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search cards" value={filters.search} onChange={(e) => setFilters((row) => ({ ...row, search: e.target.value, page: 1 }))} /></label><Select label="Status" value={filters.status} options={["Enabled", "Disabled"]} onChange={(value) => setFilters((row) => ({ ...row, status: value, page: 1 }))} /><Select label="Role Visibility" value={filters.role} options={roles} onChange={(value) => setFilters((row) => ({ ...row, role: value, page: 1 }))} /></div><button className="btn-primary" onClick={onAdd}><Plus size={16} /> Add Card</button></div></section>;
const CardManagement = ({ rows, roles, updateCard, reorderCard, onView, onEdit, onDelete }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Card Management</h2><div className="mt-3 overflow-x-auto"><table className="min-w-[1180px] w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Order", "Card Title", "Description", "Icon", "Route", "Enabled", "Featured", "Role Visibility", "Actions"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100 align-top" key={row.id}><td className="px-3 py-3"><div className="flex items-center gap-1"><button className="btn-soft px-2" onClick={() => reorderCard(row.id, "up")}>Up</button><button className="btn-soft px-2" onClick={() => reorderCard(row.id, "down")}>Down</button><input className="input h-9 w-16" value={row.displayOrder} onChange={(e) => updateCard(row.id, { displayOrder: Number(e.target.value) })} /></div></td><td className="px-3 py-3 font-bold"><input className={inputClass} value={row.title} onChange={(e) => updateCard(row.id, { title: e.target.value })} /></td><td className="px-3 py-3"><input className={inputClass} value={row.description} onChange={(e) => updateCard(row.id, { description: e.target.value })} /></td><td className="px-3 py-3">{renderIcon(row.icon)}<span className="ml-2 font-bold">{row.icon}</span></td><td className="px-3 py-3"><input className={inputClass} value={row.route} onChange={(e) => updateCard(row.id, { route: e.target.value })} /></td><td className="px-3 py-3"><input type="checkbox" checked={row.enabled} onChange={(e) => updateCard(row.id, { enabled: e.target.checked })} /></td><td className="px-3 py-3"><input type="checkbox" checked={row.featured} onChange={(e) => updateCard(row.id, { featured: e.target.checked })} /></td><td className="px-3 py-3"><div className="grid gap-1">{roles.slice(0, 4).map((role) => <label className="flex items-center gap-2 text-xs font-bold" key={role}><input type="checkbox" checked={row.roles?.includes(role)} onChange={(e) => updateCard(row.id, { roles: e.target.checked ? [...(row.roles || []), role] : (row.roles || []).filter((item) => item !== role) })} />{role}</label>)}<span className="text-xs font-bold text-slate-500">{row.roles?.length || 0} roles</span></div></td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /> View</button><button className="btn-soft px-2" onClick={() => onEdit(row)}><Pencil size={14} /> Edit</button><button className="btn-soft px-2" onClick={() => updateCard(row.id, { enabled: !row.enabled })}>{row.enabled ? "Disable" : "Enable"}</button><button className="btn-soft px-2 text-red-700" onClick={() => onDelete(row)}><Trash2 size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="9">No homepage cards found</td></tr>}</tbody></table></div></section>;
const RoleConfiguration = ({ roles, cards, updateCard }) => <section className="carbon-panel"><h2 className="carbon-title">Role-wise Homepage Configuration</h2><div className="mt-3 grid gap-3 md:grid-cols-2">{roles.map((role) => <div className="border border-slate-200 bg-white p-3" key={role}><p className="font-black">{role}</p><div className="mt-2 grid gap-1">{cards.map((card) => <label className="flex items-center gap-2 text-sm font-semibold" key={`${role}-${card.id}`}><input type="checkbox" checked={card.roles?.includes(role)} onChange={(e) => updateCard(card.id, { roles: e.target.checked ? [...(card.roles || []), role] : (card.roles || []).filter((item) => item !== role) })} />{card.title}</label>)}</div></div>)}</div></section>;
const LivePreview = ({ config, cards }) => <section className="carbon-panel"><h2 className="carbon-title">Live Homepage Preview</h2><div className={`mt-3 grid gap-3 ${Number(config.columns) === 3 ? "md:grid-cols-3" : Number(config.columns) === 4 ? "md:grid-cols-4" : "md:grid-cols-5"}`}>{cards.filter((row) => row.enabled).sort((a, b) => a.displayOrder - b.displayOrder).map((row) => <div className={`border bg-white p-3 ${row.featured ? "border-[#0f62fe]" : "border-slate-200"}`} key={row.id}><div className="flex items-center justify-between">{renderIcon(row.icon)}{row.featured && <span className="text-xs font-bold text-[#0f62fe]">Featured</span>}</div><p className="mt-3 font-black">{row.title}</p><p className="mt-1 min-h-10 text-xs font-semibold text-slate-500">{row.description}</p><p className="mt-2 text-xs font-bold text-slate-400">{row.route}</p></div>)}</div></section>;
const QuickActions = ({ cards, updateCard }) => <section className="carbon-panel"><h2 className="carbon-title">Configure Quick Actions</h2><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{cards.map((card) => <label key={card.id}><span className="text-xs font-bold uppercase text-slate-500">{card.title}</span><input className={inputClass} value={(card.quickActions || []).join(", ")} onChange={(e) => updateCard(card.id, { quickActions: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} /></label>)}</div></section>;
const Audit = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Homepage Audit</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Action", "Actor", "Notes", "Created At"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.action}</td><td className="px-3 py-3">{row.actor}</td><td className="px-3 py-3">{row.notes}</td><td className="px-3 py-3">{String(row.createdAt).slice(0, 24)}</td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="4">No homepage audit entries</td></tr>}</tbody></table></div></section>;

const CardModal = ({ draft, setDraft, roles, icons, onClose, onSave }) => <Modal title={draft.id ? "Edit Homepage Card" : "Add Homepage Card"} onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Input label="Card Title" value={draft.title} onChange={(value) => setDraft((row) => ({ ...row, title: value }))} /><Input label="Description" value={draft.description} onChange={(value) => setDraft((row) => ({ ...row, description: value }))} /><Select label="Icon" value={draft.icon} options={icons} onChange={(value) => setDraft((row) => ({ ...row, icon: value }))} /><Input label="Route" value={draft.route} onChange={(value) => setDraft((row) => ({ ...row, route: value }))} /><Input label="Display Order" value={draft.displayOrder} onChange={(value) => setDraft((row) => ({ ...row, displayOrder: Number(value) }))} /><label><span className="text-xs font-bold uppercase text-slate-500">Quick Actions</span><input className={inputClass} value={(draft.quickActions || []).join(", ")} onChange={(e) => setDraft((row) => ({ ...row, quickActions: e.target.value.split(",").map((item) => item.trim()).filter(Boolean) }))} /></label><Toggle label="Enabled" checked={draft.enabled} onChange={(checked) => setDraft((row) => ({ ...row, enabled: checked }))} /><Toggle label="Featured" checked={draft.featured} onChange={(checked) => setDraft((row) => ({ ...row, featured: checked }))} /></div><div className="mt-4 border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">Role Visibility</p><div className="mt-2 grid gap-2 md:grid-cols-2">{roles.map((role) => <Toggle key={role} label={role} checked={draft.roles?.includes(role)} onChange={(checked) => setDraft((row) => ({ ...row, roles: checked ? [...(row.roles || []), role] : (row.roles || []).filter((item) => item !== role) }))} />)}</div></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSave}>Save Card</button></div></Modal>;
const DetailModal = ({ row, onClose, onEdit }) => <Modal title="Homepage Card Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Title" value={row.title} /><Info label="Description" value={row.description} /><Info label="Icon" value={row.icon} /><Info label="Route" value={row.route} /><Info label="Display Order" value={row.displayOrder} /><Info label="Enabled" value={row.enabled ? "Yes" : "No"} /><Info label="Featured" value={row.featured ? "Yes" : "No"} /><Info label="Role Visibility" value={(row.roles || []).join(", ")} /><Info label="Quick Actions" value={(row.quickActions || []).join(", ")} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Close</button><button className="btn-primary" onClick={onEdit}>Edit</button></div></Modal>;

const Pagination = ({ page, pages, setFilters }) => <div className="flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((row) => ({ ...row, page: row.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((row) => ({ ...row, page: row.page + 1 }))}>Next</button></div>;
const Skeleton = () => <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="mx-auto max-w-7xl space-y-4">{Array.from({ length: 4 }, (_, index) => <div className="carbon-panel animate-pulse" key={index}><div className="h-6 w-48 bg-slate-200" /><div className="mt-4 grid gap-3 md:grid-cols-4">{Array.from({ length: 4 }, (_, item) => <div className="h-24 bg-slate-100" key={item} />)}</div></div>)}</div></div>;
const Input = ({ label, value, onChange }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span><input className={inputClass} value={value ?? ""} onChange={(event) => onChange(event.target.value)} /></label>;
const Select = ({ label, value, options, onChange }) => <select className={inputClass} value={value || ""} onChange={(event) => onChange(event.target.value)}><option value="">{label}</option>{options.map((item) => <option key={item}>{item}</option>)}</select>;
const Toggle = ({ label, checked, onChange }) => <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const renderIcon = (name) => { const Icon = iconMap[name] || LayoutDashboard; return <Icon className="inline text-[#0f62fe]" size={20} />; };

export default ConfigureHomepage;
