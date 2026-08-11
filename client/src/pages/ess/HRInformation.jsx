import {
  ArrowLeft,
  BriefcaseBusiness,
  Download,
  FileText,
  IdCard,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  UserRoundCheck
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const fallbackInfo = {
  fullName: "Deepak Kumar",
  employeeId: "EMP-1001",
  department: "Engineering",
  designation: "Senior Engineer",
  managerName: "Rahul Sharma",
  joiningDate: "Jan 12, 2025",
  employmentStatus: "Active",
  email: "deepak.kumar@alishbatech.com",
  phone: "+91 98765 43210",
  address: "Bengaluru, Karnataka, India",
  role: "Employee",
  workLocation: "Bengaluru Office"
};

const formatDate = (value) => {
  if (!value) return fallbackInfo.joiningDate;
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const InfoCard = ({ title, icon: Icon, children }) => (
  <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
    <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
      <Icon size={18} className="text-[#0f62fe]" />
      <h3 className="text-lg font-bold text-[#161616]">{title}</h3>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{children}</div>
  </section>
);

const Field = ({ label, value }) => (
  <div className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 text-sm font-bold text-[#161616]">{value || "-"}</p>
  </div>
);

const HRInformation = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [employee, setEmployee] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api.get("/employees")
      .then(({ data }) => {
        const matched = data.data.find((item) => item.email?.toLowerCase() === user?.email?.toLowerCase());
        setEmployee(matched || null);
      })
      .catch(() => setNotice("Showing saved profile information."));
  }, [user?.email]);

  const info = useMemo(() => {
    if (!employee) return { ...fallbackInfo, fullName: user?.name || fallbackInfo.fullName, email: user?.email || fallbackInfo.email, role: user?.role || fallbackInfo.role };
    return {
      fullName: `${employee.firstName} ${employee.lastName}`,
      employeeId: employee.employeeId,
      department: employee.department?.name || fallbackInfo.department,
      designation: employee.designation,
      managerName: fallbackInfo.managerName,
      joiningDate: formatDate(employee.joiningDate),
      employmentStatus: employee.status,
      email: employee.email,
      phone: employee.phone,
      address: fallbackInfo.address,
      role: user?.role || fallbackInfo.role,
      workLocation: fallbackInfo.workLocation
    };
  }, [employee, user]);

  const downloadInfo = () => {
    const blob = new Blob([JSON.stringify(info, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hr-information.json";
    link.click();
    URL.revokeObjectURL(url);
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
            <h2 className="text-2xl font-bold">View My HR Information</h2>
            <p className="mt-1 text-sm font-semibold text-[#525252]">Employee profile, job, contact, and personal document information.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="inline-flex h-10 items-center gap-2 rounded border border-[#0f62fe] bg-white px-4 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]">
              <Pencil size={16} />
              Edit Profile
            </button>
            <button onClick={downloadInfo} className="inline-flex h-10 items-center gap-2 rounded bg-[#0f62fe] px-4 text-sm font-bold text-white hover:bg-[#0043ce]">
              <Download size={16} />
              Download Information
            </button>
          </div>
        </div>
        {notice && <p className="mt-3 rounded border border-[#d0e2ff] bg-[#edf5ff] px-3 py-2 text-sm font-bold text-[#0f62fe]">{notice}</p>}
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <InfoCard title="Employee Profile Information" icon={UserRoundCheck}>
          <Field label="Full Name" value={info.fullName} />
          <Field label="Employee ID" value={info.employeeId} />
          <Field label="Department" value={info.department} />
          <Field label="Designation" value={info.designation} />
          <Field label="Manager Name" value={info.managerName} />
          <Field label="Joining Date" value={info.joiningDate} />
          <Field label="Employment Status" value={info.employmentStatus} />
        </InfoCard>

        <InfoCard title="Contact Information" icon={Mail}>
          <Field label="Email" value={info.email} />
          <Field label="Phone Number" value={info.phone} />
          <Field label="Address" value={info.address} />
          <Field label="Preferred Contact" value="Email" />
        </InfoCard>

        <InfoCard title="Job Information" icon={BriefcaseBusiness}>
          <Field label="Role" value={info.role} />
          <Field label="Department" value={info.department} />
          <Field label="Reporting Manager" value={info.managerName} />
          <Field label="Work Location" value={info.workLocation} />
        </InfoCard>

        <InfoCard title="Personal Documents" icon={FileText}>
          {[
            { label: "ID Proof", status: "Verified", icon: IdCard },
            { label: "Resume", status: "Available", icon: FileText },
            { label: "Certificates", status: "3 Uploaded", icon: ShieldCheck }
          ].map(({ label, status, icon: Icon }) => (
            <div key={label} className="flex items-center justify-between rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
              <div className="flex items-center gap-3">
                <Icon size={18} className="text-[#0f62fe]" />
                <div>
                  <p className="text-sm font-bold text-[#161616]">{label}</p>
                  <p className="text-xs font-semibold text-[#525252]">{status}</p>
                </div>
              </div>
              <button className="text-xs font-bold text-[#0f62fe]">View</button>
            </div>
          ))}
        </InfoCard>
      </div>
    </div>
  );
};

export default HRInformation;
