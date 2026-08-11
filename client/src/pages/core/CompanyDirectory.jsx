import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  UserRoundCheck,
  Users
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";

const fallbackEmployees = [
  {
    id: "EMP-1001",
    name: "Deepak Kumar",
    employeeId: "EMP-1001",
    department: "Engineering",
    designation: "Senior Engineer",
    email: "deepak.kumar@alishbatech.com",
    phone: "+91 98765 43210",
    location: "Bengaluru Office",
    manager: "Rahul Sharma",
    role: "Employee",
    address: "Bengaluru, Karnataka",
    teamMembers: ["Ayesha Khan", "Nora Patel", "R. Wilson"]
  },
  {
    id: "EMP-1002",
    name: "Ayesha Khan",
    employeeId: "EMP-1002",
    department: "Human Resources",
    designation: "HR Manager",
    email: "ayesha.khan@alishbatech.com",
    phone: "+91 99887 77665",
    location: "Hyderabad Office",
    manager: "Sarah Smith",
    role: "Manager",
    address: "Hyderabad, Telangana",
    teamMembers: ["M. Johnson", "Cara Stevens"]
  },
  {
    id: "EMP-1003",
    name: "Rahul Sharma",
    employeeId: "EMP-1003",
    department: "Engineering",
    designation: "Engineering Manager",
    email: "rahul.sharma@alishbatech.com",
    phone: "+91 91234 56789",
    location: "Bengaluru Office",
    manager: "CTO Office",
    role: "Manager",
    address: "Bengaluru, Karnataka",
    teamMembers: ["Deepak Kumar", "Ayesha Khan", "Nora Patel"]
  },
  {
    id: "EMP-1004",
    name: "Sarah Smith",
    employeeId: "EMP-1004",
    department: "Finance",
    designation: "Finance Lead",
    email: "sarah.smith@alishbatech.com",
    phone: "+91 90000 11223",
    location: "Mumbai Office",
    manager: "Finance Director",
    role: "Lead",
    address: "Mumbai, Maharashtra",
    teamMembers: ["M. Johnson", "R. Wilson"]
  }
];

const initials = (name) => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

const normalizeEmployee = (employee) => ({
  id: employee._id || employee.id || employee.employeeId,
  name: employee.name || `${employee.firstName || ""} ${employee.lastName || ""}`.trim(),
  employeeId: employee.employeeId || employee.id || "EMP-0000",
  department: employee.department?.name || employee.department || "General",
  designation: employee.designation || "Employee",
  email: employee.email || "employee@alishbatech.com",
  phone: employee.phone || "-",
  location: employee.location || "Corporate Office",
  manager: employee.manager || "Reporting Manager",
  role: employee.role || employee.designation || "Employee",
  address: employee.address || "Office location",
  teamMembers: employee.teamMembers || ["Team member details available in HRMS"]
});

const Field = ({ label, value }) => (
  <div className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
    <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{label}</p>
    <p className="mt-1 text-sm font-bold text-[#161616]">{value}</p>
  </div>
);

const CompanyDirectory = () => {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState(fallbackEmployees);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ department: "all", location: "all", role: "all" });
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api.get("/employees")
      .then(({ data }) => {
        if (data.data?.length) setEmployees(data.data.map(normalizeEmployee));
      })
      .catch(() => setNotice("Showing company directory sample data."));
  }, []);

  const options = useMemo(() => ({
    departments: [...new Set(employees.map((employee) => employee.department))],
    locations: [...new Set(employees.map((employee) => employee.location))],
    roles: [...new Set(employees.map((employee) => employee.role))]
  }), [employees]);

  const filteredEmployees = useMemo(() => {
    const search = query.toLowerCase();
    return employees.filter((employee) => {
      const matchesSearch = [employee.name, employee.employeeId, employee.department, employee.designation]
        .some((value) => String(value).toLowerCase().includes(search));
      const matchesDepartment = filters.department === "all" || employee.department === filters.department;
      const matchesLocation = filters.location === "all" || employee.location === filters.location;
      const matchesRole = filters.role === "all" || employee.role === filters.role;
      return matchesSearch && matchesDepartment && matchesLocation && matchesRole;
    });
  }, [employees, filters, query]);

  const contactEmployee = (employee) => {
    window.location.href = `mailto:${employee.email}`;
  };

  return (
    <div className="min-h-[calc(100vh-160px)] space-y-5 bg-[#f4f4f4] p-4 text-[#161616] lg:p-6">
      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <button
          type="button"
          onClick={() => navigate("/hr-dashboard")}
          className="mb-3 inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]"
        >
          <ArrowLeft size={16} />
          Back to Employee Self Service
        </button>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Company Directory</h2>
            <p className="mt-1 text-sm font-semibold text-[#525252]">Search employees by name, employee ID, department, or designation.</p>
          </div>
          <div className="grid w-full gap-2 md:grid-cols-4 xl:max-w-4xl">
            <label className="flex h-10 items-center gap-2 rounded border border-[#e0e0e0] bg-white px-3 md:col-span-2">
              <Search size={16} className="text-[#525252]" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder="Search employee directory..." />
            </label>
            <select value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm">
              <option value="all">All Departments</option>
              {options.departments.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select value={filters.location} onChange={(event) => setFilters((current) => ({ ...current, location: event.target.value }))} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm">
              <option value="all">All Locations</option>
              {options.locations.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <select value={filters.role} onChange={(event) => setFilters((current) => ({ ...current, role: event.target.value }))} className="h-10 rounded border border-[#e0e0e0] px-3 text-sm md:col-span-2 xl:col-span-1">
              <option value="all">All Roles</option>
              {options.roles.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        </div>
        {notice && <p className="mt-3 rounded border border-[#d0e2ff] bg-[#edf5ff] px-3 py-2 text-sm font-bold text-[#0f62fe]">{notice}</p>}
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredEmployees.map((employee) => (
          <article key={employee.id} className="rounded-lg border border-[#e0e0e0] bg-white p-4 transition hover:border-[#0f62fe] hover:bg-[#f8fbff]">
            <div className="flex items-start gap-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#edf5ff] text-base font-bold text-[#0f62fe]">
                {initials(employee.name)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-base font-bold">{employee.name}</p>
                <p className="text-xs font-bold text-[#525252]">{employee.employeeId}</p>
                <p className="mt-1 text-sm font-semibold text-[#393939]">{employee.designation}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-2 text-sm">
              <p className="flex items-center gap-2 font-semibold text-[#525252]"><Building2 size={15} className="text-[#0f62fe]" />{employee.department}</p>
              <p className="flex items-center gap-2 font-semibold text-[#525252]"><Mail size={15} className="text-[#0f62fe]" />{employee.email}</p>
              <p className="flex items-center gap-2 font-semibold text-[#525252]"><Phone size={15} className="text-[#0f62fe]" />{employee.phone}</p>
              <p className="flex items-center gap-2 font-semibold text-[#525252]"><MapPin size={15} className="text-[#0f62fe]" />{employee.location}</p>
              <p className="flex items-center gap-2 font-semibold text-[#525252]"><Users size={15} className="text-[#0f62fe]" />Manager: {employee.manager}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setSelected(employee)} className="inline-flex h-9 items-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-xs font-bold text-[#0f62fe] hover:bg-[#edf5ff]">
                <Eye size={15} />
                View Profile
              </button>
              <button onClick={() => contactEmployee(employee)} className="inline-flex h-9 items-center gap-2 rounded bg-[#0f62fe] px-3 text-xs font-bold text-white hover:bg-[#0043ce]">
                <Send size={15} />
                Contact Employee
              </button>
            </div>
          </article>
        ))}
      </section>

      {filteredEmployees.length === 0 && (
        <section className="rounded-lg border border-[#e0e0e0] bg-white p-8 text-center font-bold text-[#525252]">
          No employees found.
        </section>
      )}

      {selected && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4">
          <section className="max-h-[90vh] w-full max-w-4xl overflow-auto rounded-lg border border-[#e0e0e0] bg-white p-5">
            <div className="flex flex-col gap-3 border-b border-[#e0e0e0] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-[#edf5ff] text-base font-bold text-[#0f62fe]">{initials(selected.name)}</div>
                <div>
                  <h3 className="text-xl font-bold">{selected.name}</h3>
                  <p className="text-sm font-semibold text-[#525252]">{selected.designation} · {selected.employeeId}</p>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="h-9 rounded border border-[#e0e0e0] px-3 text-sm font-bold text-[#525252] hover:bg-[#f4f4f4]">Close</button>
            </div>

            <div className="mt-5 grid gap-5 xl:grid-cols-2">
              <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
                  <UserRoundCheck size={18} className="text-[#0f62fe]" />
                  <h4 className="text-lg font-bold">Personal Information</h4>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Full Name" value={selected.name} />
                  <Field label="Employee ID" value={selected.employeeId} />
                  <Field label="Address" value={selected.address} />
                  <Field label="Role" value={selected.role} />
                </div>
              </section>

              <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
                  <BriefcaseBusiness size={18} className="text-[#0f62fe]" />
                  <h4 className="text-lg font-bold">Job Information</h4>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Department" value={selected.department} />
                  <Field label="Designation" value={selected.designation} />
                  <Field label="Reporting Manager" value={selected.manager} />
                  <Field label="Work Location" value={selected.location} />
                </div>
              </section>

              <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
                  <Mail size={18} className="text-[#0f62fe]" />
                  <h4 className="text-lg font-bold">Contact Details</h4>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Email" value={selected.email} />
                  <Field label="Contact Number" value={selected.phone} />
                </div>
              </section>

              <section className="rounded-lg border border-[#e0e0e0] bg-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e0e0e0] pb-3">
                  <Users size={18} className="text-[#0f62fe]" />
                  <h4 className="text-lg font-bold">Team Members</h4>
                </div>
                <div className="mt-4 grid gap-2">
                  {selected.teamMembers.map((member) => (
                    <div key={member} className="rounded border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-2 text-sm font-bold text-[#161616]">{member}</div>
                  ))}
                </div>
              </section>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default CompanyDirectory;
