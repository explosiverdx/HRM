import jsPDF from "jspdf";
import { AlertTriangle, CheckCircle2, Download, Eye, FileDown, Loader2, MapPinned, Printer, Route, Search, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const deviationTypes = ["GPS Lost", "Suspicious Movement", "Long Stop", "Outside Assigned Area", "Fake Location Suspected", "Route Gap", "Low Accuracy"];
const timelineSteps = ["Check-in", "Movement Started", "Break Started", "Break Ended", "Movement Continued", "Check-out", "Route Completed"];

const RouteHistory = () => {
  const [data, setData] = useState({ rows: [], current: null, notifications: [], summary: {}, employee: null, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", department: "", from: "", to: "", routeStatus: "", gpsStatus: "", distanceMin: "", distanceMax: "", officeLocation: "", deviationType: "", sortBy: "date", sortOrder: "desc" });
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
      const response = await api.get(`/attendance/route-history/dashboard?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.page, filters.routeStatus, filters.gpsStatus, filters.from, filters.to, filters.deviationType, filters.sortBy, filters.sortOrder]);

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
    const response = await api.post("/attendance/route-history/export", { ...filters, format });
    const rows = response.data.data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Route History Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 28).forEach((row, index) => pdf.text(`${row.routeNumber} ${row.employeeCode} ${row.distanceTravelledKm}km ${row.routeStatus}`, 14, 28 + index * 7));
      pdf.save("route-history-report.pdf");
      return;
    }
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `route-history.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openMap = (row) => {
    const point = row.points?.[0];
    if (point?.latitude && point?.longitude) window.open(`https://maps.google.com/?q=${point.latitude},${point.longitude}`, "_blank", "noopener,noreferrer");
  };

  const current = data.current || {};
  const firstPoint = current.points?.[0] || {};
  const lastPoint = current.points?.[current.points?.length - 1] || {};
  const chartRows = useMemo(() => data.rows || [], [data.rows]);

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Movement</p><h1 className="mt-1 text-2xl font-black">Route History</h1><p className="mt-1 text-sm font-semibold text-slate-600">Track employee location movement, route travelled, distance, GPS logs, map timeline, and attendance route verification.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total Routes Today", data.summary?.totalRoutesToday, Route],
            ["Active Routes", data.summary?.activeRoutes, MapPinned],
            ["Completed Routes", data.summary?.completedRoutes, CheckCircle2],
            ["Total Distance Travelled", `${data.summary?.totalDistanceTravelled || 0} km`, Route],
            ["GPS Verified Routes", data.summary?.gpsVerifiedRoutes, CheckCircle2],
            ["Route Deviations", data.summary?.routeDeviations, AlertTriangle],
            ["Pending Reviews", data.summary?.pendingReviews, AlertTriangle],
            ["Average Travel Time", `${data.summary?.averageTravelTime || 0} min`, Route],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_380px]">
          <Panel title="Route Map View">{firstPoint.latitude ? <iframe className="h-80 w-full border border-slate-200" title="Route map preview" src={`https://maps.google.com/maps?q=${firstPoint.latitude},${firstPoint.longitude}&z=14&output=embed`} /> : <Empty text="Demo map placeholder with dummy route data" />}<div className="mt-3 grid gap-2 md:grid-cols-2"><Info label="Employee Start Location" value={current.startLocation} /><Info label="End Location" value={current.endLocation} /><Info label="Route Path" value={`${current.points?.length || 0} GPS points`} /><Info label="Check-in Location" value={current.checkInLocation} /><Info label="Check-out Location" value={current.checkOutLocation} /><Info label="Break Locations" value={current.points?.filter((point) => point.pointType.includes("Break")).map((point) => point.address).join(", ")} /><Info label="Distance Travelled" value={`${current.distanceTravelledKm || 0} km`} /><Info label="Travel Duration" value={`${current.durationMinutes || 0} min`} /><Info label="GPS Accuracy" value={`${current.gpsAccuracy || 0} meters`} /><Info label="Route Status" value={current.routeStatus} /></div></Panel>
          <Panel title="Route Timeline"><Timeline points={current.points || []} /></Panel>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-8"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} onBlur={loadDashboard} /><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.routeStatus} onChange={(e) => setFilters((f) => ({ ...f, routeStatus: e.target.value, page: 1 }))}><option value="">Route Status</option><option>Active</option><option>Completed</option><option>Verified</option><option>Rejected</option><option>Manual Override</option><option>Pending Review</option></select><select className={inputClass} value={filters.gpsStatus} onChange={(e) => setFilters((f) => ({ ...f, gpsStatus: e.target.value, page: 1 }))}><option value="">GPS Status</option><option>Verified</option><option>Failed</option><option>Pending</option></select><input className={inputClass} placeholder="Office Location" value={filters.officeLocation} onChange={(e) => setFilters((f) => ({ ...f, officeLocation: e.target.value }))} onBlur={loadDashboard} /><select className={inputClass} value={filters.deviationType} onChange={(e) => setFilters((f) => ({ ...f, deviationType: e.target.value, page: 1 }))}><option value="">Deviation Type</option>{deviationTypes.map((item) => <option key={item}>{item}</option>)}</select></div>
        </section>

        <RouteTable rows={data.rows} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onMap={openMap} onVerify={(row) => setConfirm({ title: "Verify route?", action: () => runAction("Route verified", () => api.post(`/attendance/route-history/${row.id}/verify`)) })} onReject={(row) => setConfirm({ title: "Reject route?", action: () => runAction("Route rejected", () => api.post(`/attendance/route-history/${row.id}/reject`, { reason: "Route rejected after review" })) })} />

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Route Deviation Detection">{deviationTypes.map((type) => <div className="flex items-center justify-between border border-slate-200 bg-white p-3" key={type}><span className="font-bold">{type}</span><span className="text-sm font-bold text-slate-500">{data.rows?.reduce((sum, row) => sum + (row.deviations?.filter((item) => item.deviationType === type).length || 0), 0)}</span></div>)}</Panel>
          <Panel title="GPS Points"><PointsTable points={current.points || []} /></Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Charts / Analytics"><Analytics rows={chartRows} /></Panel>
          <Panel title="Reports"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Daily Route Report", "Monthly Route Report", "Employee Route Report", "Distance Travelled Report", "GPS Deviation Report", "Manual Override Report"].map((item) => <button className="btn-soft" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
        </section>

        <Panel title="Notifications">{data.notifications?.length ? data.notifications.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-sm font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No route notifications" />}</Panel>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} onVerify={() => runAction("Route verified", () => api.post(`/attendance/route-history/${detail.id}/verify`))} onReject={() => runAction("Route rejected", () => api.post(`/attendance/route-history/${detail.id}/reject`, { reason: "Route rejected after review" }))} onOverride={() => setOverride(detail)} />}
      {override && <OverrideModal row={override} onClose={() => setOverride(null)} onSubmit={(payload) => runAction("Manual override approved", () => api.post(`/attendance/route-history/${override.id}/override`, payload)).then(() => setOverride(null))} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this route action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Panel = ({ title, children }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 space-y-3">{children}</div></section>;

const Timeline = ({ points = [] }) => <div className="space-y-2">{timelineSteps.map((step) => { const point = points.find((item) => item.pointType === step || item.pointType.includes(step.split(" ")[0])); return <div className="border border-slate-200 bg-white p-3" key={step}><p className="font-bold">{step}</p><p className="text-sm font-semibold text-slate-500">{point ? `${point.address} · ${new Date(point.timestamp).toLocaleTimeString()}` : "Pending"}</p></div>; })}</div>;

const RouteTable = ({ rows = [], page, pages, setFilters, onView, onMap, onVerify, onReject }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Route History</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Route ID", "Employee Name", "Employee ID", "Department", "Date", "Start Time", "End Time", "Start Location", "End Location", "Distance Travelled", "Duration", "GPS Status", "Route Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.routeNumber}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.employeeCode}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{new Date(row.date).toLocaleDateString()}</td><td className="px-3 py-3">{row.startTime}</td><td className="px-3 py-3">{row.endTime}</td><td className="px-3 py-3">{row.startLocation}</td><td className="px-3 py-3">{row.endLocation}</td><td className="px-3 py-3">{row.distanceTravelledKm} km</td><td className="px-3 py-3">{row.durationMinutes} min</td><td className="px-3 py-3">{row.gpsStatus}</td><td className="px-3 py-3">{row.routeStatus}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={() => onMap(row)}>Map</button><button className="btn-soft px-2" onClick={() => onVerify(row)}>Verify</button><button className="btn-soft px-2" onClick={() => onReject(row)}>Reject</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No route history found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;

const PointsTable = ({ points = [] }) => <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Latitude", "Longitude", "Address", "Timestamp", "Accuracy", "Speed", "Distance from Previous"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{points.length ? points.map((point) => <tr className="border-t border-slate-100" key={point.id}><td className="px-3 py-3">{point.latitude}</td><td className="px-3 py-3">{point.longitude}</td><td className="px-3 py-3">{point.address}</td><td className="px-3 py-3">{new Date(point.timestamp).toLocaleString()}</td><td className="px-3 py-3">{point.accuracy} m</td><td className="px-3 py-3">{point.speed} km/h</td><td className="px-3 py-3">{point.distanceFromPrevious} km</td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="7">No GPS points found</td></tr>}</tbody></table></div>;

const Analytics = ({ rows = [] }) => <div className="grid gap-3 sm:grid-cols-2">{["Daily Route Count", "Distance Travelled Trend", "Department-wise Travel Distance", "Route Deviations Trend", "GPS Verified vs Failed Routes", "Average Travel Duration"].map((label, index) => <div className="border border-slate-200 bg-white p-3" key={label}><p className="min-h-8 text-xs font-bold uppercase leading-4 text-slate-600">{label}</p><div className="mt-3 flex h-24 items-end gap-1 overflow-hidden">{rows.slice(0, 8).map((row, i) => { const value = index === 1 || index === 2 ? row.distanceTravelledKm : index === 3 ? (row.deviations?.length || 1) * 3 : index === 4 ? (row.gpsStatus === "Verified" ? 8 : 3) : index === 5 ? row.durationMinutes / 60 : 5; return <span className="w-full bg-[#0f62fe]" style={{ height: `${Math.min(88, Math.max(12, value * 8))}px` }} key={`${label}-${i}`} />; })}</div></div>)}</div>;

const DetailModal = ({ row, onClose, onVerify, onReject, onOverride }) => <Modal title="Route Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Information" value={`${row.employeeName} · ${row.employeeCode}`} /><Info label="Attendance Details" value={`${new Date(row.date).toLocaleDateString()} · ${row.routeStatus}`} /><Info label="Start Location" value={row.startLocation} /><Info label="End Location" value={row.endLocation} /><Info label="All GPS Points" value={`${row.points?.length || 0} points`} /><Info label="Break Locations" value={row.points?.filter((point) => point.pointType.includes("Break")).map((point) => point.address).join(", ")} /><Info label="Distance Calculation" value={`${row.distanceTravelledKm} km`} /><Info label="Travel Duration" value={`${row.durationMinutes} minutes`} /><Info label="Device Information" value={row.deviceInfo} /><Info label="GPS Accuracy" value={`${row.gpsAccuracy} meters`} /><Info label="Route Deviations" value={row.deviations?.map((item) => item.deviationType).join(", ")} /><Info label="Manager Comments" value={row.managerComments} /><Info label="HR Comments" value={row.hrComments} /><Info label="Activity History" value={row.logs?.map((item) => item.action).join(", ")} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-primary" onClick={onVerify}>Verify Route</button><button className="btn-soft" onClick={onReject}>Reject Route</button><button className="btn-soft" onClick={onOverride}>Manual Override</button><button className="btn-soft" onClick={() => window.print()}>Print</button></div></Modal>;

const OverrideModal = ({ row, onClose, onSubmit }) => {
  const [draft, setDraft] = useState({ reason: "Manual override approved after HR review", supportingAttachment: "", approvedBy: "HR Team", comments: "" });
  return <Modal title="Manual Override" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Route" value={row.routeNumber} /><label><span className="text-xs font-bold uppercase text-slate-500">Override Reason</span><input className={inputClass} value={draft.reason} onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Supporting Attachment</span><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, supportingAttachment: e.target.files?.[0]?.name || "" }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Approved By</span><input className={inputClass} value={draft.approvedBy} onChange={(e) => setDraft((d) => ({ ...d, approvedBy: e.target.value }))} /></label><Info label="Approval Date" value={new Date().toLocaleDateString()} /><label className="md:col-span-2"><span className="text-xs font-bold uppercase text-slate-500">Comments</span><textarea className={inputClass} value={draft.comments} onChange={(e) => setDraft((d) => ({ ...d, comments: e.target.value }))} /></label></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSubmit(draft)}>Submit Override</button></div></Modal>;
};

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>${row.routeNumber}</td><td>${row.employeeCode}</td><td>${row.distanceTravelledKm}</td><td>${row.durationMinutes}</td><td>${row.routeStatus}</td></tr>`).join("")}</table></body></html>`;

export default RouteHistory;
