import {
  Eye,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../services/api";

const loadLeaflet = () =>
  new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }

    const existing = document.querySelector("script[data-leaflet]");
    if (existing) {
      existing.addEventListener("load", () => resolve(window.L), { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.dataset.leaflet = "true";
    script.onload = () => resolve(window.L);
    script.onerror = reject;
    document.body.appendChild(script);
  });

const formatAgo = (value) => {
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return `${seconds || 1} sec ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} hr ago`;
};

const statusClass = (status) =>
  status === "online"
    ? "border-[#24a148] bg-[#defbe6] text-[#0e6027]"
    : "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]";

const StatCard = ({ title, value, icon: Icon, tone }) => (
  <div className="border border-[#e0e0e0] bg-white p-4">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{title}</p>
        <p className="mt-2 text-2xl font-black text-[#161616]">{value}</p>
      </div>
      <span className={`grid h-11 w-11 place-items-center border ${tone}`}>
        <Icon size={20} />
      </span>
    </div>
  </div>
);

const DetailRow = ({ label, value }) => (
  <div className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-[11px] font-black uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 break-words text-sm font-bold text-[#161616]">{value || "N/A"}</p>
  </div>
);

const LiveTracking = () => {
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [routeEmployee, setRouteEmployee] = useState(null);
  const [routeHistory, setRouteHistory] = useState([]);
  const [filters, setFilters] = useState({ search: "", department: "All", status: "All", lastUpdate: "Today" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const focusedMapRef = useRef(null);
  const focusedMapInstanceRef = useRef(null);

  const fetchLiveData = async () => {
    setLoading(true);
    setError("");

    try {
      const [liveResponse, summaryResponse] = await Promise.all([
        api.get("/location/live"),
        api.get("/location/summary")
      ]);
      setEmployees(liveResponse.data.data || []);
      setSummary(summaryResponse.data.data || null);
    } catch (requestError) {
      setEmployees([]);
      setSummary(null);
      setError("Live tracking data could not be loaded. Please confirm the server is running and the database migration has been applied.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveData();
    const interval = window.setInterval(fetchLiveData, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const departments = useMemo(() => ["All", ...new Set(employees.map((employee) => employee.department).filter(Boolean))], [employees]);

  const filteredEmployees = useMemo(() => {
    const now = Date.now();

    return employees.filter((employee) => {
      const term = filters.search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        employee.employeeName.toLowerCase().includes(term) ||
        String(employee.employeeCode || "").toLowerCase().includes(term);
      const matchesDepartment = filters.department === "All" || employee.department === filters.department;
      const matchesStatus =
        filters.status === "All" ||
        (filters.status === "Location Sharing" ? Boolean(employee.latitude && employee.longitude) : employee.status === filters.status.toLowerCase());
      const updatedAt = new Date(employee.updatedAt).getTime();
      const matchesUpdate =
        filters.lastUpdate === "Today" ||
        (filters.lastUpdate === "Last 1 hour" && now - updatedAt <= 60 * 60000) ||
        (filters.lastUpdate === "Last 30 minutes" && now - updatedAt <= 30 * 60000);

      return matchesSearch && matchesDepartment && matchesStatus && matchesUpdate;
    });
  }, [employees, filters]);

  const computedSummary = useMemo(
    () =>
      summary || {
        totalEmployees: employees.length,
        onlineEmployees: employees.filter((employee) => employee.status === "online").length,
        offlineEmployees: employees.filter((employee) => employee.status === "offline").length,
        sharingLocation: employees.filter((employee) => employee.latitude && employee.longitude).length,
        checkedInEmployees: employees.filter((employee) => employee.insideOfficeRadius).length,
        gpsVerifiedEmployees: employees.filter((employee) => employee.gpsVerified).length
      },
    [employees, summary]
  );

  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapRef.current) return;

        if (!mapInstanceRef.current) {
          mapInstanceRef.current = L.map(mapRef.current, { zoomControl: true }).setView([28.6139, 77.209], 12);
          L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors"
          }).addTo(mapInstanceRef.current);
        }

        const map = mapInstanceRef.current;
        if (map.liveLayer) map.liveLayer.clearLayers();
        map.liveLayer = L.layerGroup().addTo(map);

        filteredEmployees
          .filter((employee) => employee.latitude && employee.longitude)
          .forEach((employee) => {
            const marker = L.marker([employee.latitude, employee.longitude]).addTo(map.liveLayer);
            marker.bindPopup(`
              <strong>${employee.employeeName}</strong><br/>
              ${employee.employeeCode || ""}<br/>
              ${employee.department}<br/>
              Status: ${employee.status}<br/>
              Last Updated: ${formatAgo(employee.updatedAt)}
            `);
          });

        const first = filteredEmployees.find((employee) => employee.latitude && employee.longitude);
        if (first) map.setView([first.latitude, first.longitude], 12);
      })
      .catch(() => setError("Leaflet map assets could not be loaded. Table data is still available."));

    return () => {
      cancelled = true;
    };
  }, [filteredEmployees]);

  useEffect(() => {
    if (!selectedEmployee) return undefined;
    let cancelled = false;

    loadLeaflet().then((L) => {
      if (cancelled || !focusedMapRef.current) return;
      if (focusedMapInstanceRef.current) focusedMapInstanceRef.current.remove();

      focusedMapInstanceRef.current = L.map(focusedMapRef.current, { zoomControl: true }).setView([selectedEmployee.latitude, selectedEmployee.longitude], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors"
      }).addTo(focusedMapInstanceRef.current);
      L.marker([selectedEmployee.latitude, selectedEmployee.longitude]).addTo(focusedMapInstanceRef.current);
    });

    return () => {
      cancelled = true;
      if (focusedMapInstanceRef.current) {
        focusedMapInstanceRef.current.remove();
        focusedMapInstanceRef.current = null;
      }
    };
  }, [selectedEmployee]);

  const openRoute = async (employee) => {
    setRouteEmployee(employee);
    try {
      const response = await api.get(`/location/route/${employee.employeeId}`);
      setRouteHistory(response.data.data?.points || []);
    } catch {
      setRouteHistory([]);
    }
  };

  return (
    <div className="space-y-5 bg-[#f4f4f4] text-[#161616]">
      <section className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#0f62fe]">
              <MapPin size={22} />
              <h1 className="text-2xl font-black text-[#161616]">Live Employee Tracking</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#525252]">Location tracking is used for attendance verification and field workforce safety.</p>
          </div>
          <button type="button" onClick={fetchLiveData} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-[#0f62fe] px-4 text-sm font-bold text-white">
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#525252]" size={16} />
            <input className="h-11 w-full border border-[#8d8d8d] bg-white pl-10 pr-3 text-sm font-semibold outline-none focus:border-[#0f62fe]" placeholder="Search Employee" value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} />
          </label>
          <select className="h-11 border border-[#8d8d8d] bg-white px-3 text-sm font-bold outline-none focus:border-[#0f62fe]" value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))}>
            {departments.map((department) => <option key={department}>{department}</option>)}
          </select>
          <select className="h-11 border border-[#8d8d8d] bg-white px-3 text-sm font-bold outline-none focus:border-[#0f62fe]" value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>
            {["All", "Online", "Offline", "Location Sharing"].map((status) => <option key={status}>{status}</option>)}
          </select>
          <select className="h-11 border border-[#8d8d8d] bg-white px-3 text-sm font-bold outline-none focus:border-[#0f62fe]" value={filters.lastUpdate} onChange={(event) => setFilters((current) => ({ ...current, lastUpdate: event.target.value }))}>
            {["Today", "Last 1 hour", "Last 30 minutes"].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
      </section>

      {error && <div className="border border-[#da1e28] bg-[#fff1f1] p-3 text-sm font-bold text-[#a2191f]">{error}</div>}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Online Employees" value={computedSummary.onlineEmployees} icon={Wifi} tone="border-[#24a148] bg-[#defbe6] text-[#0e6027]" />
        <StatCard title="Offline Employees" value={computedSummary.offlineEmployees} icon={WifiOff} tone="border-[#da1e28] bg-[#fff1f1] text-[#a2191f]" />
        <StatCard title="Sharing Location" value={computedSummary.sharingLocation} icon={LocateFixed} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" />
        <StatCard title="Checked-In" value={computedSummary.checkedInEmployees} icon={UserCheck} tone="border-[#42be65] bg-[#defbe6] text-[#198038]" />
        <StatCard title="Total Employees" value={computedSummary.totalEmployees} icon={Users} tone="border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]" />
        <StatCard title="GPS Verified" value={computedSummary.gpsVerifiedEmployees} icon={ShieldCheck} tone="border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-black">Live Map</h2>
          <span className="text-xs font-bold uppercase tracking-wide text-[#525252]">OpenStreetMap / Leaflet</span>
        </div>
        <div ref={mapRef} className="relative z-0 h-[420px] w-full border border-[#c6c6c6] bg-[#e8f1f3]" />
      </section>

      <section className="border border-[#e0e0e0] bg-white p-4">
        <h2 className="text-lg font-black">Employee Live Status</h2>
        {loading ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">Loading live tracking data...</div>
        ) : filteredEmployees.length === 0 ? (
          <div className="mt-4 border border-[#e0e0e0] bg-[#f4f4f4] p-6 text-center text-sm font-bold text-[#525252]">No employees are sharing location.</div>
        ) : (
          <div className="mt-4 overflow-auto border border-[#e0e0e0]">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-[#f4f4f4] text-xs uppercase text-[#525252]">
                <tr>
                  {["Employee Name", "Employee ID", "Department", "Designation", "Status", "Current Location", "Last Updated", "GPS Verified", "Action"].map((heading) => (
                    <th key={heading} className="px-4 py-3">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0]">
                {filteredEmployees.map((employee) => (
                  <tr key={employee.employeeId} className="hover:bg-[#f8fbff]">
                    <td className="px-4 py-3 font-black">{employee.employeeName}</td>
                    <td className="px-4 py-3 font-bold">{employee.employeeCode}</td>
                    <td className="px-4 py-3">{employee.department}</td>
                    <td className="px-4 py-3">{employee.designation}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex border px-2 py-1 text-xs font-black uppercase ${statusClass(employee.status)}`}>{employee.status}</span>
                    </td>
                    <td className="max-w-[240px] px-4 py-3">{employee.address}</td>
                    <td className="px-4 py-3">{formatAgo(employee.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex border px-2 py-1 text-xs font-black ${employee.gpsVerified ? "border-[#24a148] bg-[#defbe6] text-[#0e6027]" : "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]"}`}>
                        {employee.gpsVerified ? "Verified" : "Pending"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setSelectedEmployee(employee)} className="inline-flex h-9 items-center gap-1 border border-[#0f62fe] bg-[#0f62fe] px-3 text-xs font-bold text-white">
                          <Eye size={14} />
                          Track
                        </button>
                        <button type="button" onClick={() => openRoute(employee)} className="inline-flex h-9 items-center gap-1 border border-[#0f62fe] bg-white px-3 text-xs font-bold text-[#0f62fe]">
                          <Route size={14} />
                          View Route
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedEmployee && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4">
          <div className="relative z-[10001] max-h-[92vh] w-full max-w-6xl overflow-auto border border-[#e0e0e0] bg-white">
            <div className="sticky top-0 z-[10002] flex items-center justify-between border-b border-[#e0e0e0] bg-white p-4">
              <div>
                <h2 className="text-xl font-black">{selectedEmployee.employeeName}</h2>
                <p className="text-sm font-bold text-[#525252]">{selectedEmployee.employeeCode} - {selectedEmployee.department}</p>
              </div>
              <button type="button" onClick={() => setSelectedEmployee(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white">
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 p-4 xl:grid-cols-[1.2fr_0.8fr]">
              <div ref={focusedMapRef} className="relative z-0 h-[520px] border border-[#c6c6c6] bg-[#e8f1f3]" />
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                <DetailRow label="Status" value={selectedEmployee.status} />
                <DetailRow label="Current Address" value={selectedEmployee.address} />
                <DetailRow label="Latitude" value={selectedEmployee.latitude} />
                <DetailRow label="Longitude" value={selectedEmployee.longitude} />
                <DetailRow label="Speed" value={`${selectedEmployee.speed || 0} km/h`} />
                <DetailRow label="Battery Percentage" value={`${selectedEmployee.batteryPercentage || 0}%`} />
                <DetailRow label="Device Name" value={selectedEmployee.deviceName} />
                <DetailRow label="IP Address" value={selectedEmployee.ipAddress} />
                <DetailRow label="Login Time" value="09:30 AM" />
                <DetailRow label="Logout Time" value="Not checked out" />
                <DetailRow label="Last Seen" value={formatAgo(selectedEmployee.lastSeen)} />
                <DetailRow label="Last Updated" value={formatAgo(selectedEmployee.updatedAt)} />
                <DetailRow label="Today's Distance" value="3.8 km" />
                <DetailRow label="Total Working Hours" value="6h 20m" />
                <DetailRow label="Movement Status" value={selectedEmployee.speed > 5 ? "Driving" : selectedEmployee.speed > 0 ? "Walking" : "Stationary"} />
                <DetailRow label="GPS Verified" value={selectedEmployee.gpsVerified ? "Verified" : "Pending"} />
                <DetailRow label="Office Radius" value={selectedEmployee.insideOfficeRadius ? "Inside Office Radius" : "Outside Office Radius"} />
                <DetailRow label="Geofence" value={selectedEmployee.insideOfficeRadius ? "Inside Office" : "Outside Office"} />
              </div>
            </div>
          </div>
        </div>
      )}

      {routeEmployee && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4">
          <div className="relative z-[10001] w-full max-w-3xl border border-[#e0e0e0] bg-white">
            <div className="flex items-center justify-between border-b border-[#e0e0e0] p-4">
              <div>
                <h2 className="text-xl font-black">Route History</h2>
                <p className="text-sm font-bold text-[#525252]">{routeEmployee.employeeName}</p>
              </div>
              <button type="button" onClick={() => setRouteEmployee(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white">
                <X size={18} />
              </button>
            </div>
            <div className="p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <DetailRow label="Start Point" value={routeHistory[0] ? `${routeHistory[0].latitude}, ${routeHistory[0].longitude}` : "N/A"} />
                <DetailRow label="End Point" value={routeHistory.at(-1) ? `${routeHistory.at(-1).latitude}, ${routeHistory.at(-1).longitude}` : "N/A"} />
                <DetailRow label="Updates" value={routeHistory.length} />
              </div>
              <div className="mt-4 space-y-2">
                {routeHistory.map((point, index) => (
                  <div key={`${point.recordedAt}-${index}`} className="flex items-center gap-3 border border-[#e0e0e0] bg-[#f4f4f4] p-3 text-sm">
                    <span className="grid h-8 w-8 place-items-center border border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]"><Navigation size={15} /></span>
                    <div>
                      <p className="font-black">Point {index + 1}</p>
                      <p className="text-xs font-bold text-[#525252]">{point.latitude}, {point.longitude} - {formatAgo(point.recordedAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveTracking;
