import jsPDF from "jspdf";
import { AlertTriangle, CheckCircle2, Download, Eye, FileDown, Loader2, MapPinned, Printer, Save, Search, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const violationTypes = ["Outside Office Radius", "Location Accuracy Low", "GPS Permission Disabled", "Fake Location Suspected", "Remote Check-in Without Approval", "Different Office Location"];

const OfficeRadius = () => {
  const [data, setData] = useState({ rows: [], locations: [], policy: null, overrides: [], violations: [], notifications: [], summary: {}, employee: null, current: null, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", department: "", officeLocation: "", radiusStatus: "", attendanceStatus: "", from: "", to: "", accuracyMin: "", accuracyMax: "", sortBy: "createdAt", sortOrder: "desc" });
  const [locationDraft, setLocationDraft] = useState({ officeName: "", officeCode: "", address: "", city: "", state: "", country: "India", pincode: "", latitude: "", longitude: "", allowedRadius: 250, isActive: true, isDefault: false });
  const [override, setOverride] = useState(null);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const response = await api.get(`/attendance/office-radius/dashboard?${params}`);
      setData(response.data.data);
      const firstLocation = response.data.data.locations?.[0];
      if (firstLocation && !locationDraft.officeName) {
        setLocationDraft({
          officeName: firstLocation.officeName,
          officeCode: firstLocation.officeCode,
          address: firstLocation.address,
          city: firstLocation.city,
          state: firstLocation.state,
          country: firstLocation.country,
          pincode: firstLocation.pincode,
          latitude: firstLocation.latitude,
          longitude: firstLocation.longitude,
          allowedRadius: firstLocation.allowedRadius,
          isActive: firstLocation.isActive,
          isDefault: firstLocation.isDefault,
          id: firstLocation.id,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.page, filters.officeLocation, filters.radiusStatus, filters.attendanceStatus, filters.from, filters.to, filters.sortBy, filters.sortOrder]);

  const runAction = async (label, request) => {
    try {
      await request();
      notify(label);
      await loadDashboard();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const saveLocation = () => {
    if (!locationDraft.officeName || !locationDraft.latitude || !locationDraft.longitude) {
      notify("Office name, latitude, and longitude are required", "error");
      return;
    }
    const endpoint = locationDraft.id ? `/attendance/office-radius/location/${locationDraft.id}` : "/attendance/office-radius/location";
    const request = locationDraft.id ? api.put(endpoint, locationDraft) : api.post(endpoint, locationDraft);
    return runAction(locationDraft.id ? "Radius updated" : "Office location added", () => request);
  };

  const disableLocation = () => {
    if (!locationDraft.id) return notify("Select saved office location first", "error");
    return runAction("Radius disabled", () => api.delete(`/attendance/office-radius/location/${locationDraft.id}`));
  };

  const validateRadius = () => runAction("Radius validation completed", () => api.post("/attendance/office-radius/validate", { latitude: locationDraft.latitude, longitude: locationDraft.longitude, gpsAccuracy: 18, officeId: locationDraft.id }));

  const exportData = async (format) => {
    const response = await api.post("/attendance/office-radius/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Office Radius Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 28).forEach((row, index) => pdf.text(`${row.verificationNumber} ${row.employee?.employeeId || ""} ${row.geofenceStatus} ${row.distanceFromOffice}m`, 14, 28 + index * 7));
      pdf.save("office-radius-report.pdf");
      return;
    }
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `office-radius.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openMap = (row) => {
    const log = row.logs?.[0];
    if (log?.latitude && log?.longitude) window.open(`https://maps.google.com/?q=${log.latitude},${log.longitude}`, "_blank", "noopener,noreferrer");
  };

  const chartRows = useMemo(() => data.rows || [], [data.rows]);

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  const current = data.current || {};
  const currentLog = current.logs?.[0] || {};
  const mapLat = currentLog.latitude || locationDraft.latitude;
  const mapLng = currentLog.longitude || locationDraft.longitude;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Geofencing</p><h1 className="mt-1 text-2xl font-black">Office Radius</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage office geofence radius, employee location validation, inside/outside office status, and attendance radius rules.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Office Locations", data.summary?.totalOfficeLocations, MapPinned],
            ["Employees Inside Radius", data.summary?.employeesInsideRadius, CheckCircle2],
            ["Employees Outside Radius", data.summary?.employeesOutsideRadius, XCircle],
            ["GPS Verified Today", data.summary?.gpsVerifiedToday, CheckCircle2],
            ["Radius Violations", data.summary?.radiusViolations, AlertTriangle],
            ["Pending Overrides", data.summary?.pendingOverrides, AlertTriangle],
            ["Remote Check-ins", data.summary?.remoteCheckIns, MapPinned],
            ["Active Geofences", data.summary?.activeGeofences, CheckCircle2],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_420px]">
          <Panel title="Office Location Setup">
            <div className="grid gap-3 md:grid-cols-3"><Input label="Office Name" value={locationDraft.officeName} onChange={(value) => setLocationDraft((d) => ({ ...d, officeName: value }))} /><Input label="Office Code" value={locationDraft.officeCode} onChange={(value) => setLocationDraft((d) => ({ ...d, officeCode: value }))} /><Input label="Office Address" value={locationDraft.address} onChange={(value) => setLocationDraft((d) => ({ ...d, address: value }))} /><Input label="City" value={locationDraft.city} onChange={(value) => setLocationDraft((d) => ({ ...d, city: value }))} /><Input label="State" value={locationDraft.state} onChange={(value) => setLocationDraft((d) => ({ ...d, state: value }))} /><Input label="Country" value={locationDraft.country} onChange={(value) => setLocationDraft((d) => ({ ...d, country: value }))} /><Input label="Pincode" value={locationDraft.pincode} onChange={(value) => setLocationDraft((d) => ({ ...d, pincode: value }))} /><Input label="Latitude" value={locationDraft.latitude} onChange={(value) => setLocationDraft((d) => ({ ...d, latitude: value }))} /><Input label="Longitude" value={locationDraft.longitude} onChange={(value) => setLocationDraft((d) => ({ ...d, longitude: value }))} /><Input label="Allowed Radius in meters" value={locationDraft.allowedRadius} onChange={(value) => setLocationDraft((d) => ({ ...d, allowedRadius: value }))} /><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={locationDraft.isActive} onChange={(e) => setLocationDraft((d) => ({ ...d, isActive: e.target.checked }))} /> Radius Status Active</label><label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={locationDraft.isDefault} onChange={(e) => setLocationDraft((d) => ({ ...d, isDefault: e.target.checked }))} /> Default Office Location</label></div>
            <div className="mt-4 flex flex-wrap gap-2"><button className="btn-primary" onClick={() => setConfirm({ title: locationDraft.id ? "Update radius?" : "Add office location?", action: saveLocation })}><Save size={16} /> {locationDraft.id ? "Update Radius" : "Add Office Location"}</button><button className="btn-soft" onClick={() => setConfirm({ title: "Save radius settings?", action: saveLocation })}>Save Radius</button><button className="btn-soft text-red-700" onClick={() => setConfirm({ title: "Disable radius?", action: disableLocation })}>Disable Radius</button><button className="btn-soft" onClick={validateRadius}>Validate Current Radius</button></div>
          </Panel>
          <Panel title="Map Section">{mapLat && mapLng ? <iframe className="h-80 w-full border border-slate-200" title="Office radius map" src={`https://maps.google.com/maps?q=${mapLat},${mapLng}&z=15&output=embed`} /> : <Empty text="Demo map placeholder with dummy geofence data" />}<div className="mt-3 grid gap-2 sm:grid-cols-2"><Info label="Office Location Marker" value={locationDraft.officeName} /><Info label="Employee Current Location" value={`${currentLog.latitude || "-"}, ${currentLog.longitude || "-"}`} /><Info label="Radius Circle" value={`${locationDraft.allowedRadius || 250} meters`} /><Info label="Distance from Office" value={`${current.distanceFromOffice || 0} meters`} /><Status label="Inside Radius" active={current.insideRadius} /><Status label="Outside Radius" active={current.insideRadius === false} /></div></Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Geofence Validation"><div className="grid gap-2 md:grid-cols-2"><Info label="Employee Name" value={`${data.employee?.firstName || ""} ${data.employee?.lastName || ""}`} /><Info label="Employee ID" value={data.employee?.employeeId} /><Info label="Department" value={data.employee?.department?.name} /><Info label="Office Location" value={current.officeName || locationDraft.officeName} /><Info label="Current Latitude" value={currentLog.latitude} /><Info label="Current Longitude" value={currentLog.longitude} /><Info label="Distance from Office" value={`${current.distanceFromOffice || 0} meters`} /><Info label="Allowed Radius" value={`${current.allowedRadius || locationDraft.allowedRadius || 250} meters`} /><Info label="Accuracy" value={`${currentLog.accuracyMeters || 0} meters`} /><Info label="Inside/Outside Status" value={current.geofenceStatus} /><Info label="Validation Time" value={current.createdAt ? new Date(current.createdAt).toLocaleString() : ""} /></div></Panel>
          <Panel title="Office Radius Policies"><div className="grid gap-2 md:grid-cols-2"><Info label="Default radius in meters" value={data.policy?.defaultRadiusMeters} /><Info label="Grace distance" value={data.policy?.graceDistanceMeters} /><Info label="Minimum GPS accuracy" value={data.policy?.minimumGpsAccuracyMeters} /><Info label="Allow remote attendance" value={data.policy?.allowRemoteAttendance ? "Yes" : "No"} /><Info label="Allow manager override" value={data.policy?.allowManagerOverride ? "Yes" : "No"} /><Info label="Allow HR override" value={data.policy?.allowHrOverride ? "Yes" : "No"} /><Info label="Auto reject outside radius" value={data.policy?.autoRejectOutsideRadius ? "Yes" : "No"} /><Info label="Require attachment" value={data.policy?.requireAttachmentForOverride ? "Yes" : "No"} /><Info label="Fake location detection" value={data.policy?.enableFakeLocationDetection ? "Enabled" : "Disabled"} /></div></Panel>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} placeholder="Office Location" value={filters.officeLocation} onChange={(e) => setFilters((f) => ({ ...f, officeLocation: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.radiusStatus} onChange={(e) => setFilters((f) => ({ ...f, radiusStatus: e.target.value, page: 1 }))}><option value="">Radius Status</option><option value="inside">Inside Radius</option><option value="outside">Outside Radius</option></select><select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option><option>Present</option><option>Late</option><option>Absent</option><option>Work From Home</option></select><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="GPS Accuracy" value={filters.accuracyMax} onChange={(e) => setFilters((f) => ({ ...f, accuracyMax: e.target.value }))} onBlur={loadDashboard} /></div>
        </section>

        <RadiusLogs rows={data.rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onMap={openMap} onOverride={setOverride} />

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Radius Violations">{violationTypes.map((type) => <div className="flex items-center justify-between border border-slate-200 bg-white p-3" key={type}><span className="font-bold">{type}</span><span className="text-sm font-bold text-slate-500">{data.violations?.filter((item) => item.violationType === type).length || 0}</span></div>)}</Panel>
          <Panel title="Override Requests">{data.overrides?.length ? data.overrides.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.employeeName} · {item.violationType}</p><p className="text-sm font-semibold text-slate-500">{item.overrideReason} · {item.status}</p></div>) : <Empty text="No override requests found" />}</Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Charts / Analytics"><Analytics rows={chartRows} /></Panel>
          <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Daily Radius Report", "Monthly Radius Report", "Office Location Report", "Outside Radius Report", "Override Report", "GPS Accuracy Report"].map((item) => <button className="btn-soft" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
        </section>

        <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-sm font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No radius notifications" />}</Panel>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} />}
      {override && <OverrideModal row={override} employee={data.employee} onClose={() => setOverride(null)} onSubmit={(payload) => runAction("Override submitted", () => api.post("/attendance/office-radius/override", payload)).then(() => setOverride(null))} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this office radius action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value === false ? "No" : value || "Not updated"}</p></div>;
const Input = ({ label, value, onChange }) => <label><span className="text-xs font-bold uppercase text-slate-500">{label}</span><input className={inputClass} value={value ?? ""} onChange={(event) => onChange(event.target.value)} /></label>;
const Status = ({ label, active }) => <div className={`flex items-center justify-between border p-3 text-sm font-bold ${active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-500"}`}><span>{label}</span>{active ? <CheckCircle2 size={16} /> : <XCircle size={16} />}</div>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 space-y-3">{children}</div></section>;

const RadiusLogs = ({ rows = [], page, pages, setFilters, onView, onMap, onOverride }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Employee Radius Logs</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Log ID", "Employee Name", "Employee ID", "Department", "Office Location", "Date", "Check-in Time", "Check-out Time", "Distance from Office", "Allowed Radius", "GPS Accuracy", "Radius Status", "Attendance Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => { const log = row.logs?.[0] || {}; return <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.verificationNumber}</td><td className="px-3 py-3">{row.employee?.firstName} {row.employee?.lastName}</td><td className="px-3 py-3">{row.employee?.employeeId}</td><td className="px-3 py-3">{row.employee?.department?.name}</td><td className="px-3 py-3">{row.officeName}</td><td className="px-3 py-3">{new Date(row.createdAt).toLocaleDateString()}</td><td className="px-3 py-3">{row.record?.checkIn || "-"}</td><td className="px-3 py-3">{row.record?.checkOut || "-"}</td><td className="px-3 py-3">{row.distanceFromOffice} m</td><td className="px-3 py-3">{row.allowedRadius} m</td><td className="px-3 py-3">{log.accuracyMeters || 0} m</td><td className="px-3 py-3 font-bold">{row.geofenceStatus}</td><td className="px-3 py-3">{row.record?.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onOverride(row)}>Approve Override</button><button className="btn-soft px-2">Reject Override</button><button className="btn-soft px-2" onClick={() => onMap(row)}>Map</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>; }) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No radius logs found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const Analytics = ({ rows = [] }) => <div className="grid gap-3 sm:grid-cols-2">{["Inside vs Outside Radius", "Radius Violations Trend", "Department-wise Violations", "Office Location-wise Attendance", "Remote Check-in Trend", "Override Approval Trend"].map((label, index) => <div className="border border-slate-200 bg-white p-3" key={label}><p className="min-h-8 text-xs font-bold uppercase leading-4 text-slate-600">{label}</p><div className="mt-3 flex h-24 items-end gap-1 overflow-hidden">{rows.slice(0, 8).map((row, i) => { const value = index === 0 ? (row.insideRadius ? 8 : 4) : index === 1 ? (!row.insideRadius ? 10 : 2) : index === 4 ? (row.record?.workMode === "Work From Home" ? 10 : 2) : 6; return <span className="w-full bg-[#0f62fe]" style={{ height: `${Math.min(88, Math.max(12, value * 8))}px` }} key={`${label}-${i}`} />; })}</div></div>)}</div>;

const DetailModal = ({ row, onClose }) => {
  const log = row.logs?.[0] || {};
  return <Modal title="Office Radius Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee" value={`${row.employee?.firstName} ${row.employee?.lastName} · ${row.employee?.employeeId}`} /><Info label="Office Location" value={row.officeName} /><Info label="Date" value={new Date(row.createdAt).toLocaleDateString()} /><Info label="Check-in / Check-out" value={`${row.record?.checkIn || "-"} / ${row.record?.checkOut || "-"}`} /><Info label="Distance from Office" value={`${row.distanceFromOffice} meters`} /><Info label="Allowed Radius" value={`${row.allowedRadius} meters`} /><Info label="GPS Accuracy" value={`${log.accuracyMeters || 0} meters`} /><Info label="Radius Status" value={row.geofenceStatus} /><Info label="Attendance Status" value={row.record?.status} /><Info label="Manager Comments" value={row.managerComments} /><Info label="HR Comments" value={row.hrComments} /></div><div className="mt-3 h-64 overflow-hidden border border-slate-200 bg-white">{log.latitude && log.longitude ? <iframe className="h-full w-full" title="Office radius detail map" src={`https://maps.google.com/maps?q=${log.latitude},${log.longitude}&z=15&output=embed`} /> : <Empty text="No map data" />}</div></Modal>;
};

const OverrideModal = ({ row, employee, onClose, onSubmit }) => {
  const [draft, setDraft] = useState({ employeeId: row.employeeId || employee?.id, employeeName: `${row.employee?.firstName || employee?.firstName || ""} ${row.employee?.lastName || employee?.lastName || ""}`, date: new Date().toISOString().slice(0, 10), violationType: "Outside Office Radius", overrideReason: "Approved after HR review", supportingAttachment: "", approvedBy: "HR Team", comments: "", gpsVerificationId: row.id });
  return <Modal title="Radius Override Request" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Name" value={draft.employeeName} /><label><span className="text-xs font-bold uppercase text-slate-500">Date</span><input className={inputClass} type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Violation Type</span><select className={inputClass} value={draft.violationType} onChange={(e) => setDraft((d) => ({ ...d, violationType: e.target.value }))}>{violationTypes.map((type) => <option key={type}>{type}</option>)}</select></label><Input label="Override Reason" value={draft.overrideReason} onChange={(value) => setDraft((d) => ({ ...d, overrideReason: value }))} /><label><span className="text-xs font-bold uppercase text-slate-500">Supporting Attachment</span><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, supportingAttachment: e.target.files?.[0]?.name || "" }))} /></label><Input label="Approved By" value={draft.approvedBy} onChange={(value) => setDraft((d) => ({ ...d, approvedBy: value }))} /><Info label="Approval Date" value={new Date().toLocaleDateString()} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Comments</span><textarea className={inputClass} value={draft.comments} onChange={(e) => setDraft((d) => ({ ...d, comments: e.target.value }))} /></label></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSubmit(draft)}>Submit Override</button></div></Modal>;
};

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.verificationNumber}</td><td>${row.employee?.employeeId || ""}</td><td>${row.officeName}</td><td>${row.distanceFromOffice}</td><td>${row.geofenceStatus}</td></tr>`).join("")}</table></body></html>`;

export default OfficeRadius;
