import { Building2, CheckCircle2, Download, Eye, FileText, Image, Loader2, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const contactTypes = ["HR Contact", "Payroll Contact", "Finance Contact", "Admin Contact", "IT Contact", "Emergency Contact"];
const documentTypes = ["Registration Certificate", "GST Certificate", "PAN Card", "TAN Certificate", "PF Certificate", "ESI Certificate", "Company Policy Document", "HR Policy", "Leave Policy", "Payroll Policy", "Offer Letter Template", "Appointment Letter Template"];

const CompanyProfile = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [summary, setSummary] = useState({});
  const [data, setData] = useState({ profile: {}, branding: {}, legal: {}, policy: {}, contacts: [], documents: [], history: [], approvals: [], notifications: [] });
  const [filters, setFilters] = useState({ search: "", documentType: "", contactType: "", status: "", dateRange: "" });
  const [contactDraft, setContactDraft] = useState(null);
  const [documentDraft, setDocumentDraft] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  const notify = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2200);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [dashboard, profile] = await Promise.all([
        api.get("/settings/company-profile/dashboard"),
        api.get("/settings/company-profile")
      ]);
      setSummary(dashboard.data.data || {});
      setData(profile.data.data || {});
      setLogoPreview(profile.data.data?.branding?.logoUrl || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const filteredContacts = useMemo(() => applyFilters(data.contacts || [], filters), [data.contacts, filters]);
  const filteredDocuments = useMemo(() => applyFilters(data.documents || [], filters), [data.documents, filters]);

  const updateBlock = (block, key, value) => setData((state) => ({ ...state, [block]: { ...state[block], [key]: value } }));

  const saveProfile = async () => {
    try {
      const response = await api.put("/settings/company-profile", { profile: data.profile, branding: data.branding, legal: data.legal, policy: data.policy });
      setData((state) => ({ ...state, ...response.data.data }));
      notify("Company Profile Updated");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const handleLogo = async (file) => {
    if (!file) return;
    const preview = URL.createObjectURL(file);
    setLogoPreview(preview);
    updateBlock("branding", "logoUrl", preview);
    try {
      await api.post("/settings/company-profile/logo", { fileName: file.name, logoUrl: preview });
      notify("Logo Changed");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const removeLogo = async () => {
    try {
      await api.delete("/settings/company-profile/logo");
      setLogoPreview("");
      updateBlock("branding", "logoUrl", "");
      notify("Logo removed");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const saveContact = async () => {
    try {
      if (contactDraft.id) await api.put(`/settings/company-profile/contacts/${contactDraft.id}`, contactDraft);
      else await api.post("/settings/company-profile/contacts", contactDraft);
      notify(contactDraft.id ? "Contact updated" : "Contact added");
      setContactDraft(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteContact = async (row) => {
    try {
      await api.delete(`/settings/company-profile/contacts/${row.id}`);
      notify("Contact deleted");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const saveDocument = async () => {
    try {
      await api.post("/settings/company-profile/documents", documentDraft);
      notify("Document Uploaded");
      setDocumentDraft(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteDocument = async (row) => {
    try {
      await api.delete(`/settings/company-profile/documents/${row.id}`);
      notify("Document Deleted");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  const updateApproval = async (row, action) => {
    try {
      await api.post(`/settings/company-profile/${row.id}/${action}`);
      notify(action === "approve" ? "Update Approved" : "Update Rejected");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setConfirm(null);
    }
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onSave={() => setConfirm({ title: "Save company profile updates?", action: saveProfile })} />
        <Summary summary={summary} />
        <Filters filters={filters} setFilters={setFilters} />
        <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
          <div className="space-y-4">
            <FormSection title="Company Basic Details" fields={basicFields} data={data.profile} onChange={(key, value) => updateBlock("profile", key, value)} />
            <BrandingSection data={data.branding} logoPreview={logoPreview} onChange={(key, value) => updateBlock("branding", key, value)} onLogo={handleLogo} onRemove={() => setConfirm({ title: "Remove company logo?", action: removeLogo })} />
            <FormSection title="Legal & Registration Details" fields={legalFields} data={data.legal} onChange={(key, value) => updateBlock("legal", key, value)} />
            <PolicySection data={data.policy} onChange={(key, value) => updateBlock("policy", key, value)} />
          </div>
          <div className="space-y-4">
            <Preview data={data} logoPreview={logoPreview} summary={summary} />
            <Notifications rows={data.notifications || []} />
            <AccessPanel />
          </div>
        </div>
        <ContactsTable rows={filteredContacts} onAdd={() => setContactDraft({ name: "", designation: "", department: "", email: "", phone: "", contactType: "HR Contact", status: "Active" })} onEdit={setContactDraft} onDelete={(row) => setConfirm({ title: "Delete contact?", action: () => deleteContact(row) })} />
        <DocumentsTable rows={filteredDocuments} onAdd={() => setDocumentDraft({ documentType: "Registration Certificate", fileName: "", fileUrl: "", fileSize: "0 KB" })} onDelete={(row) => setConfirm({ title: "Delete document?", action: () => deleteDocument(row) })} notify={notify} />
        <ApprovalWorkflow rows={data.approvals || []} onApprove={(row) => setConfirm({ title: "Approve company update?", action: () => updateApproval(row, "approve") })} onReject={(row) => setConfirm({ title: "Reject company update?", action: () => updateApproval(row, "reject") })} />
        <AuditLog rows={data.history || []} />
      </div>
      {contactDraft && <ContactModal draft={contactDraft} setDraft={setContactDraft} onClose={() => setContactDraft(null)} onSave={saveContact} />}
      {documentDraft && <DocumentModal draft={documentDraft} setDraft={setDocumentDraft} onClose={() => setDocumentDraft(null)} onSave={saveDocument} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this company profile action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const Header = ({ onSave }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Administration</p><h1 className="mt-1 text-2xl font-black">Company Profile</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage company details, logo, contact information, legal details, branding, HR policies, and organization settings.</p></div><button className="btn-primary" onClick={onSave}><Save size={16} /> Save Updates</button></div></section>;

const Summary = ({ summary }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Company Status", summary.companyStatus], ["Total Branches", summary.totalBranches], ["Total Employees", summary.totalEmployees], ["Active Departments", summary.activeDepartments], ["Profile Completion", summary.profileCompletion], ["Pending Updates", summary.pendingUpdates], ["Documents Uploaded", summary.documentsUploaded], ["Last Updated", summary.lastUpdated]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;

const Filters = ({ filters, setFilters }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-5"><input className={inputClass} placeholder="Search" value={filters.search} onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))} /><select className={inputClass} value={filters.documentType} onChange={(e) => setFilters((f) => ({ ...f, documentType: e.target.value }))}><option value="">Document Type</option>{documentTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.contactType} onChange={(e) => setFilters((f) => ({ ...f, contactType: e.target.value }))}><option value="">Contact Type</option>{contactTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}><option value="">Status</option><option>Active</option><option>Inactive</option><option>Available</option><option>Pending</option></select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value }))} /></div></section>;

const FormSection = ({ title, fields, data, onChange }) => <section className="carbon-panel"><h2 className="carbon-title">{title}</h2><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{fields.map((field) => <label className={field.full ? "md:col-span-2 xl:col-span-3" : ""} key={field.key}><span className="mb-1 block text-xs font-bold uppercase text-slate-500">{field.label}</span><input className={inputClass} value={data?.[field.key] || ""} onChange={(e) => onChange(field.key, e.target.value)} /></label>)}</div></section>;

const BrandingSection = ({ data, logoPreview, onChange, onLogo, onRemove }) => <section className="carbon-panel"><div className="flex items-center justify-between gap-3"><h2 className="carbon-title">Company Branding</h2><button className="btn-soft" onClick={() => onChange("footerText", data.footerText || "AlishbaTech HRMS")}>Save Branding</button></div><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3"><div className="border border-slate-200 bg-white p-3"><div className="grid h-24 place-items-center border border-dashed border-slate-300 bg-slate-50">{logoPreview ? <img className="max-h-20 max-w-full object-contain" src={logoPreview} alt="Company logo preview" /> : <Image className="text-slate-400" size={34} />}</div><div className="mt-3 flex flex-wrap gap-2"><label className="btn-soft cursor-pointer"><Upload size={16} /> Upload Logo<input className="hidden" type="file" accept=".png,.jpg,.jpeg" onChange={(e) => onLogo(e.target.files?.[0])} /></label><button className="btn-soft" onClick={() => window.open(logoPreview || data.logoUrl || "", "_blank")}><Eye size={16} /> Preview Logo</button><button className="btn-soft" onClick={onRemove}><Trash2 size={16} /> Remove Logo</button></div></div>{brandingFields.map((field) => <label key={field.key}><span className="mb-1 block text-xs font-bold uppercase text-slate-500">{field.label}</span><input className={inputClass} type={field.type || "text"} value={data?.[field.key] || ""} onChange={(e) => onChange(field.key, e.target.value)} /></label>)}</div></section>;

const PolicySection = ({ data, onChange }) => <section className="carbon-panel"><h2 className="carbon-title">Company Policy Settings</h2><div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{policyFields.map((field) => <label key={field.key}><span className="mb-1 block text-xs font-bold uppercase text-slate-500">{field.label}</span><input className={inputClass} value={data?.[field.key] || ""} onChange={(e) => onChange(field.key, e.target.value)} /></label>)}</div></section>;

const Preview = ({ data, logoPreview, summary }) => <section className="carbon-panel"><h2 className="carbon-title">Company Profile Preview</h2><div className="mt-3 border border-slate-200 bg-white p-4 text-sm"><div className="flex items-center gap-3">{logoPreview ? <img className="h-14 w-14 object-contain" src={logoPreview} alt="Company logo" /> : <Building2 className="text-[#0f62fe]" size={42} />}<div><h3 className="text-lg font-black">{data.profile?.companyName}</h3><p className="font-semibold text-slate-500">{data.branding?.companyTagline}</p></div></div><div className="mt-4 grid gap-2"><p>{data.profile?.companyAddress}, {data.profile?.city}, {data.profile?.state}</p><p>{data.profile?.companyEmail} | {data.profile?.companyPhone}</p><p>{data.profile?.website}</p><p>GST: {data.legal?.gstNumber} | PAN: {data.legal?.panNumber}</p><p>Branches: {summary.totalBranches} | Employees: {summary.totalEmployees}</p></div></div></section>;

const ContactsTable = ({ rows, onAdd, onEdit, onDelete }) => <section className="carbon-panel overflow-hidden"><div className="flex items-center justify-between gap-2"><h2 className="carbon-title">Contact Persons</h2><button className="btn-primary" onClick={onAdd}>Add Contact</button></div><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Contact Person Name", "Designation", "Department", "Email", "Phone", "Contact Type", "Status", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.name}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.email}</td><td className="px-3 py-3">{row.phone}</td><td className="px-3 py-3">{row.contactType}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onEdit(row)}>Edit</button><button className="btn-soft px-2" onClick={() => onDelete(row)}>Delete</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="8">No contacts found</td></tr>}</tbody></table></div></section>;

const DocumentsTable = ({ rows, onAdd, onDelete, notify }) => <section className="carbon-panel overflow-hidden"><div className="flex items-center justify-between gap-2"><h2 className="carbon-title">Company Documents</h2><button className="btn-primary" onClick={onAdd}><Upload size={16} /> Upload</button></div><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Document Type", "File Name", "File Size", "Status", "Uploaded By", "Uploaded Date", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.documentType}</td><td className="px-3 py-3">{row.fileName}</td><td className="px-3 py-3">{row.fileSize}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.uploadedBy}</td><td className="px-3 py-3">{row.uploadedDate}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => notify("Document preview opened")}><Eye size={14} /> View</button><button className="btn-soft px-2" onClick={() => notify("Download started")}><Download size={14} /> Download</button><button className="btn-soft px-2" onClick={onAdd}>Replace</button><button className="btn-soft px-2" onClick={() => onDelete(row)}><Trash2 size={14} /> Delete</button></div></td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="7">No documents found</td></tr>}</tbody></table></div></section>;

const ApprovalWorkflow = ({ rows, onApprove, onReject }) => <section className="carbon-panel"><h2 className="carbon-title">Edit / Approval Workflow</h2><div className="mt-3 grid gap-3 md:grid-cols-4">{["Admin Edit", "Super Admin Review", "Approved / Rejected", "Profile Updated"].map((item) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={item}><CheckCircle2 className="mb-2 text-[#0f62fe]" size={18} />{item}</div>)}</div><div className="mt-3 grid gap-2">{rows.map((row) => <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-200 bg-white p-3 text-sm" key={row.id}><span className="font-bold">{row.title}</span><span>{row.requestedBy}</span><span>{row.status}</span><div className="flex gap-2"><button className="btn-soft" onClick={() => onApprove(row)}>Approve</button><button className="btn-soft" onClick={() => onReject(row)}>Reject</button></div></div>)}</div></section>;

const AuditLog = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Change History / Audit Log</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Field Changed", "Old Value", "New Value", "Changed By", "Changed Date", "Approval Status", "IP Address", "Device"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.fieldChanged}</td><td className="px-3 py-3">{row.oldValue}</td><td className="px-3 py-3">{row.newValue}</td><td className="px-3 py-3">{row.changedBy}</td><td className="px-3 py-3">{row.changedDate || row.createdAt}</td><td className="px-3 py-3 font-bold">{row.approvalStatus}</td><td className="px-3 py-3">{row.ipAddress}</td><td className="px-3 py-3">{row.device}</td></tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan="8">No audit history found</td></tr>}</tbody></table></div></section>;

const Notifications = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 grid gap-2">{rows.map((row) => <div className="border border-slate-200 bg-white p-3 text-sm font-bold" key={row}>{row}</div>)}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access</h2><div className="mt-3 grid gap-2 text-sm font-bold">{["Employee: View limited company profile only", "HR: View company profile and policies", "Payroll: View payroll/legal details if allowed", "Admin: Edit company profile", "Super Admin: Full control and approval"].map((row) => <div className="border border-slate-200 bg-white p-3" key={row}>{row}</div>)}</div></section>;

const ContactModal = ({ draft, setDraft, onClose, onSave }) => <Modal title={draft.id ? "Edit Contact" : "Add Contact"} onClose={onClose}><div className="grid gap-3 md:grid-cols-2">{["name", "designation", "department", "email", "phone"].map((key) => <input className={inputClass} key={key} placeholder={labelize(key)} value={draft[key] || ""} onChange={(e) => setDraft((row) => ({ ...row, [key]: e.target.value }))} />)}<select className={inputClass} value={draft.contactType} onChange={(e) => setDraft((row) => ({ ...row, contactType: e.target.value }))}>{contactTypes.map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={draft.status} onChange={(e) => setDraft((row) => ({ ...row, status: e.target.value }))}><option>Active</option><option>Inactive</option></select></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSave}>Save Contact</button></div></Modal>;

const DocumentModal = ({ draft, setDraft, onClose, onSave }) => <Modal title="Upload Document" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><select className={inputClass} value={draft.documentType} onChange={(e) => setDraft((row) => ({ ...row, documentType: e.target.value }))}>{documentTypes.map((item) => <option key={item}>{item}</option>)}</select><input className={inputClass} placeholder="File Name" value={draft.fileName} onChange={(e) => setDraft((row) => ({ ...row, fileName: e.target.value }))} /><label className="btn-soft cursor-pointer md:col-span-2"><FileText size={16} /> Choose File<input className="hidden" type="file" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" onChange={(e) => { const file = e.target.files?.[0]; if (file) setDraft((row) => ({ ...row, fileName: file.name, fileSize: `${Math.ceil(file.size / 1024)} KB`, fileUrl: URL.createObjectURL(file) })); }} /></label></div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={onSave}>Upload</button></div></Modal>;

const applyFilters = (rows, filters) => rows.filter((row) => {
  const search = filters.search.toLowerCase();
  return (!search || JSON.stringify(row).toLowerCase().includes(search))
    && (!filters.documentType || row.documentType === filters.documentType)
    && (!filters.contactType || row.contactType === filters.contactType)
    && (!filters.status || row.status === filters.status);
});

const labelize = (key) => key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
const basicFields = ["companyName", "legalName", "companyCode", "industryType", "companyType", "foundedYear", "website", "companyEmail", "companyPhone", "alternatePhone", "companyAddress", "city", "state", "country", "pinCode"].map((key) => ({ key, label: labelize(key), full: key === "companyAddress" }));
const brandingFields = [{ key: "faviconUrl", label: "Favicon Upload" }, { key: "letterheadLogoUrl", label: "Letterhead Logo" }, { key: "primaryColor", label: "Primary Color", type: "color" }, { key: "secondaryColor", label: "Secondary Color", type: "color" }, { key: "companyTagline", label: "Company Tagline" }, { key: "footerText", label: "Footer Text" }];
const legalFields = ["cinNumber", "gstNumber", "panNumber", "tanNumber", "pfRegistrationNumber", "esiRegistrationNumber", "professionalTaxNumber", "shopsEstablishmentNumber", "msmeNumber", "registrationCertificateUrl"].map((key) => ({ key, label: labelize(key) }));
const policyFields = ["workingDays", "workingHours", "weeklyOff", "leaveYearStart", "payrollCycle", "attendancePolicy", "noticePeriodPolicy", "probationPeriod", "holidayCalendar", "timezone", "currency", "dateFormat"].map((key) => ({ key, label: labelize(key) }));

export default CompanyProfile;
