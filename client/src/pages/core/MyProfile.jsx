import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import {
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  FileDown,
  FileText,
  History,
  Loader2,
  Printer,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const tabs = [
  "Personal Details",
  "Job Details",
  "Contact Details",
  "Bank Details",
  "Documents",
  "Education",
  "Experience",
  "Family Details",
  "Skills",
  "Change Requests",
  "Activity History",
];

const emptyProfile = {
  profile: { personalInfo: {}, addresses: [], bankDetail: {}, documents: [], education: [], experience: [], family: [], skills: [], requests: [], history: [] },
};

const fieldClass = "input min-h-[40px]";
const labelClass = "text-xs font-bold uppercase tracking-wide text-slate-500";

const formatDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");
const toText = (value) => (value === null || value === undefined || value === "" ? "Not updated" : value);

const validators = {
  email: (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  phone: (value) => !value || /^[6-9]\d{9}$/.test(String(value).replace(/\D/g, "")),
  aadhaar: (value) => !value || /^\d{12}$/.test(String(value).replace(/\s/g, "")),
  pan: (value) => !value || /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(String(value).toUpperCase()),
  ifsc: (value) => !value || /^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(value).toUpperCase()),
};

const InfoField = ({ label, value }) => (
  <div className="border border-slate-200 bg-white p-3">
    <p className={labelClass}>{label}</p>
    <p className="mt-1 min-h-[22px] text-sm font-semibold text-slate-800">{toText(value)}</p>
  </div>
);

const TextInput = ({ label, value, onChange, error, type = "text" }) => (
  <label className="block">
    <span className={labelClass}>{label}</span>
    <input className={`${fieldClass} mt-1 ${error ? "border-red-500" : ""}`} type={type} value={value || ""} onChange={(event) => onChange(event.target.value)} />
    {error && <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}
  </label>
);

const StatusPill = ({ status }) => {
  const styles = {
    Verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Pending: "bg-amber-50 text-amber-700 border-amber-200",
    Rejected: "bg-red-50 text-red-700 border-red-200",
    Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
    "Manager Review": "bg-blue-50 text-blue-700 border-blue-200",
    "HR Verification": "bg-indigo-50 text-indigo-700 border-indigo-200",
  };
  return <span className={`inline-flex border px-2 py-1 text-xs font-bold ${styles[status] || "bg-slate-50 text-slate-700 border-slate-200"}`}>{status || "Pending"}</span>;
};

const makeEditable = (data) => {
  const current = data.profile?.addresses?.find((item) => item.type === "Current") || { type: "Current" };
  const permanent = data.profile?.addresses?.find((item) => item.type === "Permanent") || { type: "Permanent" };
  return {
    section: "Profile",
    profile: {
      grade: data.profile?.grade || "",
      employmentType: data.profile?.employmentType || "",
      probationStatus: data.profile?.probationStatus || "",
      confirmationDate: formatDate(data.profile?.confirmationDate),
      workLocation: data.profile?.workLocation || "",
      shift: data.profile?.shift || "",
      reportingManager: data.profile?.reportingManager || "",
      hrManager: data.profile?.hrManager || "",
    },
    personalInfo: {
      ...data.profile?.personalInfo,
      fullName: data.profile?.personalInfo?.fullName || data.fullName || "",
      dateOfBirth: formatDate(data.profile?.personalInfo?.dateOfBirth),
    },
    addresses: [current, permanent],
    bankDetail: data.profile?.bankDetail || {},
    family: data.profile?.family?.length ? data.profile.family : [{}],
    skills: data.profile?.skills?.length ? data.profile.skills : [{}],
    documents: data.profile?.documents || [],
  };
};

const SectionGrid = ({ children }) => <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>;

const MyProfile = () => {
  const [profile, setProfile] = useState(emptyProfile);
  const [draft, setDraft] = useState(null);
  const [activeTab, setActiveTab] = useState(tabs[0]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [documentForm, setDocumentForm] = useState({ documentType: "Aadhaar", documentNumber: "" });
  const [tableSearch, setTableSearch] = useState("");
  const [sortDirection, setSortDirection] = useState("desc");
  const [historyPage, setHistoryPage] = useState(1);
  const profileRef = useRef(null);

  const isEditing = Boolean(draft);
  const data = draft || makeEditable(profile);
  const personal = data.personalInfo || {};
  const bank = data.bankDetail || {};
  const currentAddress = data.addresses?.find((item) => item.type === "Current") || {};
  const permanentAddress = data.addresses?.find((item) => item.type === "Permanent") || {};
  const canEditDirectly = profile.permissions?.canEditDirectly;

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const { data: response } = await api.get("/employees/my-profile");
      setProfile(response.data || emptyProfile);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const errors = useMemo(() => {
    const next = {};
    if (!personal.fullName) next.fullName = "Required";
    if (!personal.mobileNumber) next.mobileNumber = "Required";
    if (!validators.email(personal.personalEmail)) next.personalEmail = "Enter a valid email";
    if (!validators.phone(personal.mobileNumber)) next.mobileNumber = "Enter a valid Indian mobile number";
    if (personal.alternateMobileNumber && !validators.phone(personal.alternateMobileNumber)) next.alternateMobileNumber = "Enter a valid mobile number";
    if (!validators.ifsc(bank.ifscCode)) next.ifscCode = "Enter a valid IFSC code";
    data.documents?.forEach((document) => {
      if (document.documentType === "Aadhaar" && !validators.aadhaar(document.documentNumber)) next.aadhaar = "Aadhaar must be 12 digits";
      if (document.documentType === "PAN" && !validators.pan(document.documentNumber)) next.pan = "PAN format should be ABCDE1234F";
    });
    return next;
  }, [bank.ifscCode, data.documents, personal]);

  const updateDraft = (path, value) => {
    setDraft((current) => {
      const next = structuredClone(current || data);
      const parts = path.split(".");
      let node = next;
      parts.slice(0, -1).forEach((part) => {
        node[part] = node[part] || {};
        node = node[part];
      });
      node[parts.at(-1)] = value;
      return next;
    });
  };

  const updateAddress = (type, key, value) => {
    setDraft((current) => {
      const next = structuredClone(current || data);
      next.addresses = next.addresses || [];
      const index = next.addresses.findIndex((item) => item.type === type);
      if (index >= 0) next.addresses[index] = { ...next.addresses[index], [key]: value };
      else next.addresses.push({ type, [key]: value });
      return next;
    });
  };

  const startEdit = () => setDraft(makeEditable(profile));

  const saveChanges = async () => {
    if (Object.keys(errors).length) {
      showToast("Please fix validation errors before saving", "error");
      return;
    }
    setSaving(true);
    try {
      if (canEditDirectly) {
        const { data: response } = await api.put(`/employees/${profile.id}/profile`, draft);
        setProfile(response.data);
        showToast("Profile updated");
      } else {
        await api.post(`/employees/${profile.id}/profile-update-request`, { section: activeTab, beforeData: profile, afterData: draft });
        showToast("Change request submitted for Manager Review");
        await loadProfile();
      }
      setDraft(null);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const fileToPayload = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ fileName: file.name, fileSize: file.size, mimeType: file.type, dataUrl: reader.result });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const validateFile = (file) => {
    if (!file) return "Select a file first";
    if (!["image/png", "image/jpeg", "image/webp", "application/pdf"].includes(file.type)) return "Only PNG, JPG, WEBP, and PDF files are allowed";
    if (file.size > 5 * 1024 * 1024) return "File size must be 5MB or less";
    return "";
  };

  const uploadPhoto = async () => {
    const validation = validateFile(photoFile);
    if (validation) return showToast(validation, "error");
    setSaving(true);
    try {
      await api.post(`/employees/${profile.id}/profile-photo`, { file: await fileToPayload(photoFile), crop: { zoom: photoZoom } });
      showToast("Profile photo uploaded");
      setPhotoFile(null);
      await loadProfile();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const uploadDocument = async () => {
    const validation = validateFile(documentFile);
    if (validation) return showToast(validation, "error");
    if (documentForm.documentType === "Aadhaar" && !validators.aadhaar(documentForm.documentNumber)) return showToast("Enter a valid Aadhaar number", "error");
    if (documentForm.documentType === "PAN" && !validators.pan(documentForm.documentNumber)) return showToast("Enter a valid PAN number", "error");
    setSaving(true);
    try {
      await api.post(`/employees/${profile.id}/documents`, { ...documentForm, file: await fileToPayload(documentFile) });
      showToast("Document uploaded with Pending verification");
      setDocumentFile(null);
      await loadProfile();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const downloadPdf = async () => {
    const canvas = await html2canvas(profileRef.current, { scale: 2 });
    const image = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const width = pdf.internal.pageSize.getWidth();
    const height = (canvas.height * width) / canvas.width;
    pdf.addImage(image, "PNG", 0, 0, width, Math.min(height, 287));
    pdf.save(`${profile.employeeId || "employee"}-profile.pdf`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${profile.employeeId || "employee"}-profile.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredDocuments = useMemo(() => {
    const list = profile.profile?.documents || [];
    return list
      .filter((item) => `${item.documentType} ${item.fileName} ${item.status}`.toLowerCase().includes(tableSearch.toLowerCase()))
      .sort((a, b) => sortDirection === "asc" ? a.documentType.localeCompare(b.documentType) : b.documentType.localeCompare(a.documentType));
  }, [profile.profile?.documents, sortDirection, tableSearch]);

  const filteredHistory = useMemo(() => {
    const list = profile.profile?.history || [];
    return list
      .filter((item) => `${item.action} ${item.actor} ${item.section}`.toLowerCase().includes(tableSearch.toLowerCase()))
      .sort((a, b) => sortDirection === "asc" ? new Date(a.createdAt) - new Date(b.createdAt) : new Date(b.createdAt) - new Date(a.createdAt));
  }, [profile.profile?.history, sortDirection, tableSearch]);

  const pagedHistory = filteredHistory.slice((historyPage - 1) * 5, historyPage * 5);
  const pages = Math.max(Math.ceil(filteredHistory.length / 5), 1);

  if (loading) {
    return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={32} /></div>;
  }

  if (error) {
    return (
      <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6">
        <div className="carbon-panel mx-auto max-w-xl text-center">
          <p className="font-bold text-red-700">{error}</p>
          <button className="btn-primary mt-4" onClick={loadProfile}><RefreshCw size={16} /> Retry</button>
        </div>
      </div>
    );
  }

  if (!profile?.id) {
    return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center font-bold text-slate-600">No employee profile found.</div></div>;
  }

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div ref={profileRef} className="mx-auto max-w-7xl space-y-4">
        <section className="carbon-panel">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden border border-slate-300 bg-slate-100">
                {profile.profile?.photoUrl ? <img src={profile.profile.photoUrl} alt={profile.fullName} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-3xl font-black text-[#0f62fe]">{profile.fullName?.slice(0, 1)}</div>}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Employee Profile</p>
                <h1 className="mt-1 text-2xl font-black text-slate-900">{profile.fullName}</h1>
                <div className="mt-3 grid gap-2 text-sm font-semibold text-slate-700 sm:grid-cols-2 lg:grid-cols-4">
                  <span>{profile.employeeId}</span>
                  <span>{profile.department}</span>
                  <span>{profile.designation}</span>
                  <StatusPill status={profile.status} />
                  <span>{profile.profile?.workLocation}</span>
                  <span>Manager: {profile.profile?.reportingManager || "Not updated"}</span>
                  <span>HR: {profile.profile?.hrManager || "Not updated"}</span>
                </div>
              </div>
            </div>
            <div className="min-w-[240px]">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>Profile completion</span>
                <span>{profile.profile?.completionPercent || 0}%</span>
              </div>
              <div className="mt-2 h-3 overflow-hidden bg-slate-200">
                <div className="h-full bg-[#0f62fe]" style={{ width: `${profile.profile?.completionPercent || 0}%` }} />
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {!isEditing ? <button className="btn-primary" onClick={startEdit}><Edit3 size={16} /> Edit Profile</button> : null}
                {isEditing ? <button className="btn-primary" disabled={saving} onClick={() => setConfirm({ title: "Save changes?", body: canEditDirectly ? "This will update the profile immediately." : "This will create a profile update request for approval.", action: saveChanges })}><Save size={16} /> Save Changes</button> : null}
                {isEditing ? <button className="btn-soft" onClick={() => setConfirm({ title: "Cancel editing?", body: "Unsaved profile edits will be discarded.", action: () => setDraft(null) })}><X size={16} /> Cancel</button> : null}
              </div>
            </div>
          </div>
        </section>

        <section className="carbon-panel space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => (
              <button key={tab} className={`border px-3 py-2 text-sm font-bold ${activeTab === tab ? "border-[#0f62fe] bg-[#0f62fe] text-white" : "border-slate-200 bg-white text-slate-700"}`} onClick={() => setActiveTab(tab)}>
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Personal Details" && (
            isEditing ? (
              <SectionGrid>
                <TextInput label="Full Name" value={personal.fullName} error={errors.fullName} onChange={(value) => updateDraft("personalInfo.fullName", value)} />
                <TextInput label="Date of Birth" type="date" value={personal.dateOfBirth} onChange={(value) => updateDraft("personalInfo.dateOfBirth", value)} />
                {["gender", "bloodGroup", "maritalStatus", "nationality", "personalEmail", "mobileNumber", "alternateMobileNumber"].map((key) => (
                  <TextInput key={key} label={key.replace(/([A-Z])/g, " $1")} value={personal[key]} error={errors[key]} onChange={(value) => updateDraft(`personalInfo.${key}`, value)} />
                ))}
              </SectionGrid>
            ) : (
              <SectionGrid>
                <InfoField label="Full Name" value={personal.fullName} /><InfoField label="Date of Birth" value={formatDate(personal.dateOfBirth)} /><InfoField label="Gender" value={personal.gender} /><InfoField label="Blood Group" value={personal.bloodGroup} /><InfoField label="Marital Status" value={personal.maritalStatus} /><InfoField label="Nationality" value={personal.nationality} /><InfoField label="Personal Email" value={personal.personalEmail} /><InfoField label="Mobile Number" value={personal.mobileNumber} /><InfoField label="Alternate Mobile Number" value={personal.alternateMobileNumber} />
              </SectionGrid>
            )
          )}

          {activeTab === "Job Details" && (
            isEditing ? (
              <SectionGrid>
                <InfoField label="Employee ID" value={profile.employeeId} /><InfoField label="Department" value={profile.department} /><InfoField label="Designation" value={profile.designation} /><TextInput label="Grade" value={data.profile.grade} onChange={(value) => updateDraft("profile.grade", value)} /><TextInput label="Employment Type" value={data.profile.employmentType} onChange={(value) => updateDraft("profile.employmentType", value)} /><InfoField label="Date of Joining" value={formatDate(profile.joiningDate)} /><TextInput label="Probation Status" value={data.profile.probationStatus} onChange={(value) => updateDraft("profile.probationStatus", value)} /><TextInput label="Confirmation Date" type="date" value={data.profile.confirmationDate} onChange={(value) => updateDraft("profile.confirmationDate", value)} /><TextInput label="Work Location" value={data.profile.workLocation} onChange={(value) => updateDraft("profile.workLocation", value)} /><TextInput label="Shift" value={data.profile.shift} onChange={(value) => updateDraft("profile.shift", value)} /><TextInput label="Reporting Manager" value={data.profile.reportingManager} onChange={(value) => updateDraft("profile.reportingManager", value)} /><TextInput label="HR Manager" value={data.profile.hrManager} onChange={(value) => updateDraft("profile.hrManager", value)} />
              </SectionGrid>
            ) : (
              <SectionGrid>
                <InfoField label="Employee ID" value={profile.employeeId} /><InfoField label="Department" value={profile.department} /><InfoField label="Designation" value={profile.designation} /><InfoField label="Grade" value={data.profile.grade} /><InfoField label="Employment Type" value={data.profile.employmentType} /><InfoField label="Date of Joining" value={formatDate(profile.joiningDate)} /><InfoField label="Probation Status" value={data.profile.probationStatus} /><InfoField label="Confirmation Date" value={formatDate(data.profile.confirmationDate)} /><InfoField label="Work Location" value={data.profile.workLocation} /><InfoField label="Shift" value={data.profile.shift} /><InfoField label="Reporting Manager" value={data.profile.reportingManager} /><InfoField label="HR Manager" value={data.profile.hrManager} />
              </SectionGrid>
            )
          )}

          {activeTab === "Contact Details" && (
            isEditing ? (
              <div className="grid gap-4 lg:grid-cols-2">
                {[currentAddress, permanentAddress].map((address) => <div className="carbon-tile space-y-3" key={address.type}><h3 className="font-black">{address.type} Address</h3>{["addressLine", "city", "state", "country", "pinCode"].map((key) => <TextInput key={key} label={key.replace(/([A-Z])/g, " $1")} value={address[key]} onChange={(value) => updateAddress(address.type, key, value)} />)}</div>)}
                <TextInput label="Emergency Contact Name" value={personal.emergencyContactName} onChange={(value) => updateDraft("personalInfo.emergencyContactName", value)} />
                <TextInput label="Relationship" value={personal.emergencyRelationship} onChange={(value) => updateDraft("personalInfo.emergencyRelationship", value)} />
                <TextInput label="Emergency Contact Number" value={personal.emergencyContactNumber} onChange={(value) => updateDraft("personalInfo.emergencyContactNumber", value)} />
                <TextInput label="Emergency Address" value={personal.emergencyAddress} onChange={(value) => updateDraft("personalInfo.emergencyAddress", value)} />
              </div>
            ) : (
              <SectionGrid>
                <InfoField label="Current Address" value={currentAddress.addressLine} /><InfoField label="Permanent Address" value={permanentAddress.addressLine} /><InfoField label="City" value={currentAddress.city} /><InfoField label="State" value={currentAddress.state} /><InfoField label="Country" value={currentAddress.country} /><InfoField label="PIN Code" value={currentAddress.pinCode} /><InfoField label="Emergency Contact Name" value={personal.emergencyContactName} /><InfoField label="Relationship" value={personal.emergencyRelationship} /><InfoField label="Emergency Contact Number" value={personal.emergencyContactNumber} /><InfoField label="Emergency Address" value={personal.emergencyAddress} />
              </SectionGrid>
            )
          )}

          {activeTab === "Bank Details" && (
            isEditing ? <SectionGrid>{["bankName", "accountHolderName", "accountNumber", "ifscCode", "branchName", "upiId"].map((key) => <TextInput key={key} label={key.replace(/([A-Z])/g, " $1")} value={bank[key]} error={errors[key]} onChange={(value) => updateDraft(`bankDetail.${key}`, value)} />)}</SectionGrid> : <SectionGrid><InfoField label="Bank Name" value={bank.bankName} /><InfoField label="Account Holder Name" value={bank.accountHolderName} /><InfoField label="Account Number" value={bank.displayAccountNumber || bank.accountNumber} /><InfoField label="IFSC Code" value={bank.ifscCode} /><InfoField label="Branch Name" value={bank.branchName} /><InfoField label="UPI ID" value={bank.upiId} /></SectionGrid>
          )}

          {activeTab === "Documents" && (
            <div className="space-y-4">
              <SectionGrid><InfoField label="Aadhaar Number" value={profile.government?.aadhaarNumber} /><InfoField label="PAN Number" value={profile.government?.panNumber} /><InfoField label="Passport Number" value={profile.government?.passportNumber} /><InfoField label="Driving License" value={profile.government?.drivingLicense} /><InfoField label="Voter ID" value={profile.government?.voterId} /></SectionGrid>
              <div className="carbon-tile grid gap-3 lg:grid-cols-[160px_1fr_1fr_auto] lg:items-end">
                <label><span className={labelClass}>Document Type</span><select className={`${fieldClass} mt-1`} value={documentForm.documentType} onChange={(event) => setDocumentForm((item) => ({ ...item, documentType: event.target.value }))}>{["Aadhaar", "PAN", "Passport", "Driving License", "Voter ID", "Other"].map((item) => <option key={item}>{item}</option>)}</select></label>
                <TextInput label="Document Number" value={documentForm.documentNumber} onChange={(value) => setDocumentForm((item) => ({ ...item, documentNumber: value }))} />
                <label><span className={labelClass}>Document Upload</span><input className={`${fieldClass} mt-1`} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={(event) => setDocumentFile(event.target.files?.[0] || null)} /></label>
                <button className="btn-primary" disabled={saving} onClick={uploadDocument}><Upload size={16} /> Upload</button>
                {documentFile && <div className="lg:col-span-4 border border-slate-200 bg-slate-50 p-3 text-sm font-semibold"><FileText className="mr-2 inline" size={16} />Preview: {documentFile.name} ({Math.round(documentFile.size / 1024)} KB)</div>}
              </div>
              <TableToolbar search={tableSearch} setSearch={setTableSearch} sortDirection={sortDirection} setSortDirection={setSortDirection} />
              <DocumentTable rows={filteredDocuments} />
            </div>
          )}

          {activeTab === "Education" && <SimpleRows rows={profile.profile?.education} empty="No education details added" fields={["qualification", "universityBoard", "passingYear", "percentageCgpa", "certificateUpload"]} />}
          {activeTab === "Experience" && <SimpleRows rows={profile.profile?.experience} empty="No experience details added" fields={["previousCompany", "previousDesignation", "experienceDuration", "previousSalary", "relievingLetter", "experienceLetter"]} />}
          {activeTab === "Family Details" && (isEditing ? <SectionGrid>{["fatherName", "motherName", "spouseName", "childrenDetails", "dependents"].map((key) => <TextInput key={key} label={key.replace(/([A-Z])/g, " $1")} value={data.family?.[0]?.[key]} onChange={(value) => updateDraft(`family.0.${key}`, value)} />)}</SectionGrid> : <SimpleRows rows={profile.profile?.family} empty="No family details added" fields={["fatherName", "motherName", "spouseName", "childrenDetails", "dependents"]} />)}
          {activeTab === "Skills" && (isEditing ? <SectionGrid>{["technicalSkills", "softSkills", "languagesKnown", "certifications"].map((key) => <TextInput key={key} label={key.replace(/([A-Z])/g, " $1")} value={data.skills?.[0]?.[key]} onChange={(value) => updateDraft(`skills.0.${key}`, value)} />)}</SectionGrid> : <SimpleRows rows={profile.profile?.skills} empty="No skills added" fields={["technicalSkills", "softSkills", "languagesKnown", "certifications"]} />)}

          {activeTab === "Change Requests" && <RequestTable rows={profile.profile?.requests || []} />}
          {activeTab === "Activity History" && <div className="space-y-4"><TableToolbar search={tableSearch} setSearch={setTableSearch} sortDirection={sortDirection} setSortDirection={setSortDirection} /><HistoryTable rows={pagedHistory} /><div className="flex items-center justify-end gap-2"><button className="btn-soft" disabled={historyPage === 1} onClick={() => setHistoryPage((page) => page - 1)}>Previous</button><span className="text-sm font-bold">Page {historyPage} of {pages}</span><button className="btn-soft" disabled={historyPage === pages} onClick={() => setHistoryPage((page) => page + 1)}>Next</button></div></div>}
        </section>

        <section className="carbon-panel">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label><span className={labelClass}>Upload Photo</span><input className={`${fieldClass} mt-1`} type="file" accept=".png,.jpg,.jpeg,.webp" onChange={(event) => setPhotoFile(event.target.files?.[0] || null)} /></label>
              <label><span className={labelClass}>Photo crop / preview zoom</span><input className="mt-3 w-full" type="range" min="1" max="2" step="0.1" value={photoZoom} onChange={(event) => setPhotoZoom(event.target.value)} /></label>
              {photoFile && <div className="h-24 w-24 overflow-hidden border border-slate-300 bg-slate-100"><img src={URL.createObjectURL(photoFile)} alt="Preview" className="h-full w-full object-cover" style={{ transform: `scale(${photoZoom})` }} /></div>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn-soft" disabled={!photoFile || saving} onClick={uploadPhoto}><Camera size={16} /> Upload Photo</button>
              <button className="btn-soft" onClick={downloadPdf}><FileDown size={16} /> Download Profile PDF</button>
              <button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print Profile</button>
              <button className="btn-soft" onClick={exportJson}><Download size={16} /> Export Profile Data</button>
              <button className="btn-soft" onClick={() => { setActiveTab("Change Requests"); startEdit(); }}><ShieldCheck size={16} /> Request Data Change</button>
            </div>
          </div>
        </section>
      </div>

      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">{confirm.body}</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>No</button><button className="btn-primary" onClick={() => { const action = confirm.action; setConfirm(null); action(); }}><CheckCircle2 size={16} /> Yes</button></div></Modal>}
    </div>
  );
};

const TableToolbar = ({ search, setSearch, sortDirection, setSortDirection }) => (
  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
    <label className="relative max-w-sm flex-1"><Search className="absolute left-3 top-3 text-slate-400" size={16} /><input className="input pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" /></label>
    <button className="btn-soft" onClick={() => setSortDirection(sortDirection === "asc" ? "desc" : "asc")}>Sort: {sortDirection === "asc" ? "Ascending" : "Descending"}</button>
  </div>
);

const DocumentTable = ({ rows }) => (
  <div className="overflow-x-auto border border-slate-200 bg-white">
    <table className="min-w-full text-left text-sm">
      <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Document", "Number", "File", "Verification", "Uploaded"].map((item) => <th className="px-4 py-3" key={item}>{item}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-4 py-3 font-bold">{row.documentType}</td><td className="px-4 py-3">{row.displayNumber || row.documentNumber || "Masked"}</td><td className="px-4 py-3">{row.fileUrl ? <a className="font-bold text-[#0f62fe]" href={row.fileUrl} target="_blank">Preview</a> : row.fileName}</td><td className="px-4 py-3"><StatusPill status={row.status} /></td><td className="px-4 py-3">{formatDate(row.createdAt)}</td></tr>) : <tr><td className="px-4 py-8 text-center text-slate-500" colSpan="5">No documents uploaded</td></tr>}</tbody>
    </table>
  </div>
);

const SimpleRows = ({ rows = [], fields, empty }) => rows.length ? <div className="space-y-3">{rows.map((row, index) => <SectionGrid key={row.id || index}>{fields.map((field) => <InfoField key={field} label={field.replace(/([A-Z])/g, " $1")} value={row[field]} />)}</SectionGrid>)}</div> : <div className="border border-dashed border-slate-300 bg-white p-8 text-center font-bold text-slate-500">{empty}</div>;

const RequestTable = ({ rows }) => (
  <div className="overflow-x-auto border border-slate-200 bg-white">
    <table className="min-w-full text-left text-sm">
      <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Request", "Section", "Workflow", "Status", "Before / After", "Submitted"].map((item) => <th className="px-4 py-3" key={item}>{item}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100 align-top" key={row.id}><td className="px-4 py-3 font-bold">{row.requestNumber}</td><td className="px-4 py-3">{row.section}</td><td className="px-4 py-3">Employee Submit {"->"} Manager Review {"->"} HR Verification {"->"} Approved / Rejected</td><td className="px-4 py-3"><StatusPill status={row.status} /></td><td className="px-4 py-3"><details><summary className="cursor-pointer font-bold text-[#0f62fe]">View changes</summary><pre className="mt-2 max-h-56 overflow-auto bg-slate-50 p-3 text-xs">{JSON.stringify({ before: row.beforeData, after: row.afterData }, null, 2)}</pre></details></td><td className="px-4 py-3">{formatDate(row.createdAt)}</td></tr>) : <tr><td className="px-4 py-8 text-center text-slate-500" colSpan="6">No change requests found</td></tr>}</tbody>
    </table>
  </div>
);

const HistoryTable = ({ rows }) => (
  <div className="space-y-3">
    {rows.length ? rows.map((item) => <div className="border-l-4 border-[#0f62fe] bg-white p-4" key={item.id}><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-black"><History className="mr-2 inline" size={16} />{item.action}</p><span className="text-xs font-bold text-slate-500">{new Date(item.createdAt).toLocaleString()}</span></div><p className="mt-1 text-sm font-semibold text-slate-600">{item.section} by {item.actor}. {item.notes}</p></div>) : <div className="border border-dashed border-slate-300 bg-white p-8 text-center font-bold text-slate-500">No activity history found</div>}
  </div>
);

export default MyProfile;
