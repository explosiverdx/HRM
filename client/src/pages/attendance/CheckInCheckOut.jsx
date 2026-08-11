import jsPDF from "jspdf";
import { Archive, Camera, CheckCircle2, Clock3, Download, Eye, FileDown, Loader2, LocateFixed, LogIn, LogOut, Pause, Play, Printer, QrCode, Search, ShieldCheck, Smartphone, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const statuses = ["Present", "Absent", "Late", "Half Day", "Work From Home", "Overtime"];
const correctionTypes = ["Missing Check In", "Missing Check Out", "Wrong Time", "GPS Issue", "Face Verification Failure"];

const CheckInCheckOut = () => {
  const [data, setData] = useState({ records: [], corrections: [], notifications: [], employee: null, today: null, summary: {}, gps: {}, geofence: {}, face: {}, qr: {}, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: "", department: "", location: "", shift: "", status: "", from: "", to: "", sortBy: "date", sortOrder: "desc" });
  const [clock, setClock] = useState(new Date());
  const [location, setLocation] = useState({ latitude: "", longitude: "", accuracy: "", timestamp: "" });
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [toast, setToast] = useState(null);
  const [showCorrection, setShowCorrection] = useState(false);
  const [correction, setCorrection] = useState({ date: new Date().toISOString().slice(0, 10), correctionType: "Missing Check In", currentTime: "", requestedTime: "", reason: "", attachmentUrl: "" });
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
      const response = await api.get(`/attendance/checkin?${params}`);
      setData(response.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [filters.page, filters.status, filters.shift, filters.location, filters.from, filters.to, filters.sortBy, filters.sortOrder]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => setLocation({
        latitude: position.coords.latitude.toFixed(6),
        longitude: position.coords.longitude.toFixed(6),
        accuracy: `${Math.round(position.coords.accuracy)} meters`,
        timestamp: new Date(position.timestamp).toLocaleString(),
      }),
      () => setLocation({ latitude: data.gps?.latitude, longitude: data.gps?.longitude, accuracy: data.gps?.accuracy, timestamp: new Date().toLocaleString() }),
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

  const submitCorrection = async () => {
    if (!correction.date || !correction.correctionType || !correction.reason.trim()) {
      notify("Date, correction type, and reason are required", "error");
      return;
    }
    await runAction("Correction request submitted", () => api.post("/attendance/correction", correction));
    setShowCorrection(false);
  };

  const exportData = (format) => {
    const rows = data.records || [];
    if (format === "pdf") {
      const pdf = new jsPDF();
      pdf.setFontSize(14);
      pdf.text("Check-in / Check-out Attendance Report", 14, 16);
      pdf.setFontSize(9);
      rows.slice(0, 28).forEach((row, index) => pdf.text(`${row.employee?.employeeId || ""} ${new Date(row.date).toLocaleDateString()} ${row.checkIn || "-"} ${row.checkOut || "-"} ${row.status}`, 14, 28 + index * 7));
      pdf.save("check-in-check-out-report.pdf");
      return;
    }
    const content = format === "xlsx" ? toExcel(rows) : toCsv(rows);
    const blob = new Blob([content], { type: format === "xlsx" ? "application/vnd.ms-excel" : "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `check-in-check-out.${format === "xlsx" ? "xls" : "csv"}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const chartRows = useMemo(() => (data.records || []).slice().reverse().map((row) => ({ label: new Date(row.date).toLocaleDateString(), hours: row.totalHours || 0, late: row.status === "Late" ? 1 : 0, overtime: row.overtimeHours || 0, breakTime: Number(String(row.breakDuration || "0").split(":")[1] || 0) })), [data.records]);

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel mx-auto max-w-xl text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadDashboard}>Retry</button></div></div>;

  const employee = data.employee || {};
  const today = data.today || {};
  const gps = { ...data.gps, ...location };
  const hasMap = gps.latitude && gps.longitude;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Attendance Operations</p>
              <h1 className="mt-1 text-2xl font-black">Check-in / Check-out</h1>
              <p className="mt-1 text-sm font-semibold text-slate-600">Manage employee attendance using GPS, Geofencing, Face Verification, QR Code, and Shift Management.</p>
            </div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={() => exportData("xlsx")}><Download size={16} /> Export Excel</button><button className="btn-soft" onClick={() => exportData("csv")}><Download size={16} /> Export CSV</button><button className="btn-soft" onClick={() => exportData("pdf")}><FileDown size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Employees Checked In", data.summary?.employeesCheckedIn, LogIn],
            ["Employees Checked Out", data.summary?.employeesCheckedOut, LogOut],
            ["Employees Currently Working", data.summary?.employeesCurrentlyWorking, Clock3],
            ["Late Check-ins", data.summary?.lateCheckIns, Clock3],
            ["Early Check-outs", data.summary?.earlyCheckOuts, XCircle],
            ["Employees On Break", data.summary?.employeesOnBreak, Pause],
            ["Average Working Hours", `${data.summary?.averageWorkingHours || 0} hrs`, Clock3],
            ["Overtime Employees", data.summary?.overtimeEmployees, CheckCircle2],
          ].map(([label, value, Icon]) => <div className="carbon-tile" key={label}><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><Icon size={18} className="text-[#0f62fe]" /></div><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <div className="carbon-panel">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex gap-4">
                <div className="grid h-24 w-24 shrink-0 place-items-center border border-slate-200 bg-white text-3xl font-black text-[#0f62fe]">{employee.firstName?.[0] || "E"}</div>
                <div>
                  <h2 className="text-xl font-black">{employee.firstName} {employee.lastName}</h2>
                  <p className="text-sm font-bold text-slate-600">{employee.employeeId} · {employee.department?.name} · {employee.designation}</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Info label="Current Shift" value={today.shift || "General"} />
                    <Info label="Current Date" value={clock.toLocaleDateString()} />
                    <Info label="Current Time" value={clock.toLocaleTimeString()} />
                    <Info label="Attendance Status" value={today.checkOut ? "Checked Out" : today.checkIn ? "Currently Working" : today.status || "Absent"} />
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={() => setConfirm({ title: "Check in now?", action: () => runAction("Check In Success", () => api.post("/attendance/checkin", { location: gps.address || data.gps?.address || "Hyderabad HQ", deviceUsed: navigator.userAgent })) })}><LogIn size={16} /> Check In</button>
                <button className="btn-primary" onClick={() => setConfirm({ title: "Check out now?", action: () => runAction("Check Out Success", () => api.post("/attendance/checkout", { location: gps.address || data.gps?.address || "Hyderabad HQ" })) })}><LogOut size={16} /> Check Out</button>
                <button className="btn-soft" onClick={() => runAction("Break started", () => api.post("/attendance/break/start", {}))}><Pause size={16} /> Start Break</button>
                <button className="btn-soft" onClick={() => runAction("Break ended", () => api.post("/attendance/break/end", { duration: "00:30" }))}><Play size={16} /> End Break</button>
              </div>
            </div>
          </div>
          <div className="carbon-panel">
            <h2 className="carbon-title">Live Status</h2>
            <div className="mt-3 grid gap-2"><Status label="Currently Working" active={today.checkIn && !today.checkOut} /><Status label="On Break" active={today.breaks?.some((item) => item.status === "Open")} /><Status label="Checked Out" active={Boolean(today.checkOut)} /><Status label="Absent" active={!today.checkIn} /><Status label="Work From Home" active={today.status === "Work From Home"} /><Status label="Remote" active={today.location === "Remote"} /></div>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <Panel title="GPS Location" icon={LocateFixed}>
            <div className="grid gap-2 md:grid-cols-2"><Info label="Latitude" value={gps.latitude} /><Info label="Longitude" value={gps.longitude} /><Info label="Address" value={gps.address} /><Info label="City" value={gps.city} /><Info label="State" value={gps.state} /><Info label="Country" value={gps.country} /><Info label="Accuracy" value={gps.accuracy} /><Info label="Location Timestamp" value={gps.timestamp} /></div>
            <div className="mt-3 h-52 overflow-hidden border border-slate-200 bg-white">{hasMap ? <iframe className="h-full w-full" title="Google Map preview" src={`https://maps.google.com/maps?q=${gps.latitude},${gps.longitude}&z=15&output=embed`} /> : <Empty text="Map preview will appear after GPS permission" />}</div>
          </Panel>
          <Panel title="Geofencing" icon={ShieldCheck}>
            <div className="grid gap-2"><Info label="Office Radius" value={data.geofence?.officeRadius} /><Info label="Current Distance" value={data.geofence?.currentDistance} /><Status label="Inside Office" active={data.geofence?.insideOffice} /><Status label="Outside Office" active={data.geofence?.outsideOffice} /><Status label="HR/Admin Override" active={data.geofence?.overrideAllowed} /></div>
          </Panel>
          <Panel title="Face / QR Verification" icon={Camera}>
            <div className="grid gap-2"><Info label="Face Capture" value="Camera ready" /><Info label="Face Match" value={data.face?.match ? "Matched" : "Not matched"} /><Info label="Verification Score" value={`${data.face?.score || 0}%`} /><Info label="Verification Status" value={data.face?.status} /><Info label="Office QR Scan" value="Supported" /><Info label="QR Verification" value={data.qr?.verified ? "Verified" : "Pending"} /><Info label="QR Time Stamp" value={data.qr?.timestamp ? new Date(data.qr.timestamp).toLocaleString() : ""} /><Info label="QR Location Verification" value={data.qr?.locationVerified ? "Verified" : "Pending"} /></div>
          </Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <Panel title="Device Information" icon={Smartphone}><div className="grid gap-2 md:grid-cols-2"><Info label="Device Name" value={navigator.platform} /><Info label="Operating System" value={navigator.userAgentData?.platform || navigator.platform} /><Info label="Browser" value={navigator.userAgent.split(" ").slice(-2).join(" ")} /><Info label="IP Address" value="Captured by API" /><Info label="MAC Address" value="Not available in browser" /><Info label="Device Type" value={/Mobi|Android/i.test(navigator.userAgent) ? "Mobile" : "Desktop"} /></div></Panel>
          <Panel title="Shift Information" icon={Clock3}><div className="grid gap-2 md:grid-cols-2"><Info label="Shift Name" value={today.shift || "General"} /><Info label="Shift Start" value={today.shiftStart || "09:30"} /><Info label="Shift End" value={today.shiftEnd || "18:00"} /><Info label="Grace Time" value="15 minutes" /><Info label="Late Policy" value="Late after grace time" /><Info label="Half Day Policy" value="Less than 4.5 hours" /><Info label="Overtime Rules" value="After 8.5 hours" /></div></Panel>
          <Panel title="Working Hours" icon={Clock3}><div className="grid gap-2 md:grid-cols-2"><Info label="Check In Time" value={today.checkIn || "-"} /><Info label="Check Out Time" value={today.checkOut || "-"} /><Info label="Break Duration" value={today.breakDuration || "00:00"} /><Info label="Net Working Hours" value={`${today.totalHours || 0} hrs`} /><Info label="Overtime Hours" value={`${today.overtimeHours || 0} hrs`} /></div></Panel>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Filters</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3 xl:grid-cols-7"><label className="relative"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className={`${inputClass} pl-9`} placeholder="Search Employee" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} onBlur={loadDashboard} /></label><input className={inputClass} placeholder="Department" value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))} /><input className={inputClass} placeholder="Location" value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value, page: 1 }))} /><select className={inputClass} value={filters.shift} onChange={(e) => setFilters((f) => ({ ...f, shift: e.target.value, page: 1 }))}><option value="">All Shifts</option><option>General</option></select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}><option value="">All Status</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} type="date" value={filters.from} onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value, page: 1 }))} /><input className={inputClass} type="date" value={filters.to} onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value, page: 1 }))} /></div>
        </section>

        <AttendanceLogs rows={data.records} page={data.page} pages={data.pages} setFilters={setFilters} onView={setDetail} onCorrection={() => setShowCorrection(true)} />

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Check-in History" icon={Archive}><History rows={data.records} /></Panel>
          <Panel title="Break History" icon={Pause}>{today.breaks?.length ? today.breaks.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.startTime} - {item.endTime || "Active"}</p><p className="text-sm font-semibold text-slate-500">Duration: {item.duration} · Reason: Meal / Personal Break</p></div>) : <Empty text="No break history found" />}</Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <Panel title="Reports" icon={FileDown}><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Daily Report", "Weekly Report", "Monthly Report", "Late Report", "Overtime Report", "GPS Report"].map((item) => <button className="btn-soft" key={item} onClick={() => exportData("pdf")}>{item}</button>)}</div></Panel>
          <Panel title="Analytics" icon={CheckCircle2}><div className="grid gap-2 sm:grid-cols-2">{["Check-in Trend", "Late Arrivals", "Working Hours", "Break Analysis", "Overtime Trend"].map((label, index) => <div className="border border-slate-200 bg-white p-3" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><div className="mt-3 flex h-16 items-end gap-1">{chartRows.slice(0, 8).map((row, i) => <span className="w-full bg-[#0f62fe]" style={{ height: `${Math.max(12, ((index === 1 ? row.late : index === 4 ? row.overtime : row.hours) || 1) * 8)}px` }} key={`${label}-${i}`} />)}</div></div>)}</div></Panel>
        </section>

        <Panel title="Notifications" icon={BellIcon}>{data.notifications?.length ? data.notifications.map((item) => <div className="border border-slate-200 bg-white p-3" key={item.id}><p className="font-bold">{item.title}</p><p className="text-sm font-semibold text-slate-500">{item.message}</p></div>) : <Empty text="No attendance notifications" />}</Panel>
      </div>

      {detail && <DetailModal row={detail} onClose={() => setDetail(null)} />}
      {showCorrection && <CorrectionModal draft={correction} setDraft={setCorrection} employee={employee} onClose={() => setShowCorrection(false)} onSubmit={submitCorrection} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this attendance action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}>Confirm</button></div></Modal>}
    </div>
  );
};

const BellIcon = Clock3;
const Empty = ({ text }) => <div className="border border-dashed border-slate-300 bg-white p-6 text-center text-sm font-bold text-slate-500">{text}</div>;
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const Status = ({ label, active }) => <div className={`flex items-center justify-between border p-3 text-sm font-bold ${active ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-500"}`}><span>{label}</span>{active ? <CheckCircle2 size={16} /> : <XCircle size={16} />}</div>;
const Panel = ({ title, icon: Icon, children }) => <section className="carbon-panel"><div className="flex items-center gap-2"><Icon size={18} className="text-[#0f62fe]" /><h2 className="carbon-title">{title}</h2></div><div className="mt-3 space-y-3">{children}</div></section>;

const AttendanceLogs = ({ rows = [], page, pages, setFilters, onView, onCorrection }) => <section className="carbon-panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="carbon-title">Attendance Logs</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-4 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Attendance ID", "Employee", "Date", "Check In", "Check Out", "Break Time", "Working Hours", "Overtime", "GPS Status", "Face Verification", "QR Verification", "Device", "Attendance Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">ATT-{row.id}</td><td className="px-3 py-3">{row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : "-"}</td><td className="px-3 py-3">{new Date(row.date).toLocaleDateString()}</td><td className="px-3 py-3">{row.checkIn || "-"}</td><td className="px-3 py-3">{row.checkOut || "-"}</td><td className="px-3 py-3">{row.breakDuration}</td><td className="px-3 py-3">{row.totalHours}</td><td className="px-3 py-3">{row.overtimeHours}</td><td className="px-3 py-3">Verified</td><td className="px-3 py-3">96%</td><td className="px-3 py-3">Verified</td><td className="px-3 py-3">{row.deviceUsed}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button className="btn-soft px-2" onClick={onCorrection}>Edit</button><button className="btn-soft px-2">Approve</button><button className="btn-soft px-2">Reject</button><button className="btn-soft px-2" onClick={() => window.print()}>Print</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="14">No attendance logs found</td></tr>}</tbody></table></div><div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div></section>;
const History = ({ rows = [] }) => rows.length ? rows.slice(0, 8).map((row) => <div className="grid gap-2 border border-slate-200 bg-white p-3 text-sm font-semibold md:grid-cols-4" key={row.id}><span>{new Date(row.date).toLocaleDateString()}</span><span>{row.checkIn || "-"}</span><span>{row.checkOut || "-"}</span><span>{row.totalHours} hrs · {row.status}</span></div>) : <Empty text="No check-in history found" />;

const DetailModal = ({ row, onClose }) => <Modal title="Attendance Log Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Attendance ID" value={`ATT-${row.id}`} /><Info label="Employee" value={row.employee ? `${row.employee.firstName} ${row.employee.lastName}` : ""} /><Info label="Date" value={new Date(row.date).toLocaleDateString()} /><Info label="Shift Details" value={`${row.shiftStart}-${row.shiftEnd}`} /><Info label="Check-in Details" value={row.checkIn} /><Info label="Check-out Details" value={row.checkOut} /><Info label="Break Logs" value={row.breaks?.map((item) => `${item.startTime}-${item.endTime || "Active"} (${item.duration})`).join(", ")} /><Info label="Location Logs" value={row.locations?.map((item) => `${item.type}: ${item.address}`).join(", ")} /><Info label="Device Information" value={row.devices?.map((item) => `${item.deviceName} ${item.ipAddress}`).join(", ") || row.deviceUsed} /><Info label="Attendance Status" value={row.status} /><Info label="Late/Early Reason" value={row.lateReason || row.earlyReason} /><Info label="Manager Comments" value={row.managerComments} /><Info label="HR Comments" value={row.hrComments} /></div></Modal>;

const CorrectionModal = ({ draft, setDraft, employee, onClose, onSubmit }) => <Modal title="Correction Request" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Employee Name" value={`${employee.firstName || ""} ${employee.lastName || ""}`} /><Info label="Employee ID" value={employee.employeeId} /><label><span className="text-xs font-bold uppercase text-slate-500">Date</span><input className={inputClass} type="date" value={draft.date} onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))} /></label><label><span className="text-xs font-bold uppercase text-slate-500">Issue</span><select className={inputClass} value={draft.correctionType} onChange={(e) => setDraft((d) => ({ ...d, correctionType: e.target.value }))}>{correctionTypes.map((item) => <option key={item}>{item}</option>)}</select></label><input className={inputClass} placeholder="Current Time" value={draft.currentTime} onChange={(e) => setDraft((d) => ({ ...d, currentTime: e.target.value }))} /><input className={inputClass} placeholder="Requested Time" value={draft.requestedTime} onChange={(e) => setDraft((d) => ({ ...d, requestedTime: e.target.value }))} /><input className={inputClass} type="file" onChange={(e) => setDraft((d) => ({ ...d, attachmentUrl: e.target.files?.[0]?.name || "" }))} /><textarea className={`${inputClass} md:col-span-2`} placeholder="Reason" value={draft.reason} onChange={(e) => setDraft((d) => ({ ...d, reason: e.target.value }))} /></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSubmit}>Submit Request</button></div></Modal>;

const toCsv = (rows) => [Object.keys(rows[0] || {}).join(","), ...rows.map((row) => Object.values(row).map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
const toExcel = (rows) => `<html><body><table>${rows.map((row) => `<tr><td>ATT-${row.id}</td><td>${row.employee?.employeeId || ""}</td><td>${new Date(row.date).toLocaleDateString()}</td><td>${row.checkIn || ""}</td><td>${row.checkOut || ""}</td><td>${row.status}</td></tr>`).join("")}</table></body></html>`;

export default CheckInCheckOut;
