import { Loader2, RotateCcw, Save, Upload, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const initialForm = {
  firstName: "",
  lastName: "",
  employeeId: "",
  email: "",
  phone: "",
  department: "",
  designation: "",
  reportingManager: "",
  employmentType: "Full Time",
  joiningDate: new Date().toISOString().slice(0, 10),
  workLocation: "Head Office",
  role: "employee",
  status: "active",
  address: "",
  emergencyContact: "",
  bankDetails: "",
  documents: [],
  profilePhoto: "",
};

const AddEmployee = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 2400);
  };

  const loadEmployees = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/employees");
      setEmployees(response.data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadEmployees(); }, []);

  const departmentOptions = useMemo(() => [...new Set(employees.map((row) => row.department?.name).filter(Boolean))], [employees]);
  const managerOptions = useMemo(() => employees.map((row) => `${row.firstName} ${row.lastName}`).filter(Boolean), [employees]);

  const update = (key, value) => {
    setForm((row) => ({ ...row, [key]: value }));
    setErrors((row) => ({ ...row, [key]: "" }));
  };

  const validate = () => {
    const next = {};
    ["firstName", "lastName", "employeeId", "email", "phone", "department", "designation", "joiningDate"].forEach((key) => {
      if (!String(form[key] || "").trim()) next[key] = `${labelize(key)} is required`;
    });
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email";
    if (form.phone && !/^[0-9+\-\s()]{7,15}$/.test(form.phone)) next.phone = "Enter a valid phone number";
    if (employees.some((row) => row.employeeId?.toLowerCase() === form.employeeId.toLowerCase())) next.employeeId = "Employee ID already exists";
    if (employees.some((row) => row.email?.toLowerCase() === form.email.toLowerCase())) next.email = "Email already exists";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const saveEmployee = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const response = await api.post("/employees", { ...form, salary: 0, createdBy: "HR" });
      notify("Employee created successfully");
      window.setTimeout(() => navigate("/employees", { state: { createdEmployeeId: response.data.data.id } }), 700);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
      setConfirm(null);
    }
  };

  const saveDraft = () => {
    localStorage.setItem("hrms-add-employee-draft", JSON.stringify(form));
    notify("Employee draft saved");
  };

  const reset = () => {
    setForm(initialForm);
    setErrors({});
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadEmployees}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">People</p><h1 className="mt-1 text-2xl font-black">Add Employee</h1><p className="mt-1 text-sm font-semibold text-slate-600">Create employee records with profile, reporting, contact, bank, and document details.</p></div>
            <div className="flex flex-wrap gap-2"><button className="btn-soft" onClick={saveDraft}>Save Draft</button><button className="btn-soft" onClick={() => navigate("/employees")}><X size={16} /> Cancel</button><button className="btn-soft" onClick={reset}><RotateCcw size={16} /> Reset</button><button className="btn-primary" disabled={saving} onClick={() => setConfirm({ title: "Save employee?", action: saveEmployee })}>{saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Save Employee</button></div>
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Add Employee Form</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Field label="First Name" error={errors.firstName}><input className={inputClass} value={form.firstName} onChange={(e) => update("firstName", e.target.value)} /></Field>
            <Field label="Last Name" error={errors.lastName}><input className={inputClass} value={form.lastName} onChange={(e) => update("lastName", e.target.value)} /></Field>
            <Field label="Employee ID" error={errors.employeeId}><input className={inputClass} value={form.employeeId} onChange={(e) => update("employeeId", e.target.value)} /></Field>
            <Field label="Email" error={errors.email}><input className={inputClass} value={form.email} onChange={(e) => update("email", e.target.value)} /></Field>
            <Field label="Phone" error={errors.phone}><input className={inputClass} value={form.phone} onChange={(e) => update("phone", e.target.value)} /></Field>
            <Field label="Department" error={errors.department}><input className={inputClass} list="departments" value={form.department} onChange={(e) => update("department", e.target.value)} /><datalist id="departments">{departmentOptions.map((item) => <option key={item}>{item}</option>)}</datalist></Field>
            <Field label="Designation" error={errors.designation}><input className={inputClass} value={form.designation} onChange={(e) => update("designation", e.target.value)} /></Field>
            <Field label="Reporting Manager"><input className={inputClass} list="managers" value={form.reportingManager} onChange={(e) => update("reportingManager", e.target.value)} /><datalist id="managers">{managerOptions.map((item) => <option key={item}>{item}</option>)}</datalist></Field>
            <Field label="Employment Type"><select className={inputClass} value={form.employmentType} onChange={(e) => update("employmentType", e.target.value)}>{["Full Time", "Part Time", "Contract", "Internship", "Consultant"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Joining Date" error={errors.joiningDate}><input className={inputClass} type="date" value={form.joiningDate} onChange={(e) => update("joiningDate", e.target.value)} /></Field>
            <Field label="Work Location"><input className={inputClass} value={form.workLocation} onChange={(e) => update("workLocation", e.target.value)} /></Field>
            <Field label="Role"><select className={inputClass} value={form.role} onChange={(e) => update("role", e.target.value)}>{["employee", "manager", "hr", "recruiter", "payroll", "finance", "admin"].map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field label="Status"><select className={inputClass} value={form.status} onChange={(e) => update("status", e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
          </div>
        </section>

        <section className="carbon-panel">
          <h2 className="carbon-title">Optional Details</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <Field label="Address"><textarea className={inputClass} value={form.address} onChange={(e) => update("address", e.target.value)} /></Field>
            <Field label="Emergency Contact"><input className={inputClass} value={form.emergencyContact} onChange={(e) => update("emergencyContact", e.target.value)} /></Field>
            <Field label="Bank Details"><input className={inputClass} value={form.bankDetails} onChange={(e) => update("bankDetails", e.target.value)} /></Field>
            <Field label="Profile Photo Upload"><label className="btn-soft cursor-pointer"><Upload size={16} /> Choose Photo<input className="hidden" type="file" accept=".png,.jpg,.jpeg" onChange={(e) => update("profilePhoto", e.target.files?.[0]?.name || "")} /></label>{form.profilePhoto && <p className="mt-2 text-sm font-bold text-slate-600">{form.profilePhoto}</p>}</Field>
            <Field label="Documents Upload"><label className="btn-soft cursor-pointer"><Upload size={16} /> Choose Documents<input className="hidden" type="file" multiple onChange={(e) => update("documents", Array.from(e.target.files || []).map((file) => file.name))} /></label>{form.documents.length > 0 && <p className="mt-2 text-sm font-bold text-slate-600">{form.documents.join(", ")}</p>}</Field>
          </div>
        </section>
      </div>
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this employee action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Field = ({ label, error, children }) => <label><span className="mb-1 block text-xs font-bold uppercase text-slate-500">{label}</span>{children}{error && <p className="mt-1 text-xs font-bold text-red-700">{error}</p>}</label>;
const labelize = (key) => key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());

export default AddEmployee;
