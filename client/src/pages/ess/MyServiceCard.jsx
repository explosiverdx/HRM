import {
  AlertTriangle,
  Archive,
  BadgeCheck,
  Barcode,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileDown,
  FileText,
  GraduationCap,
  History,
  Mail,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Upload,
  UserRoundCheck,
  X
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../services/api";

const statCards = [
  ["Total Service Period", "totalServicePeriod", CalendarDays, "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]"],
  ["Current Role Duration", "currentRoleDuration", BriefcaseBusiness, "border-[#8a3ffc] bg-[#f6f2ff] text-[#8a3ffc]"],
  ["Leave Balance", "leaveBalance", FileText, "border-[#24a148] bg-[#defbe6] text-[#0e6027]"],
  ["Attendance Percentage", "attendancePercentage", BadgeCheck, "border-[#24a148] bg-[#defbe6] text-[#0e6027]"],
  ["Pending Requests", "pendingRequests", Bell, "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]"],
  ["Completed Trainings", "completedTrainings", GraduationCap, "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]"],
  ["Assets Assigned", "assetsAssigned", Archive, "border-[#8d8d8d] bg-[#f4f4f4] text-[#393939]"],
  ["Documents Available", "documentsAvailable", FileDown, "border-[#24a148] bg-[#defbe6] text-[#0e6027]"]
];

const eventTypes = ["All", "Joining", "Probation", "Confirmation", "Promotion", "Transfer", "Salary Revision", "Role Change", "Resignation", "Exit"];
const documentTypes = ["All", "Appointment Letter", "Offer Letter", "Experience Letter", "Salary Certificate", "ID Proof", "Address Proof", "Bank Documents", "Education Certificates"];

const Section = ({ title, children, action }) => (
  <section className="border border-[#e0e0e0] bg-white p-4">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-black text-[#161616]">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

const InfoBox = ({ label, value }) => (
  <div className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-[11px] font-black uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 text-sm font-bold text-[#161616]">{value || "N/A"}</p>
  </div>
);

const StatusPill = ({ value }) => {
  const isGood = ["Active", "Available", "Completed", "Assigned", "Eligible"].includes(value);
  const isWarn = ["Pending", "Return Pending", "Expiring Soon", "In review"].includes(value);
  const classes = isGood ? "border-[#24a148] bg-[#defbe6] text-[#0e6027]" : isWarn ? "border-[#f1c21b] bg-[#fcf4d6] text-[#684e00]" : "border-[#da1e28] bg-[#fff1f1] text-[#a2191f]";
  return <span className={`inline-flex border px-2 py-1 text-xs font-black ${classes}`}>{value}</span>;
};

const Skeleton = () => (
  <div className="space-y-4" aria-label="Loading service card">
    <div className="h-28 animate-pulse bg-[#e0e0e0]" />
    <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-24 animate-pulse bg-[#e0e0e0]" />)}</div>
    <div className="h-64 animate-pulse bg-[#e0e0e0]" />
  </div>
);

const downloadBlob = (content, fileName, type) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const toCsv = (rows) => rows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");

const MyServiceCard = () => {
  const [cards, setCards] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [card, setCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [filters, setFilters] = useState({ search: "", dateRange: "", eventType: "All", status: "All", department: "All", documentType: "All" });
  const [sort, setSort] = useState({ key: "date", direction: "desc" });
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const fileInputRef = useRef(null);

  const loadCards = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/service-card");
      const data = response.data.data || [];
      setCards(data);
      setCard(data[0] || null);
      setSelectedEmployeeId(data[0]?.employeeId || "");
    } catch (requestError) {
      setError(requestError.message || "Service card could not be loaded.");
    } finally {
      setLoading(false);
    }
  };

  const loadCard = async (employeeId) => {
    setError("");
    try {
      const response = await api.get(`/service-card/${employeeId}`);
      setCard(response.data.data);
      setSelectedEmployeeId(employeeId);
      setPage(1);
    } catch (requestError) {
      setError(requestError.message || "Selected service card could not be loaded.");
    }
  };

  useEffect(() => {
    loadCards();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  const departments = useMemo(() => ["All", ...new Set(cards.map((item) => item.department).filter(Boolean))], [cards]);
  const statuses = useMemo(() => ["All", ...new Set([...(card?.histories || []).map((item) => item.status), ...(card?.documents || []).map((item) => item.status)].filter(Boolean))], [card]);

  const filteredHistory = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    const rows = (card?.histories || []).filter((item) => {
      const matchesSearch = !search || item.eventType.toLowerCase().includes(search) || item.designation.toLowerCase().includes(search) || item.remarks.toLowerCase().includes(search);
      return matchesSearch &&
        (filters.eventType === "All" || item.eventType === filters.eventType) &&
        (filters.status === "All" || item.status === filters.status) &&
        (filters.department === "All" || item.department === filters.department);
    });
    return [...rows].sort((a, b) => {
      const first = sort.key === "date" ? new Date(a.date).getTime() : String(a[sort.key] || "").localeCompare(String(b[sort.key] || ""));
      const second = sort.key === "date" ? new Date(b.date).getTime() : String(b[sort.key] || "").localeCompare(String(a[sort.key] || ""));
      return sort.direction === "asc" ? first - second : second - first;
    });
  }, [card, filters, sort]);

  const filteredDocuments = useMemo(
    () => (card?.documents || []).filter((item) => filters.documentType === "All" || item.documentType === filters.documentType),
    [card, filters.documentType]
  );

  const pageSize = 5;
  const totalPages = Math.max(Math.ceil(filteredHistory.length / pageSize), 1);
  const historyPage = filteredHistory.slice((page - 1) * pageSize, page * pageSize);

  const setSortKey = (key) => {
    setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  };

  const exportCard = async (exportType) => {
    if (!card) return;
    if (!window.confirm(`Confirm ${exportType} for ${card.employeeName}?`)) return;
    try {
      await api.post(`/service-card/${card.employeeId}/export`, { exportType });
      const fileBase = `${card.employeeId}-service-card`;

      if (exportType === "PDF") {
        const input = document.getElementById("service-card-print-area");
        if (!input) throw new Error("Service card print area was not found.");

        const canvas = await html2canvas(input, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#f4f4f4"
        });
        const imgData = canvas.toDataURL("image/png");
        const pdf = new jsPDF("p", "mm", "a4");
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const imgHeight = (canvas.height * pdfWidth) / canvas.width;
        let heightLeft = imgHeight;
        let position = 0;

        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;

        while (heightLeft > 0) {
          position = heightLeft - imgHeight;
          pdf.addPage();
          pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
          heightLeft -= pdfHeight;
        }

        pdf.save(`${fileBase}.pdf`);
      } else if (exportType === "CSV" || exportType === "Excel") {
        const rows = [
          ["Employee ID", "Employee Name", "Department", "Designation", "Manager", "Location", "Status"],
          [card.employeeId, card.employeeName, card.department, card.designation, card.reportingManager, card.workLocation, card.employeeStatus],
          [],
          ["Date", "Event Type", "Department", "Designation", "Manager", "Location", "Status", "Remarks"],
          ...(card.histories || []).map((item) => [new Date(item.date).toLocaleDateString(), item.eventType, item.department, item.designation, item.manager, item.location, item.status, item.remarks])
        ];
        const extension = exportType === "Excel" ? "xls" : "csv";
        downloadBlob(toCsv(rows), `${fileBase}.${extension}`, exportType === "Excel" ? "application/vnd.ms-excel;charset=utf-8" : "text/csv;charset=utf-8");
      } else if (exportType === "Print") {
        window.print();
      } else {
        const rows = [["Document", "File Name", "Status"], ...(card.documents || []).map((item) => [item.documentType, item.fileName, item.status])];
        downloadBlob(toCsv(rows), `${fileBase}-documents.csv`, "text/csv;charset=utf-8");
      }

      setToast(`${exportType} downloaded successfully.`);
    } catch (requestError) {
      setError(requestError.message || "Export request failed.");
    }
  };

  const uploadProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file || !card) return;
    if (!window.confirm("Upload this profile photo?")) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const response = await api.put(`/service-card/${card.employeeId}`, { employeePhoto: reader.result });
        setCard(response.data.data);
        setToast("Profile photo updated.");
      } catch (requestError) {
        setError(requestError.message || "Profile photo upload failed.");
      }
    };
    reader.readAsDataURL(file);
  };

  const uploadDocument = async () => {
    if (!card) return;
    const documentType = window.prompt("Document type", "Uploaded Document");
    if (!documentType) return;
    try {
      const response = await api.post(`/service-card/${card.employeeId}/documents`, { documentType, fileName: `${documentType.replaceAll(" ", "-").toLowerCase()}.pdf` });
      setCard((current) => ({ ...current, documents: [response.data.data, ...(current.documents || [])] }));
      setToast("Document uploaded.");
    } catch (requestError) {
      setError(requestError.message || "Document upload failed.");
    }
  };

  if (loading) {
    return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><Skeleton /></div>;
  }

  return (
    <div id="service-card-print-area" className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6 text-[#161616]">
      {toast && <div className="fixed right-6 top-24 z-[10000] border border-[#24a148] bg-[#defbe6] px-4 py-3 text-sm font-black text-[#0e6027]" role="status">{toast}</div>}

      <div className="border border-[#e0e0e0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <UserRoundCheck className="text-[#0f62fe]" size={24} />
              <h1 className="text-2xl font-black">My Service Card</h1>
            </div>
            <p className="mt-2 text-sm font-semibold text-[#393939]">Complete employee service profile, history, documents, assets, trainings, and approvals.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => exportCard("PDF")} className="inline-flex h-10 items-center gap-2 bg-[#0f62fe] px-4 text-sm font-black text-white"><Download size={16} /> Download PDF</button>
            <button type="button" onClick={() => exportCard("Excel")} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-white px-4 text-sm font-black text-[#0f62fe]"><FileDown size={16} /> Excel</button>
            <button type="button" onClick={() => exportCard("CSV")} className="inline-flex h-10 items-center gap-2 border border-[#0f62fe] bg-white px-4 text-sm font-black text-[#0f62fe]"><FileDown size={16} /> CSV</button>
            <button type="button" onClick={() => exportCard("Print")} className="inline-flex h-10 items-center gap-2 border border-[#8d8d8d] bg-white px-4 text-sm font-black"><Printer size={16} /> Print</button>
            <button type="button" onClick={loadCards} className="grid h-10 w-10 place-items-center border border-[#0f62fe] bg-white text-[#0f62fe]" aria-label="Refresh service card"><RefreshCw size={17} /></button>
          </div>
        </div>
      </div>

      {error && <div className="mt-5 border border-[#da1e28] bg-[#fff1f1] p-4 text-sm font-black text-[#a2191f]" role="alert">{error}</div>}
      {!card && <div className="mt-5 border border-[#e0e0e0] bg-white p-8 text-center font-black">No service card data is available.</div>}

      {card && (
        <div className="mt-5 space-y-5">
          <section className="grid gap-5 xl:grid-cols-[360px_1fr]">
            <div className="border border-[#e0e0e0] bg-white p-5">
              <div className="flex items-start gap-4">
                <img src={card.employeePhoto} alt={`${card.employeeName} profile`} className="h-24 w-24 border border-[#e0e0e0] object-cover" />
                <div>
                  <h2 className="text-xl font-black">{card.employeeName}</h2>
                  <p className="text-sm font-bold text-[#525252]">{card.employeeId} / {card.department}</p>
                  <div className="mt-2"><StatusPill value={card.employeeStatus} /></div>
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={uploadProfilePhoto} className="hidden" />
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-3 inline-flex h-9 items-center gap-2 border border-[#0f62fe] bg-white px-3 text-sm font-black text-[#0f62fe]"><Upload size={15} /> Upload Photo</button>
                </div>
              </div>
              <div className="mt-4 grid gap-3">
                <InfoBox label="Designation" value={card.designation} />
                <InfoBox label="Reporting Manager" value={card.reportingManager} />
                <InfoBox label="Work Location" value={card.workLocation} />
                <InfoBox label="Employment Type" value={card.employmentType} />
                <InfoBox label="Date of Joining" value={new Date(card.dateOfJoining).toLocaleDateString()} />
                <InfoBox label="Official Email" value={card.officialEmail} />
                <InfoBox label="Phone Number" value={card.phoneNumber} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {statCards.map(([title, key, Icon, tone]) => (
                <div key={key} className="border border-[#e0e0e0] bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wide text-[#525252]">{title}</p>
                      <p className="mt-2 text-2xl font-black">{card[key]}</p>
                    </div>
                    <span className={`grid h-11 w-11 place-items-center border ${tone}`}><Icon size={20} /></span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <Section title="Advanced Search & Filters">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
              <label className="relative xl:col-span-2">
                <Search className="absolute left-3 top-3 text-[#6f6f6f]" size={16} />
                <input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search service history" className="h-10 w-full border border-[#c6c6c6] bg-white pl-10 pr-3 text-sm font-semibold outline-none focus:border-[#0f62fe]" aria-label="Search service history" />
              </label>
              <input type="date" value={filters.dateRange} onChange={(event) => setFilters({ ...filters, dateRange: event.target.value })} className="h-10 border border-[#c6c6c6] bg-white px-3 text-sm font-bold" aria-label="Date range" />
              <select value={filters.eventType} onChange={(event) => setFilters({ ...filters, eventType: event.target.value })} className="h-10 border border-[#c6c6c6] bg-white px-3 text-sm font-bold" aria-label="Event type">{eventTypes.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="h-10 border border-[#c6c6c6] bg-white px-3 text-sm font-bold" aria-label="Status">{statuses.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={filters.department} onChange={(event) => setFilters({ ...filters, department: event.target.value })} className="h-10 border border-[#c6c6c6] bg-white px-3 text-sm font-bold" aria-label="Department">{departments.map((item) => <option key={item}>{item}</option>)}</select>
              <select value={filters.documentType} onChange={(event) => setFilters({ ...filters, documentType: event.target.value })} className="h-10 border border-[#c6c6c6] bg-white px-3 text-sm font-bold" aria-label="Document type">{documentTypes.map((item) => <option key={item}>{item}</option>)}</select>
            </div>
          </Section>

          <section className="grid gap-5 xl:grid-cols-2">
            <Section title="Personal Information">
              <div className="grid gap-3 md:grid-cols-2">
                <InfoBox label="Date of Birth" value={card.dateOfBirth ? new Date(card.dateOfBirth).toLocaleDateString() : "N/A"} />
                <InfoBox label="Gender" value={card.gender} />
                <InfoBox label="Blood Group" value={card.bloodGroup} />
                <InfoBox label="Marital Status" value={card.maritalStatus} />
                <InfoBox label="Nationality" value={card.nationality} />
                <InfoBox label="Emergency Contact" value={card.emergencyContact} />
                <div className="md:col-span-2"><InfoBox label="Address" value={card.address} /></div>
              </div>
            </Section>
            <Section title="Job Information">
              <div className="grid gap-3 md:grid-cols-2">
                <InfoBox label="Department" value={card.department} />
                <InfoBox label="Designation" value={card.designation} />
                <InfoBox label="Grade" value={card.grade} />
                <InfoBox label="Work Location" value={card.workLocation} />
                <InfoBox label="Shift" value={card.shift} />
                <InfoBox label="Reporting Manager" value={card.reportingManager} />
                <InfoBox label="HR Manager" value={card.hrManager} />
                <InfoBox label="Employment Type" value={card.employmentType} />
              </div>
            </Section>
          </section>

          <Section title="Service History & Activity Timeline">
            <div className="overflow-x-auto border border-[#e0e0e0]">
              <table className="min-w-[980px] w-full text-left text-sm">
                <thead className="bg-[#f4f4f4] text-xs font-black uppercase text-[#393939]">
                  <tr>{["date", "eventType", "department", "designation", "manager", "location", "status", "remarks"].map((key) => <th key={key} className="px-4 py-3"><button type="button" onClick={() => setSortKey(key)} className="inline-flex items-center gap-1 font-black">{key.replace(/([A-Z])/g, " $1")} {sort.key === key && (sort.direction === "asc" ? <ChevronUp size={13} /> : <ChevronDown size={13} />)}</button></th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#e0e0e0]">
                  {historyPage.map((item) => <tr key={item.id} className="hover:bg-[#f8fbff]"><td className="px-4 py-3 font-bold">{new Date(item.date).toLocaleDateString()}</td><td className="px-4 py-3 font-black">{item.eventType}</td><td className="px-4 py-3">{item.department}</td><td className="px-4 py-3">{item.designation}</td><td className="px-4 py-3">{item.manager}</td><td className="px-4 py-3">{item.location}</td><td className="px-4 py-3"><StatusPill value={item.status} /></td><td className="px-4 py-3">{item.remarks}</td></tr>)}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex items-center justify-end gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((value) => Math.max(value - 1, 1))} className="h-9 border border-[#8d8d8d] px-3 text-sm font-bold disabled:opacity-50">Prev</button><span className="text-sm font-bold">Page {page} of {totalPages}</span><button type="button" disabled={page === totalPages} onClick={() => setPage((value) => Math.min(value + 1, totalPages))} className="h-9 border border-[#8d8d8d] px-3 text-sm font-bold disabled:opacity-50">Next</button></div>
          </Section>

          <section className="grid gap-5 xl:grid-cols-3">
            <Section title="Attendance Summary">
              <div className="grid gap-3 sm:grid-cols-2"><InfoBox label="Present Days" value={card.presentDays} /><InfoBox label="Absent Days" value={card.absentDays} /><InfoBox label="Late Check-ins" value={card.lateCheckIns} /><InfoBox label="Early Check-outs" value={card.earlyCheckOuts} /><InfoBox label="Overtime" value={card.overtime} /><InfoBox label="Monthly Attendance Percentage" value={card.monthlyAttendance} /></div>
            </Section>
            <Section title="Leave Summary">
              <div className="grid gap-3 sm:grid-cols-2"><InfoBox label="Casual Leave" value={card.casualLeave} /><InfoBox label="Sick Leave" value={card.sickLeave} /><InfoBox label="Annual Leave" value={card.annualLeave} /><InfoBox label="Comp Off" value={card.compOff} /><InfoBox label="Used Leaves" value={card.usedLeaves} /><InfoBox label="Remaining Leaves" value={card.remainingLeaves} /></div>
            </Section>
            <Section title="Payroll Summary">
              <div className="grid gap-3 sm:grid-cols-2"><InfoBox label="Current CTC" value={card.currentCtc} /><InfoBox label="Basic Salary" value={card.basicSalary} /><InfoBox label="Allowances" value={card.allowances} /><InfoBox label="Deductions" value={card.deductions} /><InfoBox label="Net Salary" value={card.netSalary} /><InfoBox label="Last Salary Processed" value={card.lastSalaryProcessed} /></div>
            </Section>
          </section>

          <Section title="Documents Section" action={<button type="button" onClick={uploadDocument} className="inline-flex h-9 items-center gap-2 border border-[#0f62fe] bg-white px-3 text-sm font-black text-[#0f62fe]"><Upload size={15} /> Upload</button>}>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {filteredDocuments.map((document) => (
                <div key={document.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                  <div className="flex items-start justify-between gap-3"><div><p className="font-black">{document.documentType}</p><p className="text-xs font-semibold text-[#525252]">{document.fileName}</p></div><StatusPill value={document.status} /></div>
                  {document.expiryDate && <p className="mt-2 inline-flex items-center gap-1 text-xs font-black text-[#a2191f]"><AlertTriangle size={13} /> Expires {new Date(document.expiryDate).toLocaleDateString()}</p>}
                  <div className="mt-3 flex gap-2"><button type="button" onClick={() => setModal({ title: document.documentType, data: document })} className="grid h-8 w-8 place-items-center border border-[#0f62fe] bg-white text-[#0f62fe]" aria-label="View document"><Eye size={14} /></button><button type="button" onClick={() => exportCard("Document Download")} className="grid h-8 w-8 place-items-center border border-[#0f62fe] bg-white text-[#0f62fe]" aria-label="Download document"><Download size={14} /></button><button type="button" onClick={() => window.print()} className="grid h-8 w-8 place-items-center border border-[#8d8d8d] bg-white" aria-label="Print document"><Printer size={14} /></button></div>
                </div>
              ))}
            </div>
          </Section>

          <section className="grid gap-5 xl:grid-cols-2">
            <Section title="Assets Assigned">
              <div className="overflow-x-auto"><table className="min-w-[760px] w-full text-left text-sm"><thead className="bg-[#f4f4f4] text-xs font-black uppercase"><tr>{["Asset ID", "Asset Type", "Asset Name", "Serial Number", "Assigned Date", "Status", "Return Date"].map((item) => <th key={item} className="px-3 py-3">{item}</th>)}</tr></thead><tbody className="divide-y divide-[#e0e0e0]">{card.assets.map((asset) => <tr key={asset.id}><td className="px-3 py-3 font-black">{asset.assetCode}</td><td className="px-3 py-3">{asset.assetType}</td><td className="px-3 py-3">{asset.assetName}</td><td className="px-3 py-3">{asset.serialNumber}</td><td className="px-3 py-3">{new Date(asset.assignedDate).toLocaleDateString()}</td><td className="px-3 py-3"><StatusPill value={asset.status} /></td><td className="px-3 py-3">{asset.returnDate ? new Date(asset.returnDate).toLocaleDateString() : "N/A"}</td></tr>)}</tbody></table></div>
            </Section>
            <Section title="Training & Certification">
              <div className="overflow-x-auto"><table className="min-w-[640px] w-full text-left text-sm"><thead className="bg-[#f4f4f4] text-xs font-black uppercase"><tr>{["Training Name", "Provider", "Completion Date", "Certificate", "Status"].map((item) => <th key={item} className="px-3 py-3">{item}</th>)}</tr></thead><tbody className="divide-y divide-[#e0e0e0]">{card.trainings.map((training) => <tr key={training.id}><td className="px-3 py-3 font-black">{training.trainingName}</td><td className="px-3 py-3">{training.provider}</td><td className="px-3 py-3">{new Date(training.completionDate).toLocaleDateString()}</td><td className="px-3 py-3">{training.certificate}</td><td className="px-3 py-3"><StatusPill value={training.status} /></td></tr>)}</tbody></table></div>
            </Section>
          </section>

          <section className="grid gap-5 xl:grid-cols-3">
            <Section title="Requests & Approvals">
              <div className="space-y-3">{card.requests.map((request) => <div key={request.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><div className="flex items-center justify-between gap-2"><p className="font-black">{request.requestType}</p><StatusPill value={request.status} /></div><p className="mt-1 text-sm font-semibold text-[#525252]">{request.title} / {request.priority}</p></div>)}</div>
            </Section>
            <Section title="Performance Summary">
              <div className="grid gap-3"><InfoBox label="Latest Rating" value={card.latestRating} /><InfoBox label="Review Cycle" value={card.reviewCycle} /><InfoBox label="Goals Completed" value={card.goalsCompleted} /><InfoBox label="Manager Feedback" value={card.managerFeedback} /><InfoBox label="Appraisal Status" value={card.appraisalStatus} /></div>
            </Section>
            <Section title="Security & Signatures">
              <div className="grid gap-3 sm:grid-cols-2"><div className="grid h-28 place-items-center border border-[#e0e0e0] bg-[#f4f4f4]"><QrCode size={46} className="text-[#0f62fe]" /><p className="text-xs font-black">{card.qrCode}</p></div><div className="grid h-28 place-items-center border border-[#e0e0e0] bg-[#f4f4f4]"><Barcode size={58} className="text-[#161616]" /><p className="text-xs font-black">{card.barcode}</p></div><InfoBox label="Employee Signature" value={card.employeeSignature} /><InfoBox label="HR Signature" value={card.hrSignature} /></div>
            </Section>
          </section>

          <section className="grid gap-5 xl:grid-cols-3">
            <Section title="Complete Notification System">
              <div className="space-y-3">{card.notifications.map((notification) => <div key={notification.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><p className="font-black">{notification.title}</p><p className="text-sm font-semibold text-[#525252]">{notification.message}</p><p className="mt-1 inline-flex items-center gap-1 text-xs font-black text-[#0f62fe]"><Mail size={13} /> {notification.emailSent ? "Email sent" : "Email pending"}</p></div>)}</div>
            </Section>
            <Section title="Audit Log">
              <div className="space-y-3">{card.auditLogs.map((audit) => <div key={audit.id} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><p className="font-black">{audit.action}</p><p className="text-sm font-semibold text-[#525252]">{audit.actor} / {new Date(audit.createdAt).toLocaleString()}</p><p className="text-sm">{audit.notes}</p></div>)}</div>
            </Section>
            <Section title="Role Based Access">
              <div className="grid gap-3 text-sm font-bold">{["Employee: View own service card", "Manager: View team service cards", "HR: View and update all service cards", "Admin: Full access", "Super Admin: Full control"].map((item) => <div key={item} className="border border-[#e0e0e0] bg-[#f4f4f4] p-3"><ShieldCheck className="mr-2 inline text-[#24a148]" size={15} />{item}</div>)}</div>
            </Section>
          </section>

          {cards.length > 1 && (
            <Section title="Team Service Cards">
              <select value={selectedEmployeeId} onChange={(event) => loadCard(event.target.value)} className="h-10 border border-[#c6c6c6] bg-white px-3 text-sm font-bold" aria-label="Select employee service card">{cards.map((item) => <option key={item.employeeId} value={item.employeeId}>{item.employeeName} / {item.employeeId}</option>)}</select>
            </Section>
          )}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg border border-[#e0e0e0] bg-white">
            <div className="flex items-center justify-between border-b border-[#e0e0e0] p-4"><h2 className="text-lg font-black">{modal.title}</h2><button type="button" onClick={() => setModal(null)} className="grid h-9 w-9 place-items-center border border-[#8d8d8d] bg-white" aria-label="Close modal"><X size={18} /></button></div>
            <div className="p-4"><pre className="whitespace-pre-wrap break-words bg-[#f4f4f4] p-3 text-sm font-semibold">{JSON.stringify(modal.data, null, 2)}</pre></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyServiceCard;
