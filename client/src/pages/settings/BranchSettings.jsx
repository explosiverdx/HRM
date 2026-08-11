import jsPDF from "jspdf";
import { Download, Eye, GitBranch, Loader2, Pencil, Printer, RotateCcw, Save, Search, ShieldCheck, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const branchTypes = ["Head Office", "Regional Office", "Branch Office", "Warehouse", "Work Site", "Client Site", "Field Location", "Remote Office"];
const emptyDraft = { branchName: "", branchCode: "", branchType: "Branch Office", branchManager: "", email: "", phoneNumber: "", address: "", city: "", state: "", country: "India", pinCode: "", latitude: "", longitude: "", officeRadius: 250, timezone: "Asia/Kolkata", workingDays: "Monday to Friday", shift: "General", holidayCalendar: "India 2026", status: "Active", remarks: "", geofenceEnabled: true, attendancePolicy: "Geo verified attendance", leavePolicy: "Standard leave policy", shiftPolicy: "General shift", payrollLocation: "", weeklyOff: "Saturday, Sunday", workFromHomeRule: "Manager approval required" };

const BranchSettings = () => {
  const [summary, setSummary] = useState({});
  const [data, setData] = useState({ rows: [], workSites: [], employees: [], history: [], notifications: [], page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", branchType: "", branchManager: "", city: "", state: "", country: "", status: "", geofenceEnabled: "", sortBy: "branchName", sortOrder: "asc" });
  const [draft, setDraft] = useState(emptyDraft);
  const [detail, setDetail] = useState(null);
  const [assign, setAssign] = useState(null);
  const [manager, setManager] = useState(null);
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
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashboard, list] = await Promise.all([
        api.get("/settings/branch-settings/dashboard"),
        api.get(`/settings/branch-settings?${params}`)
      ]);
      setSummary(dashboard.data.data || {});
      setData(list.data.data || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [filters.page, filters.branchType, filters.branchManager, filters.city, filters.state, filters.country, filters.status, filters.geofenceEnabled, filters.sortBy, filters.sortOrder]);

  const managers = useMemo(() => [...new Set((data.rows || []).map((row) => row.branchManager).filter(Boolean))], [data.rows]);
  const cities = useMemo(() => [...new Set((data.rows || []).map((row) => row.city).filter(Boolean))], [data.rows]);
  const states = useMemo(() => [...new Set((data.rows || []).map((row) => row.state).filter(Boolean))], [data.rows]);
  const countries = useMemo(() => [...new Set((data.rows || []).map((row) => row.country).filter(Boolean))], [data.rows]);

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

  const saveBranch = async () => {
    if (!draft.branchName || !draft.branchCode) return notify("Branch name and branch code are required", "error");
    const request = draft.id ? api.put(`/settings/branch-settings/${draft.id}`, draft) : api.post("/settings/branch-settings", draft);
    await run(draft.id ? "Branch updated" : "Branch created", () => request);
    setDraft(emptyDraft);
  };

  const saveDraft = () => notify("Branch draft saved");
  const resetDraft = () => setDraft(emptyDraft);
  const editBranch = (row) => setDraft({ ...emptyDraft, ...row });
  const statusAction = (row) => run(row.status === "Active" ? "Branch deactivated" : "Branch activated", () => api.post(`/settings/branch-settings/${row.id}/${row.status === "Active" ? "deactivate" : "activate"}`));

  const downloadBranch = (row) => {
    const pdf = new jsPDF();
    pdf.setFontSize(14);
    pdf.text("Branch Settings", 14, 16);
    pdf.setFontSize(10);
    ["branchId", "branchName", "branchCode", "branchType", "branchManager", "city", "state", "country", "employees", "status"].forEach((key, index) => pdf.text(`${labelize(key)}: ${row[key] ?? ""}`, 14, 30 + index * 8));
    pdf.save(`${row.branchCode || "branch"}.pdf`);
  };

  const exportRows = () => {
    const rows = data.rows || [];
    const csv = [["Branch ID", "Branch Name", "Branch Code", "Branch Type", "Manager", "City", "State", "Country", "Employees", "Status"].join(","), ...rows.map((row) => [row.branchId, row.branchName, row.branchCode, row.branchType, row.branchManager, row.city, row.state, row.country, row.employees, row.status].map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "branch-settings.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onExport={exportRows} />
        <Summary summary={summary} />
        <Filters filters={filters} setFilters={setFilters} managers={managers} cities={cities} states={states} countries={countries} onSearch={loadAll} />
        <BranchForm draft={draft} setDraft={setDraft} onSave={() => setConfirm({ title: draft.id ? "Update branch?" : "Save branch?", action: saveBranch })} onDraft={saveDraft} onCancel={resetDraft} onReset={resetDraft} />
        <BranchTable rows={data.rows || []} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onEdit={editBranch} onStatus={(row) => setConfirm({ title: row.status === "Active" ? "Deactivate branch?" : "Activate branch?", action: () => statusAction(row) })} onAssignManager={setManager} onDownload={downloadBranch} />
        <section className="grid gap-4 xl:grid-cols-2">
          <WorkSites rows={data.workSites || []} />
          <Geofence draft={draft} setDraft={setDraft} />
        </section>
        <section className="grid gap-4 xl:grid-cols-2">
          <Policies draft={draft} setDraft={setDraft} />
          <AssignEmployees rows={data.employees || []} onAssign={() => setAssign({ employeeName: "", employeeId: "", department: "", designation: "", currentBranch: "", newBranch: draft.branchName || data.rows?.[0]?.branchName || "", effectiveDate: new Date().toISOString().slice(0, 10), status: "Assigned" })} />
        </section>
        <section className="grid gap-4 xl:grid-cols-2">
          <Analytics rows={data.rows || []} workSites={data.workSites || []} />
          <Notifications rows={data.notifications || []} />
        </section>
        <AccessPanel />
        <History rows={data.history || []} />
      </div>

      {detail && <DetailModal row={detail} workSites={data.workSites || []} employees={data.employees || []} history={data.history || []} onClose={() => setDetail(null)} onEdit={() => { editBranch(detail); setDetail(null); }} onAssign={() => { setAssign({ employeeName: "", employeeId: "", department: "", designation: "", currentBranch: "", newBranch: detail.branchName, effectiveDate: new Date().toISOString().slice(0, 10), status: "Assigned" }); setDetail(null); }} onManager={() => { setManager(detail); setDetail(null); }} onDownload={downloadBranch} />}
      {assign && <AssignModal draft={assign} setDraft={setAssign} branches={data.rows || []} onClose={() => setAssign(null)} onSave={() => {
        const target = (data.rows || []).find((row) => row.branchName === assign.newBranch) || data.rows?.[0];
        setConfirm({ title: "Assign employee?", action: () => run("Employee assigned", () => api.post(`/settings/branch-settings/${target?.id || 1}/assign-employees`, assign)).then(() => setAssign(null)) });
      }} />}
      {manager && <ManagerModal row={manager} onClose={() => setManager(null)} onSave={(branchManager) => setConfirm({ title: "Assign manager?", action: () => run("Manager assigned", () => api.post(`/settings/branch-settings/${manager.id}/assign-manager`, { branchManager })).then(() => setManager(null)) })} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this Branch Settings action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onExport }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Administration</p><h1 className="mt-1 text-2xl font-black">Branch Settings</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage company branch locations, work sites, office addresses, geofencing, attendance radius, holidays, and branch-wise policies.</p></div><div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={onExport}><Download size={16} /> Export</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div></div></section>;
const Summary = ({ summary }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Branches", summary.totalBranches], ["Active Branches", summary.activeBranches], ["Inactive Branches", summary.inactiveBranches], ["Work Sites", summary.workSites], ["Employees Assigned", summary.employeesAssigned], ["Branch Managers", summary.branchManagers], ["Geofence Enabled", summary.geofenceEnabled], ["Pending Updates", summary.pendingUpdates]].map(([label, value]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><GitBranch size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;

const Filters = ({ filters, setFilters, managers, cities, states, countries, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Branch" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={onSearch} /></label><Select value={filters.branchType} label="Branch Type" options={branchTypes} onChange={(value) => setFilters((f) => ({ ...f, branchType: value, page: 1 }))} /><Select value={filters.branchManager} label="Branch Manager" options={managers} onChange={(value) => setFilters((f) => ({ ...f, branchManager: value, page: 1 }))} /><Select value={filters.city} label="City" options={cities} onChange={(value) => setFilters((f) => ({ ...f, city: value, page: 1 }))} /><Select value={filters.state} label="State" options={states} onChange={(value) => setFilters((f) => ({ ...f, state: value, page: 1 }))} /><Select value={filters.country} label="Country" options={countries} onChange={(value) => setFilters((f) => ({ ...f, country: value, page: 1 }))} /><Select value={filters.status} label="Status" options={["Active", "Inactive"]} onChange={(value) => setFilters((f) => ({ ...f, status: value, page: 1 }))} /><select className={inputClass} value={filters.geofenceEnabled} onChange={(e) => setFilters((f) => ({ ...f, geofenceEnabled: e.target.value, page: 1 }))}><option value="">Geofence Enabled</option><option value="true">Enabled</option><option value="false">Disabled</option></select></div><div className="mt-3 flex flex-wrap gap-2"><button className="btn-soft" onClick={onSearch}>Apply Search</button><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort {filters.sortOrder}</button></div></section>;

const BranchForm = ({ draft, setDraft, onSave, onDraft, onCancel, onReset }) => <section className="carbon-panel"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">{draft.id ? "Edit Branch" : "Add Branch"}</h2><div className="flex flex-wrap gap-2"><button className="btn-primary" onClick={onSave}><Save size={16} /> Save Branch</button><button className="btn-soft" onClick={onDraft}>Save Draft</button><button className="btn-soft" onClick={onCancel}><X size={16} /> Cancel</button><button className="btn-soft" onClick={onReset}><RotateCcw size={16} /> Reset</button></div></div><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{["branchName", "branchCode", "branchManager", "email", "phoneNumber", "address", "city", "state", "country", "pinCode", "latitude", "longitude", "officeRadius", "timezone", "workingDays", "shift", "holidayCalendar", "remarks"].map((key) => <Input key={key} label={labelize(key)} value={draft[key]} onChange={(value) => setDraft((d) => ({ ...d, [key]: value }))} />)}<label><span className="text-xs font-bold uppercase text-slate-500">Branch Type</span><select className={inputClass} value={draft.branchType} onChange={(e) => setDraft((d) => ({ ...d, branchType: e.target.value }))}>{branchTypes.map((item) => <option key={item}>{item}</option>)}</select></label><label><span className="text-xs font-bold uppercase text-slate-500">Status</span><select className={inputClass} value={draft.status} onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}><option>Active</option><option>Inactive</option></select></label></div></section>;

const BranchTable = ({ rows, page, pages, setFilters, onView, onEdit, onStatus, onAssignManager, onDownload }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Branch Table</h2><div className="mt-3 overflow-x-auto"><table className="min-w-[1250px] w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Branch ID", "Branch Name", "Branch Code", "Branch Type", "Branch Manager", "City", "State", "Country", "Employees", "Status", "Actions"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.branchId}</td><td className="px-3 py-3">{row.branchName}</td><td className="px-3 py-3">{row.branchCode}</td><td className="px-3 py-3">{row.branchType}</td><td className="px-3 py-3">{row.branchManager}</td><td className="px-3 py-3">{row.city}</td><td className="px-3 py-3">{row.state}</td><td className="px-3 py-3">{row.country}</td><td className="px-3 py-3">{row.employees}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /> View</button><button className="btn-soft px-2" onClick={() => onEdit(row)}><Pencil size={14} /> Edit</button><button className="btn-soft px-2" onClick={() => onStatus(row)}>{row.status === "Active" ? "Deactivate" : "Activate"}</button><button className="btn-soft px-2" onClick={() => onAssignManager(row)}><UserPlus size={14} /> Assign Manager</button><button className="btn-soft px-2" onClick={() => onDownload(row)}><Download size={14} /> Download</button><button className="btn-soft px-2" onClick={() => window.print()}><Printer size={14} /> Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="11">No branches found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const WorkSites = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Work Site Management</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Work Site Name", "Site Code", "Site Manager", "Location", "Assigned Employees", "Attendance Allowed", "Geofence Status", "Active / Inactive"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.workSiteName}</td><td className="px-3 py-3">{row.siteCode}</td><td className="px-3 py-3">{row.siteManager}</td><td className="px-3 py-3">{row.location}</td><td className="px-3 py-3">{row.assignedEmployees}</td><td className="px-3 py-3">{row.attendanceAllowed ? "Yes" : "No"}</td><td className="px-3 py-3">{row.geofenceStatus}</td><td className="px-3 py-3 font-bold">{row.status}</td></tr>)}</tbody></table></div></section>;
const Geofence = ({ draft, setDraft }) => <section className="carbon-panel"><h2 className="carbon-title">Geofence / Office Radius Settings</h2><div className="mt-3 grid gap-3 md:grid-cols-2"><Input label="Office Latitude" value={draft.latitude} onChange={(value) => setDraft((d) => ({ ...d, latitude: value }))} /><Input label="Office Longitude" value={draft.longitude} onChange={(value) => setDraft((d) => ({ ...d, longitude: value }))} /><Input label="Allowed Radius" value={draft.officeRadius} onChange={(value) => setDraft((d) => ({ ...d, officeRadius: value }))} /><Input label="GPS Accuracy Limit" value={draft.gpsAccuracyLimit || 50} onChange={(value) => setDraft((d) => ({ ...d, gpsAccuracyLimit: value }))} />{["allowRemoteCheckIn", "allowManagerOverride", "allowHrOverride", "fakeLocationDetection"].map((key) => <label className="flex items-center gap-2 text-sm font-bold" key={key}><input type="checkbox" checked={draft[key] ?? true} onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.checked }))} />{labelize(key)}</label>)}<Input label="Attendance Validation Rule" value={draft.attendanceValidationRule || "Inside radius or approved override"} onChange={(value) => setDraft((d) => ({ ...d, attendanceValidationRule: value }))} /></div><div className="mt-3 h-72 overflow-hidden border border-slate-200 bg-white">{draft.latitude && draft.longitude ? <iframe className="h-full w-full" title="Branch geofence map" src={`https://maps.google.com/maps?q=${draft.latitude},${draft.longitude}&z=15&output=embed`} /> : <div className="grid h-full place-items-center text-sm font-bold text-slate-500">Map preview appears after latitude and longitude are set.</div>}</div></section>;
const Policies = ({ draft, setDraft }) => <section className="carbon-panel"><h2 className="carbon-title">Branch-wise Policies</h2><div className="mt-3 grid gap-3 md:grid-cols-2">{["attendancePolicy", "leavePolicy", "holidayCalendar", "shiftPolicy", "payrollLocation", "timezone", "weeklyOff", "workFromHomeRule"].map((key) => <Input key={key} label={labelize(key)} value={draft[key]} onChange={(value) => setDraft((d) => ({ ...d, [key]: value }))} />)}</div></section>;
const AssignEmployees = ({ rows, onAssign }) => <section className="carbon-panel overflow-hidden"><div className="flex items-center justify-between gap-2"><h2 className="carbon-title">Assign Employees</h2><button className="btn-primary" onClick={onAssign}><UserPlus size={16} /> Assign</button></div><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Employee Name", "Employee ID", "Department", "Designation", "Current Branch", "New Branch", "Effective Date", "Status"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.employeeName}</td><td className="px-3 py-3">{row.employeeId}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.currentBranch}</td><td className="px-3 py-3">{row.newBranch}</td><td className="px-3 py-3">{row.effectiveDate}</td><td className="px-3 py-3 font-bold">{row.status}</td></tr>)}</tbody></table></div></section>;

const Analytics = ({ rows, workSites }) => {
  const charts = [["Employees by Branch", rows.map((row) => ({ label: row.branchName, value: row.employees }))], ["Branch Status", ["Active", "Inactive"].map((status) => ({ label: status, value: rows.filter((row) => row.status === status).length }))], ["Branch-wise Attendance", rows.map((row) => ({ label: row.branchCode, value: row.geofenceEnabled ? 90 : 40 }))], ["Branch-wise Leave", rows.map((row) => ({ label: row.branchCode, value: Math.max(4, 18 - Number(row.employees || 0) % 12) }))], ["Branch-wise Payroll Cost", rows.map((row) => ({ label: row.branchCode, value: Number(row.employees || 0) * 3 }))], ["Work Site Distribution", workSites.map((row) => ({ label: row.siteCode, value: row.assignedEmployees }))]];
  return <section className="carbon-panel"><h2 className="carbon-title">Charts / Analytics</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{charts.map(([title, items]) => <div className="border border-slate-200 bg-white p-3" key={title}><p className="min-h-8 text-xs font-bold uppercase leading-4 text-slate-600">{title}</p><div className="mt-3 flex h-24 items-end gap-1 overflow-hidden">{items.map((item) => <span className="w-full bg-[#0f62fe]" title={`${item.label}: ${item.value}`} style={{ height: `${Math.min(88, Math.max(12, Number(item.value || 0) * 3))}px` }} key={item.label} />)}</div></div>)}</div></section>;
};
const Notifications = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 grid gap-2">{rows.length ? rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.id}><p className="font-bold">{row.title}</p><p className="text-sm font-semibold text-slate-500">{row.message}</p></div>) : <Empty text="No branch notifications" />}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access</h2><div className="mt-3 grid gap-2 md:grid-cols-5">{["Employee: View own branch details only", "Manager: View assigned branch/team", "HR: View and manage branch employees", "Admin: Manage branches and work sites", "Super Admin: Full control"].map((row) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={row}><ShieldCheck className="mb-2 text-[#0f62fe]" size={18} />{row}</div>)}</div></section>;
const History = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Activity History / Audit Log</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Action", "Actor", "Notes", "Created At"].map((head) => <th className="px-3 py-3" key={head}>{head}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.action}</td><td className="px-3 py-3">{row.actor}</td><td className="px-3 py-3">{row.notes}</td><td className="px-3 py-3">{String(row.createdAt).slice(0, 24)}</td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="4">No branch history found</td></tr>}</tbody></table></div></section>;

const DetailModal = ({ row, workSites, employees, history, onClose, onEdit, onAssign, onManager, onDownload }) => <Modal title="Branch Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Branch Information" value={`${row.branchId} - ${row.branchName} (${row.branchType})`} /><Info label="Address Details" value={`${row.address}, ${row.city}, ${row.state}, ${row.country} ${row.pinCode}`} /><Info label="Branch Manager" value={row.branchManager} /><Info label="Contact Details" value={`${row.email} / ${row.phoneNumber}`} /><Info label="Assigned Employees" value={employees.filter((item) => item.currentBranch === row.branchName || item.newBranch === row.branchName).length || row.employees} /><Info label="Work Sites" value={workSites.filter((item) => item.location === row.branchName).map((item) => item.workSiteName).join(", ")} /><Info label="Geofence Settings" value={`${row.latitude}, ${row.longitude}. Radius ${row.officeRadius}m`} /><Info label="Shift Settings" value={row.shift} /><Info label="Holiday Calendar" value={row.holidayCalendar} /><Info label="Attendance Policy" value={row.attendancePolicy} /><Info label="Payroll Policy" value={row.payrollLocation} /><Info label="Activity History" value={history.filter((item) => String(item.branchId) === String(row.id)).map((item) => item.action).join(", ")} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit Branch</button><button className="btn-soft" onClick={onAssign}>Assign Employees</button><button className="btn-soft" onClick={onManager}>Assign Manager</button><button className="btn-soft" onClick={() => onDownload(row)}><Download size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div></Modal>;
const AssignModal = ({ draft, setDraft, branches, onClose, onSave }) => <Modal title="Assign Employees" onClose={onClose}><div className="grid gap-3 md:grid-cols-2">{["employeeName", "employeeId", "department", "designation", "currentBranch", "effectiveDate", "status"].map((key) => <Input key={key} label={labelize(key)} value={draft[key]} onChange={(value) => setDraft((d) => ({ ...d, [key]: value }))} />)}<label><span className="text-xs font-bold uppercase text-slate-500">New Branch</span><select className={inputClass} value={draft.newBranch} onChange={(e) => setDraft((d) => ({ ...d, newBranch: e.target.value }))}>{branches.map((row) => <option key={row.id}>{row.branchName}</option>)}</select></label></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSave}>Assign Employee</button></div></Modal>;
const ManagerModal = ({ row, onClose, onSave }) => { const [branchManager, setBranchManager] = useState(row.branchManager || ""); return <Modal title="Assign Manager" onClose={onClose}><Input label="Branch Manager" value={branchManager} onChange={setBranchManager} /><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSave(branchManager)}>Assign Manager</button></div></Modal>; };

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Input = ({ label, value, onChange }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span><input className={inputClass} value={value ?? ""} onChange={(event) => onChange(event.target.value)} /></label>;
const Select = ({ value, label, options, onChange }) => <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}><option value="">{label}</option>{options.map((item) => <option key={item}>{item}</option>)}</select>;
const labelize = (key) => key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());

export default BranchSettings;
