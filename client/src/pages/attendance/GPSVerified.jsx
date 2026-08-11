import jsPDF from "jspdf";
import { AlertTriangle, CheckCircle2, Download, Eye, FileDown, Loader2, MapPinned, Printer, Search, ShieldCheck, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const gpsStatuses = ["Verified", "Failed", "Pending", "Manual Override", "Outside Radius", "Location Disabled"];
const failureReasons = ["Location Permission Denied", "GPS Disabled", "Low Accuracy", "Outside Office Radius", "Network Issue", "Spoofed Location Suspected", "Device Issue", "App Permission Missing", "Address Not Found"];

const GPSVerified = () => {
  const [data, setData] = useState({ rows: [], current: null, summary: {}, employee: null, geofence: null, notifications: [], page: 1, pages: 1 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", department: "", gpsStatus: "", attendanceStatus: "", from: "", to: "", officeLocation: "", accuracyMin: "", accuracyMax: "", insideRadius: "", sortBy: "createdAt", sortOrder: "desc" });
  const [location, setLocation] = useState({ latitude: "", longitude: "", accuracy: "", permissionStatus: "Pending", timestamp: "" });
  const [detail, setDetail] = useState(null);
  const [override, setOverride] = useState(null);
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
      const response = await api.get(`/attendance/gps/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.page, filters.gpsStatus, filters.attendanceStatus, filters.from, filters.to, filters.officeLocation, filters.insideRadius, filters.sortBy, filters.sortOrder]);

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation((state) => ({ ...state, permissionStatus: "Location Disabled" }));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => setLocation({ latitude: position.coords.latitude.toFixed(6), longitude: position.coords.longitude.toFixed(6), accuracy: `${Math.round(position.coords.accuracy)} meters`, permissionStatus: "Granted", timestamp: new Date(position.timestamp).toLocaleString() }),
      () => setLocation({ latitude: "17.4486", longitude: "78.3908", accuracy: "18 meters", permissionStatus: "Permission Denied", timestamp: new Date().toLocaleString() }),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const runAction = async (label, request) => {
    try {
      await request();
      notify(label);
      await loadDashboard();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportData = async (format) => {
    const response = await api.post("/attendance/gps/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("GPS Verification Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 28).forEach((row, index) => pdf.text(`${row.verificationNumber} ${row.employee?.employeeId || ""} ${row.status} ${row.distanceFromOffice}m`, 14, 28 + index * 7));
      pdf.save("gps-verification-report.pdf");
      return;
    }
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gps-verification.${format === "xlsx" ? "xls" : "csv"}`;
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
  const employee = data.employee || {};
  const geofence = data.geofence || {};
  const mapLat = currentLog.latitude || location.latitude || geofence.latitude;
  const mapLng = currentLog.longitude || location.longitude || geofence.longitude;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Validation</p><h1 className="mt-1 text-2xl font-black">GPS Verified</h1><p className="mt-1 text-sm font-semibold text-slate-600">Verify employee attendance using GPS location, geofencing, location accuracy, device details, and approval validation.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["GPS Verified Today", data.summary?.gpsVerifiedToday, CheckCircle2],
            ["GPS Failed", data.summary?.gpsFailed, XCircle],
            ["Outside Office Radius", data.summary?.outsideOfficeRadius, AlertTriangle],
            ["Low Accuracy Records", data.summary?.lowAccuracyRecords, AlertTriangle],
            ["Pending GPS Approvals", data.summary?.pendingGpsApprovals, ShieldCheck],
            ["Location Mismatch", data.summary?.locationMismatch, MapPinned],
            ["Remote Check-ins", data.summary?.remoteCheckIns, MapPinned],
            ["Total GPS Logs", data.summary?.totalGpsLogs, ShieldCheck],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_380px]">
          <div className="carbon-panel">
            <div className="flex gap-4">
              <div className="grid h-24 w-24 shrink-0 place-items-center border border-slate-200 bg-white text-3xl font-black text-[#0f62fe]">{employee.firstName?.[0] || "E"}</div>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-black">{employee.firstName} {employee.lastName}</h2>
                <p className="text-sm font-bold text-slate-600">{employee.employeeId} · {employee.department?.name} · {employee.designation}</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Info label="Shift" value={current.record?.shift || "General"} /><Info label="Check-in Time" value={current.record?.checkIn || "-"} /><Info label="Check-out Time" value={current.record?.checkOut || "-"} /><Info label="Attendance Status" value={current.record?.status || "-"} /><Info label="GPS Verification Status" value={current.status || "Pending"} /></div>
              </div>
            </div>
          </div>
          <Panel title="GPS Data Capture"><div className="grid gap-2 sm:grid-cols-2"><Info label="Latitude" value={location.latitude || currentLog.latitude} /><Info label="Longitude" value={location.longitude || currentLog.longitude} /><Info label="Full Address" value={currentLog.fullAddress || "Hyderabad HQ, Madhapur"} /><Info label="City" value={currentLog.city || "Hyderabad"} /><Info label="State" value={currentLog.state || "Telangana"} /><Info label="Country" value={currentLog.country || "India"} /><Info label="Pincode" value={currentLog.pincode || "500081"} /><Info label="Accuracy" value={location.accuracy || `${currentLog.accuracyMeters || 0} meters`} /><Info label="Location Timestamp" value={location.timestamp || (currentLog.capturedAt ? new Date(currentLog.capturedAt).toLocaleString() : "")} /><Info label="GPS Provider" value={currentLog.gpsProvider || "Browser Geolocation"} /><Info label="Location Permission" value={location.permissionStatus || currentLog.permissionStatus} /><Info label="Network Status" value={navigator.onLine ? "Online" : "Offline"} /></div></Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Map Preview">{mapLat && mapLng ? <iframe className="h-80 w-full border border-slate-200" title="GPS map preview" src={`https://maps.google.com/maps?q=${mapLat},${mapLng}&z=15&output=embed`} /> : <Empty text="Demo map placeholder will appear after GPS data loads" />}<div className="mt-3 grid gap-2 md:grid-cols-2"><Info label="Employee Check-in Location" value={current.logs?.find((log) => log.logType === "Check In")?.fullAddress || currentLog.fullAddress} /><Info label="Employee Check-out Location" value={current.logs?.find((log) => log.logType === "Check Out")?.fullAddress || "-"} /><Info label="Office Location" value={geofence.officeName || current.officeName} /><Info label="Distance from Office" value={`${current.distanceFromOffice || currentLog.distanceFromOffice || 0} meters`} /><Info label="Geofence Radius Circle" value={`${geofence.allowedRadius || current.allowedRadius || 250} meters`} /><Info label="Route Line" value="Demo route available" /></div></Panel>
          <Panel title="Geofence Validation"><div className="grid gap-2 sm:grid-cols-2"><Info label="Office Name" value={geofence.officeName || current.officeName} /><Info label="Office Latitude" value={geofence.latitude || current.officeLatitude} /><Info label="Office Longitude" value={geofence.longitude || current.officeLongitude} /><Info label="Allowed Radius" value={`${geofence.allowedRadius || current.allowedRadius || 250} meters`} /><Info label="Employee Distance" value={`${current.distanceFromOffice || 0} meters`} /><Status label="Inside Radius" active={current.insideRadius} /><Status label="Outside Radius" active={current.insideRadius === false} /><Info label="Geofence Status" value={current.geofenceStatus} /><Info label="Override Reason" value={current.overrideReason} /></div></Panel>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.gpsStatus} onChange={(e) => setFilters((f) => ({ ...f, gpsStatus: e.target.value, page: 1 }))}><option value="">GPS Status</option>{gpsStatuses.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.attendanceStatus} onChange={(e) => setFilters((f) => ({ ...f, attendanceStatus: e.target.value, page: 1 }))}><option value="">Attendance Status</option><option>Present</option><option>Late</option><option>Absent</option><option>Work From Home</option></select><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} /><input className={inputClass} placeholder="Office Location" value={filters.officeLocation} onChange={(e) => setFilters((f) => ({ ...f, officeLocation: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.insideRadius} onChange={(e) => setFilters((f) => ({ ...f, insideRadius: e.target.value, page: 1 }))}><option value="">Inside / Outside</option><option value="inside">Inside Radius</option><option value="outside">Outside Radius</option></select></div>
        </section>

        <GPSTable rows={data.rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onMap={openMap} onVerify={(row) => setConfirm({ title: "Verify GPS record?", action: () => runAction("GPS verified", () => api.post("/attendance/gps/verify", { id: row.id })) })} onReject={(row) => setConfirm({ title: "Reject GPS record?", action: () => runAction("GPS rejected", () => api.post(`/attendance/gps/${row.id}/reject`, { reason: "GPS Verification Rejected" })) })} onOverride={setOverride} />

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Charts / Analytics"><Analytics rows={chartRows} /></Panel>
          <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Daily GPS Verification Report", "Monthly GPS Report", "Outside Radius Report", "Location Mismatch Report", "Manual Override Report", "Low Accuracy Report"].map((item) => <button className="btn-soft" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
        </section>

        <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-sm font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No GPS notifications" />}</Panel>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onVerify={() => runAction("GPS verified", () => api.post("/attendance/gps/verify", { id: detail.id }))} onReject={() => runAction("GPS rejected", () => api.post(`/attendance/gps/${detail.id}/reject`, { reason: "GPS Verification Rejected" }))} onOverride={() => setOverride(detail)} />}
      {override && <OverrideModal row={override} onClose={() => setOverride(null)} onSubmit={(payload) => runAction("Manual override approved", () => api.post(`/attendance/gps/${override.id}/override`, payload)).then(() => setOverride(null))} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this GPS action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Status = ({ label, active }) => <div className={`flex items-center justify-between border p-3 text-sm font-bold ${active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-500"}`}><span>{label}</span>{active ? <CheckCircle2 size={16} /> : <XCircle size={16} />}</div>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 space-y-3">{children}</div></section>;

const GPSTable = ({ rows = [], page, pages, setFilters, onView, onMap, onVerify, onReject, onOverride }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">GPS Logs</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["GPS Log ID", "Employee Name", "Employee ID", "Department", "Date", "Check-in Location", "Check-out Location", "Latitude", "Longitude", "Accuracy", "Distance from Office", "GPS Status", "Attendance Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => { const checkIn = row.logs?.find((log) => log.logType === "Check In") || row.logs?.[0] || {}; const checkOut = row.logs?.find((log) => log.logType === "Check Out") || {}; return <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{checkIn.gpsLogNumber || row.verificationNumber}</td><td className="px-3 py-3">{row.employee?.firstName} {row.employee?.lastName}</td><td className="px-3 py-3">{row.employee?.employeeId}</td><td className="px-3 py-3">{row.employee?.department?.name}</td><td className="px-3 py-3">{new Date(row.createdAt).toLocaleDateString()}</td><td className="px-3 py-3">{checkIn.fullAddress || "-"}</td><td className="px-3 py-3">{checkOut.fullAddress || "-"}</td><td className="px-3 py-3">{checkIn.latitude}</td><td className="px-3 py-3">{checkIn.longitude}</td><td className="px-3 py-3">{checkIn.accuracyMeters} m</td><td className="px-3 py-3">{row.distanceFromOffice} m</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.record?.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onVerify(row)}>Verify</button><button className="btn-soft px-2" onClick={() => onReject(row)}>Reject</button><button className="btn-soft px-2" onClick={() => onOverride(row)}>Override</button><button className="btn-soft px-2" onClick={() => onMap(row)}>Map</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>; }) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No GPS logs found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const Analytics = ({ rows = [] }) => <div className="grid gap-3 sm:grid-cols-2">{["GPS Verified vs Failed", "Department-wise GPS Failures", "Outside Radius Trend", "Low Accuracy Trend", "Location Mismatch Records", "Daily GPS Verification Trend"].map((label, index) => <div className="border border-slate-200 bg-white p-3" key={label}><p className="min-h-8 text-xs font-bold uppercase leading-4 text-slate-600">{label}</p><div className="mt-3 flex h-24 items-end gap-1 overflow-hidden">{rows.slice(0, 8).map((row, i) => { const value = index === 0 ? (row.status === "Verified" ? 8 : 4) : index === 2 ? (!row.insideRadius ? 10 : 2) : index === 3 ? (row.logs?.[0]?.accuracyMeters || 10) / 8 : index === 4 ? (row.failureReason === "Location Mismatch" ? 10 : 2) : 6; return <span className="w-full bg-[#0f62fe]" style={{ height: `${Math.min(88, Math.max(12, value * 8))}px` }} key={`${label}-${i}`} />; })}</div></div>)}</div>;

const DetailModal = ({ row, onClose, onVerify, onReject, onOverride }) => {
  const log = row.logs?.[0] || {};
  return <Modal title="GPS Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employee?.firstName} ${row.employee?.lastName} · ${row.employee?.employeeId}`} /><Info label="Attendance Details" value={`${row.record?.date ? new Date(row.record.date).toLocaleDateString() : ""} · ${row.record?.status || ""}`} /><Info label="GPS Coordinates" value={`${log.latitude}, ${log.longitude}`} /><Info label="Address Details" value={log.fullAddress} /><Info label="Geofence Result" value={`${row.geofenceStatus}, ${row.distanceFromOffice} meters`} /><Info label="Accuracy Details" value={`${log.accuracyMeters} meters`} /><Info label="Device Details" value={`${log.deviceName} · ${log.operatingSystem} · ${log.browser}`} /><Info label="Network Details" value={`${log.networkStatus} · ${log.gpsProvider}`} /><Info label="Verification History" value={row.history?.map((item) => `${item.action} by ${item.actor}`).join(", ")} /><Info label="HR Comments" value={row.hrComments} /><Info label="Manager Comments" value={row.managerComments} /></div><div className="mt-3 h-64 overflow-hidden border border-slate-200 bg-white">{log.latitude && log.longitude ? <iframe className="h-full w-full" title="GPS detail map" src={`https://maps.google.com/maps?q=${log.latitude},${log.longitude}&z=15&output=embed`} /> : <Empty text="No map data" />}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onVerify}>Verify</button><button className="btn-soft" onClick={onReject}>Reject</button><button className="btn-soft" onClick={onOverride}>Manual Override</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;
};

const OverrideModal = ({ row, onClose, onSubmit }) => {
  const [draft, setDraft] = useState({ reason: "Approved after HR review", supportingAttachment: "", approvedBy: "HR Team", comments: "" });
  return <Modal title="Manual Override" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="GPS Record" value={row.verificationNumber} /><label><span className="text-xs font-bold uppercase text-slate-500">Override Reason</span><select className={inputClass} value={draft.reason} onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))}>{failureReasons.map((item) => <option key={item}>{item}</option>)}<option>Approved after HR review</option></select></label><label><span className="text-xs font-bold uppercase text-slate-500">Supporting Attachment</span><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, supportingAttachment: e.target.files?.[0]?.name || "" }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Approved By</span><input className={inputClass} value={draft.approvedBy} onChange={(e) => setDraft((d) => ({ ...d, approvedBy: e.target.value }))} /></label><Info label="Approval Date" value={new Date().toLocaleDateString()} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Comments</span><textarea className={inputClass} value={draft.comments} onChange={(e) => setDraft((d) => ({ ...d, comments: e.target.value }))} /></label></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSubmit(draft)}>Submit Override</button></div></Modal>;
};

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.verificationNumber}</td><td>${row.employee?.employeeId || ""}</td><td>${row.status}</td><td>${row.distanceFromOffice}</td><td>${row.geofenceStatus}</td></tr>`).join("")}</table></body></html>`;

export default GPSVerified;
