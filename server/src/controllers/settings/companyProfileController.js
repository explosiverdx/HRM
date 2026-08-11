import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const adminRoles = ["admin", "super admin", "superadmin"];
const editorRoles = ["admin", "super admin", "superadmin"];
const legalRoles = ["admin", "super admin", "superadmin", "hr", "payroll"];
const allowedFileTypes = ["pdf", "png", "jpg", "jpeg", "doc", "docx"];

let profile = {
  id: 1,
  companyName: "AlishbaTech Human Resource",
  legalName: "AlishbaTech Private Limited",
  companyCode: "AT-HRMS",
  industryType: "Information Technology",
  companyType: "Private Limited",
  foundedYear: "2020",
  website: "https://alishbatech.com",
  companyEmail: "hr@alishbatech.com",
  companyPhone: "+91 98765 43210",
  alternatePhone: "+91 98765 43211",
  companyAddress: "Sector 62, Noida",
  city: "Noida",
  state: "Uttar Pradesh",
  country: "India",
  pinCode: "201301",
  status: "Active",
  profileCompletion: 92,
  pendingUpdates: 2,
  documentsUploaded: 7,
  lastUpdated: "2026-07-03"
};

let branding = {
  logoUrl: "",
  faviconUrl: "",
  letterheadLogoUrl: "",
  primaryColor: "#0f62fe",
  secondaryColor: "#2f5597",
  companyTagline: "Human Resource Excellence",
  footerText: "AlishbaTech HRMS"
};

let legal = {
  cinNumber: "U72900DL2020PTC000001",
  gstNumber: "09ABCDE1234F1Z5",
  panNumber: "ABCDE1234F",
  tanNumber: "DELA12345B",
  pfRegistrationNumber: "DL/12345/678",
  esiRegistrationNumber: "ESI-987654",
  professionalTaxNumber: "PT-2026-009",
  shopsEstablishmentNumber: "SHOP-1029",
  msmeNumber: "UDYAM-UP-00-0000001",
  registrationCertificateUrl: ""
};

let contacts = [
  { id: 1, name: "Priya Sharma", designation: "HR Manager", department: "Human Resources", email: "priya@alishbatech.com", phone: "+91 90000 10001", contactType: "HR Contact", status: "Active" },
  { id: 2, name: "Rahul Singh", designation: "Payroll Lead", department: "Payroll", email: "rahul@alishbatech.com", phone: "+91 90000 10002", contactType: "Payroll Contact", status: "Active" },
  { id: 3, name: "Neha Verma", designation: "IT Admin", department: "IT", email: "neha@alishbatech.com", phone: "+91 90000 10003", contactType: "IT Contact", status: "Active" }
];

let documents = [
  { id: 1, documentType: "Registration Certificate", fileName: "registration-certificate.pdf", fileUrl: "", fileSize: "1.2 MB", status: "Available", uploadedBy: "Admin", uploadedDate: "2026-07-01" },
  { id: 2, documentType: "GST Certificate", fileName: "gst-certificate.pdf", fileUrl: "", fileSize: "860 KB", status: "Available", uploadedBy: "Admin", uploadedDate: "2026-07-01" },
  { id: 3, documentType: "HR Policy", fileName: "hr-policy.pdf", fileUrl: "", fileSize: "940 KB", status: "Available", uploadedBy: "HR", uploadedDate: "2026-07-02" }
];

let policy = {
  workingDays: "Monday to Friday",
  workingHours: "09:30 AM - 06:30 PM",
  weeklyOff: "Saturday, Sunday",
  leaveYearStart: "January",
  payrollCycle: "Monthly",
  attendancePolicy: "Geo verified attendance",
  noticePeriodPolicy: "60 Days",
  probationPeriod: "6 Months",
  holidayCalendar: "India 2026",
  timezone: "Asia/Kolkata",
  currency: "INR",
  dateFormat: "DD/MM/YYYY"
};

let history = [
  { id: 1, fieldChanged: "Company Phone", oldValue: "+91 98765 43200", newValue: "+91 98765 43210", changedBy: "Admin", changedDate: "2026-07-03 10:30", approvalStatus: "Approved", ipAddress: "127.0.0.1", device: "Chrome on Windows" },
  { id: 2, fieldChanged: "Logo", oldValue: "old-logo.png", newValue: "new-logo.png", changedBy: "HR", changedDate: "2026-07-02 14:15", approvalStatus: "Pending", ipAddress: "127.0.0.1", device: "Chrome on Windows" }
];

let approvals = [
  { id: 1, title: "Company legal details update", requestedBy: "Admin", status: "Pending", requestedDate: "2026-07-03" }
];

const canView = (user) => ["employee", "manager", "hr", "payroll", ...adminRoles].includes((user?.role || "").toLowerCase());
const canEdit = (user) => editorRoles.includes((user?.role || "").toLowerCase());
const canViewLegal = (user) => legalRoles.includes((user?.role || "").toLowerCase());
const hasStore = () => Boolean(prisma.companyProfile && prisma.companyBranding && prisma.companyLegalDetail);

const ensureView = (req, res) => {
  if (canView(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to view company profile");
};

const ensureEdit = (req, res) => {
  if (canEdit(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to update company profile");
};

const audit = async (req, fieldChanged, oldValue, newValue, approvalStatus = "Pending") => {
  const row = { id: Date.now(), fieldChanged, oldValue: String(oldValue ?? ""), newValue: String(newValue ?? ""), changedBy: req.user?.name || "User", changedDate: new Date().toLocaleString(), approvalStatus, ipAddress: req.ip || "", device: req.headers["user-agent"] || "" };
  history = [row, ...history];
  if (prisma.companyProfileHistory) {
    await prisma.companyProfileHistory.create({ data: { fieldChanged: row.fieldChanged, oldValue: row.oldValue, newValue: row.newValue, changedBy: row.changedBy, approvalStatus: row.approvalStatus, ipAddress: row.ipAddress, device: row.device } }).catch(() => null);
  }
};

const loadStore = async () => {
  if (!hasStore()) return;
  const stored = await prisma.companyProfile.findFirst();
  if (!stored) {
    await prisma.companyProfile.create({ data: profile }).catch(() => null);
    await prisma.companyBranding.create({ data: branding }).catch(() => null);
    await prisma.companyLegalDetail.create({ data: legal }).catch(() => null);
    await prisma.companyPolicySetting.create({ data: policy }).catch(() => null);
    await prisma.companyContact.createMany({ data: contacts, skipDuplicates: true }).catch(() => null);
    await prisma.companyDocument.createMany({ data: documents, skipDuplicates: true }).catch(() => null);
    return;
  }
  profile = { ...profile, ...stored };
  branding = { ...branding, ...(await prisma.companyBranding.findFirst()) };
  legal = { ...legal, ...(await prisma.companyLegalDetail.findFirst()) };
  policy = { ...policy, ...(await prisma.companyPolicySetting.findFirst()) };
  contacts = await prisma.companyContact.findMany({ orderBy: { id: "asc" } });
  documents = await prisma.companyDocument.findMany({ orderBy: { id: "asc" } });
  history = await prisma.companyProfileHistory.findMany({ orderBy: { id: "desc" } });
};

const dashboard = async () => {
  const totalEmployees = prisma.employee ? await prisma.employee.count().catch(() => 0) : 0;
  const activeDepartments = prisma.department ? await prisma.department.count({ where: { status: "active" } }).catch(() => 0) : 0;
  return {
    companyStatus: profile.status,
    totalBranches: 4,
    totalEmployees: totalEmployees || 125,
    activeDepartments: activeDepartments || 8,
    profileCompletion: `${profile.profileCompletion}%`,
    pendingUpdates: profile.pendingUpdates,
    documentsUploaded: documents.length,
    lastUpdated: profile.lastUpdated
  };
};

const filtered = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => (!search || JSON.stringify(row).toLowerCase().includes(search))
    && (!query.documentType || row.documentType === query.documentType)
    && (!query.contactType || row.contactType === query.contactType)
    && (!query.status || row.status === query.status));
};

export const getCompanyProfileDashboard = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: await dashboard() });
});

export const getCompanyProfile = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  const visibleLegal = canViewLegal(req.user) ? legal : Object.fromEntries(Object.keys(legal).map((key) => [key, key.includes("Url") ? legal[key] : "Masked"]));
  res.json({ success: true, data: { profile, branding, legal: visibleLegal, policy, contacts, documents, history, approvals, notifications: ["Company Profile Updated", "Logo Changed", "Legal Details Updated", "Document Uploaded", "Document Deleted", "Update Approved", "Update Rejected"] } });
});

export const updateCompanyProfile = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  const { profile: nextProfile = {}, branding: nextBranding = {}, legal: nextLegal = {}, policy: nextPolicy = {} } = req.body;
  await audit(req, "Company Profile", profile.companyName, nextProfile.companyName || profile.companyName);
  profile = { ...profile, ...nextProfile, lastUpdated: new Date().toISOString().slice(0, 10), pendingUpdates: profile.pendingUpdates + 1 };
  branding = { ...branding, ...nextBranding };
  legal = { ...legal, ...nextLegal };
  policy = { ...policy, ...nextPolicy };
  if (hasStore()) {
    await prisma.companyProfile.upsert({ where: { id: profile.id }, create: profile, update: profile }).catch(() => null);
    await prisma.companyBranding.upsert({ where: { id: 1 }, create: { id: 1, ...branding }, update: branding }).catch(() => null);
    await prisma.companyLegalDetail.upsert({ where: { id: 1 }, create: { id: 1, ...legal }, update: legal }).catch(() => null);
    await prisma.companyPolicySetting.upsert({ where: { id: 1 }, create: { id: 1, ...policy }, update: policy }).catch(() => null);
  }
  res.json({ success: true, data: { profile, branding, legal, policy } });
});

export const updateCompanyLogo = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  branding.logoUrl = req.body.logoUrl || req.body.fileName || branding.logoUrl;
  await audit(req, "Company Logo", "Previous logo", branding.logoUrl);
  res.json({ success: true, data: branding });
});

export const deleteCompanyLogo = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  await audit(req, "Company Logo", branding.logoUrl, "Removed", "Approved");
  branding.logoUrl = "";
  res.json({ success: true, data: branding });
});

export const getCompanyDocuments = asyncHandler(async (req, res) => {
  ensureView(req, res);
  res.json({ success: true, data: filtered(documents, req.query) });
});

export const createCompanyDocument = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  const ext = (req.body.fileName || "").split(".").pop()?.toLowerCase();
  if (ext && !allowedFileTypes.includes(ext)) {
    res.status(400);
    throw new Error("Invalid document file type");
  }
  const row = { id: Date.now(), documentType: req.body.documentType || "Company Policy Document", fileName: req.body.fileName || "company-document.pdf", fileUrl: req.body.fileUrl || "", fileSize: req.body.fileSize || "0 KB", status: "Available", uploadedBy: req.user?.name || "User", uploadedDate: new Date().toISOString().slice(0, 10) };
  documents = [row, ...documents];
  await audit(req, "Document Uploaded", "", row.fileName, "Approved");
  res.status(201).json({ success: true, data: row });
});

export const deleteCompanyDocument = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  const row = documents.find((item) => String(item.id) === String(req.params.id));
  documents = documents.filter((item) => String(item.id) !== String(req.params.id));
  await audit(req, "Document Deleted", row?.fileName || req.params.id, "Deleted", "Approved");
  res.json({ success: true });
});

export const getCompanyContacts = asyncHandler(async (req, res) => {
  ensureView(req, res);
  res.json({ success: true, data: filtered(contacts, req.query) });
});

export const createCompanyContact = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  const row = { id: Date.now(), name: req.body.name || "New Contact", designation: req.body.designation || "", department: req.body.department || "", email: req.body.email || "", phone: req.body.phone || "", contactType: req.body.contactType || "HR Contact", status: req.body.status || "Active" };
  contacts = [row, ...contacts];
  await audit(req, "Contact Added", "", row.name, "Approved");
  res.status(201).json({ success: true, data: row });
});

export const updateCompanyContact = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  contacts = contacts.map((row) => String(row.id) === String(req.params.id) ? { ...row, ...req.body } : row);
  await audit(req, "Contact Updated", req.params.id, req.body.name || "Updated", "Approved");
  res.json({ success: true, data: contacts.find((row) => String(row.id) === String(req.params.id)) });
});

export const deleteCompanyContact = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  const row = contacts.find((item) => String(item.id) === String(req.params.id));
  contacts = contacts.filter((item) => String(item.id) !== String(req.params.id));
  await audit(req, "Contact Deleted", row?.name || req.params.id, "Deleted", "Approved");
  res.json({ success: true });
});

export const getCompanyProfileHistory = asyncHandler(async (req, res) => {
  ensureView(req, res);
  res.json({ success: true, data: history });
});

export const approveCompanyProfile = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  approvals = approvals.map((row) => String(row.id) === String(req.params.id) ? { ...row, status: "Approved" } : row);
  await audit(req, "Update Approved", req.params.id, "Approved", "Approved");
  res.json({ success: true, data: approvals });
});

export const rejectCompanyProfile = asyncHandler(async (req, res) => {
  ensureEdit(req, res);
  approvals = approvals.map((row) => String(row.id) === String(req.params.id) ? { ...row, status: "Rejected" } : row);
  await audit(req, "Update Rejected", req.params.id, "Rejected", "Rejected");
  res.json({ success: true, data: approvals });
});
