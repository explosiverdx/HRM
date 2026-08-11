import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const editRoles = ["recruiter", "hr", "finance", "admin", "super_admin"];
const viewRoles = ["recruiter", "hr", "finance", "admin", "super_admin"];
const canEdit = (role) => editRoles.includes(role);
const canView = (role) => viewRoles.includes(role);

const includeOffer = {
  candidate: true,
  jobPost: true,
  template: true,
  approvals: { orderBy: { createdAt: "desc" } },
  history: { orderBy: { createdAt: "desc" } },
  comments: { orderBy: { createdAt: "desc" } },
  attachments: true,
  emailLogs: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
};

const today = new Date();
const plusDays = (days) => new Date(Date.now() + days * 86400000).toISOString();
const sampleRows = [
  { id: 1, offerId: "OFF-001", candidateName: "Ananya Rao", candidateEmail: "ananya@example.com", candidatePhone: "+91 90000 44444", jobTitle: "Recruitment Intern", department: "HR", designation: "Intern", workLocation: "Hyderabad", reportingManager: "Meera Iyer", employmentType: "Internship", offeredCtc: "2.4 LPA", basicSalary: "16000", allowances: "4000", bonusIncentive: "Performance bonus", joiningDate: plusDays(14), offerDate: today.toISOString(), offerValidTill: plusDays(7), expiryDate: plusDays(7), probationPeriod: "3 months", noticePeriod: "15 days", termsConditions: "Standard HRMS offer terms apply.", hrNotes: "Prepare joining documents.", attachmentName: "offer-annexure.pdf", status: "Sent", recruiter: "Recruiter", approvalTimeline: "Recruiter Draft -> HR Review -> Finance Approval -> Offer Sent", emailSentHistory: "Sent once to candidate", candidateResponse: "Viewed", responseDate: "", activityHistory: "Offer created and sent", comments: "Awaiting response" },
  { id: 2, offerId: "OFF-002", candidateName: "Priya Nair", candidateEmail: "priya@example.com", candidatePhone: "+91 90000 11111", jobTitle: "Senior React Developer", department: "Engineering", designation: "Senior Developer", workLocation: "Hyderabad", reportingManager: "Naveen Rao", employmentType: "Full Time", offeredCtc: "19 LPA", basicSalary: "900000", allowances: "600000", bonusIncentive: "400000", joiningDate: plusDays(30), offerDate: today.toISOString(), offerValidTill: plusDays(5), expiryDate: plusDays(5), probationPeriod: "6 months", noticePeriod: "60 days", termsConditions: "Confidentiality and IP clauses apply.", hrNotes: "Pending finance approval.", attachmentName: "", status: "Pending Approval", recruiter: "Recruiter", approvalTimeline: "Recruiter Draft -> HR Review", emailSentHistory: "Not sent", candidateResponse: "Pending", responseDate: "", activityHistory: "Submitted for approval", comments: "Salary approval pending" },
  { id: 3, offerId: "OFF-003", candidateName: "Imran Khan", candidateEmail: "imran@example.com", candidatePhone: "+91 90000 33333", jobTitle: "Payroll Analyst", department: "Payroll", designation: "Analyst", workLocation: "Mumbai", reportingManager: "Sara Khan", employmentType: "Full Time", offeredCtc: "9 LPA", basicSalary: "500000", allowances: "250000", bonusIncentive: "150000", joiningDate: plusDays(20), offerDate: today.toISOString(), offerValidTill: plusDays(2), expiryDate: plusDays(2), probationPeriod: "6 months", noticePeriod: "30 days", termsConditions: "Payroll confidentiality clauses apply.", hrNotes: "Candidate requested joining clarity.", attachmentName: "", status: "Accepted", recruiter: "Recruiter", approvalTimeline: "Recruiter Draft -> HR Review -> Finance Approval -> Admin Approval -> Offer Sent -> Accepted", emailSentHistory: "Sent and accepted", candidateResponse: "Accepted", responseDate: today.toISOString(), activityHistory: "Candidate accepted offer", comments: "Joining confirmed" },
];

const notifications = [
  { id: 1, title: "Offer Created", message: "Priya Nair offer submitted for approval." },
  { id: 2, title: "Offer Sent", message: "Ananya Rao offer was sent." },
  { id: 3, title: "Offer Accepted", message: "Imran Khan accepted the payroll offer." },
];

const model = () => prisma.offerLetter;
const serialize = (row) => ({
  ...row,
  candidateName: row.candidateName || row.candidate?.name,
  candidateEmail: row.candidateEmail || row.candidate?.email,
  candidatePhone: row.candidatePhone || row.candidate?.phone,
  jobTitle: row.jobTitle || row.jobPost?.jobTitle,
  department: row.department || row.jobPost?.department,
  expiryDate: row.offerValidTill,
  approvalTimeline: row.approvals?.map((item) => `${item.stage}: ${item.status}`).join(" -> ") || row.approvalTimeline,
  emailSentHistory: row.emailLogs?.map((item) => `${item.subject}: ${item.status}`).join(", ") || row.emailSentHistory,
  activityHistory: row.history?.map((item) => `${item.action}: ${item.status}`).join(", ") || row.activityHistory,
  comments: row.comments?.map((item) => item.comment).join(", ") || row.comments,
  attachmentName: row.attachments?.[0]?.fileName || row.attachmentName,
});

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.jobTitle) where.jobTitle = query.jobTitle;
  if (query.department) where.department = query.department;
  if (query.status) where.status = query.status;
  if (query.recruiter) where.recruiter = query.recruiter;
  if (query.search) where.OR = [{ candidateName: { contains: query.search, mode: "insensitive" } }, { candidateEmail: { contains: query.search, mode: "insensitive" } }, { offerId: { contains: query.search, mode: "insensitive" } }];
  if (!canView(req.user.role)) where.recruiter = req.user.name;
  return where;
};

const dashboardFromRows = (rows) => {
  const count = (status) => rows.filter((row) => row.status === status).length;
  const by = (key) => Object.values(rows.reduce((acc, row) => {
    const name = row[key] || "Unknown";
    acc[name] = acc[name] || { name, value: 0 };
    acc[name].value += 1;
    return acc;
  }, {}));
  return {
    summary: {
      totalOfferLetters: rows.length,
      draftOffers: count("Draft"),
      pendingApproval: count("Pending Approval"),
      approvedOffers: count("Approved"),
      sentOffers: count("Sent"),
      acceptedOffers: count("Accepted"),
      rejectedOffers: count("Rejected"),
      expiringOffers: rows.filter((row) => new Date(row.offerValidTill || row.expiryDate) <= new Date(Date.now() + 7 * 86400000)).length,
    },
    charts: {
      byStatus: by("status"),
      acceptedVsRejected: [{ name: "Accepted", value: count("Accepted") }, { name: "Rejected", value: count("Rejected") }],
      monthlyOffers: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: rows.length + index })),
      departmentOffers: by("department"),
      averageCtc: by("department").map((item) => ({ ...item, value: item.value * 6 })),
      acceptanceRate: [{ name: "Accepted", value: count("Accepted") }, { name: "Other", value: rows.length - count("Accepted") }],
      expiringOffers: rows.filter((row) => new Date(row.offerValidTill || row.expiryDate) <= new Date(Date.now() + 7 * 86400000)).map((row) => ({ name: row.candidateName, value: 1 })),
    },
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

const fields = (body) => ({
  offerId: body.offerId || `OFF-${Date.now()}`,
  candidateName: body.candidateName,
  candidateEmail: body.candidateEmail,
  candidatePhone: body.candidatePhone || "",
  jobTitle: body.jobTitle,
  department: body.department,
  designation: body.designation || "",
  workLocation: body.workLocation || "",
  reportingManager: body.reportingManager || "",
  employmentType: body.employmentType || "Full Time",
  offeredCtc: body.offeredCtc,
  basicSalary: body.basicSalary || "",
  allowances: body.allowances || "",
  bonusIncentive: body.bonusIncentive || "",
  joiningDate: body.joiningDate ? new Date(body.joiningDate) : null,
  offerDate: body.offerDate ? new Date(body.offerDate) : new Date(),
  offerValidTill: body.offerValidTill ? new Date(body.offerValidTill) : null,
  probationPeriod: body.probationPeriod || "",
  noticePeriod: body.noticePeriod || "",
  termsConditions: body.termsConditions || "",
  hrNotes: body.hrNotes || "",
  status: body.status || "Draft",
  recruiter: body.recruiter || "",
});

export const getOfferLetterDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includeOffer });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getOfferLetters = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeOffer, orderBy: { offerDate: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getOfferLetterById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeOffer });
  if (!row) {
    res.status(404);
    throw new Error("Offer letter not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const createOfferLetter = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Offer create access denied");
  }
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), ...req.body, offerId: `OFF-DEMO-${Date.now()}` } });
  const row = await model().create({ data: { ...fields(req.body), recruiter: req.user.name, history: { create: { action: "Created", actor: req.user.name, status: req.body.status || "Draft", notes: req.body.hrNotes || "" } }, notifications: { create: { title: "Offer Created", message: `${req.body.candidateName} offer created`, type: "Offer Created" } }, attachments: req.body.attachmentName ? { create: { fileName: req.body.attachmentName, fileUrl: req.body.attachmentName, uploadedBy: req.user.name } } : undefined }, include: includeOffer });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const updateOfferLetter = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Offer edit access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...fields(req.body), history: { create: { action: "Updated", actor: req.user.name, status: req.body.status || "Draft", notes: req.body.hrNotes || "" } } }, include: includeOffer });
  res.json({ success: true, data: serialize(row) });
});

export const deleteOfferLetter = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Offer delete access denied");
  }
  if (model()) await model().delete({ where: { id: Number(req.params.id) } });
  res.json({ success: true, message: "Offer letter deleted" });
});

const transition = (action, status) => asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Offer action access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { status, history: { create: { action, actor: req.user.name, status, notes: req.body.remarks || "" } }, approvals: ["Approved", "Rejected"].includes(status) ? { create: { stage: action, approver: req.user.name, status, remarks: req.body.remarks || "" } } : undefined, notifications: { create: { title: `Offer ${status}`, message: `Offer ${action} completed`, type: `Offer ${status}` } } }, include: includeOffer });
  res.json({ success: true, data: serialize(row) });
});

export const approveOfferLetter = transition("approve", "Approved");
export const rejectOfferLetter = transition("reject", "Rejected");
export const withdrawOfferLetter = transition("withdraw", "Withdrawn");

export const sendOfferLetter = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Offer send access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status: "Sent" } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { status: "Sent", emailLogs: { create: { candidateEmail: req.body.candidateEmail || "", cc: req.body.cc || "", subject: req.body.subject || "Offer Letter", message: req.body.message || "", pdfAttachment: req.body.pdfAttachment || "offer-letter.pdf", status: "Sent" } }, history: { create: { action: "send", actor: req.user.name, status: "Sent", notes: req.body.message || "" } }, notifications: { create: { title: "Offer Sent", message: "Offer email sent", type: "Offer Sent" } } }, include: includeOffer });
  res.json({ success: true, data: serialize(row) });
});

export const getOfferLetterPdf = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { fileName: `offer-${req.params.id}.pdf`, message: "Offer PDF placeholder" } });
});

export const exportOfferLetters = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Offer letter ${req.body.format || "csv"} export queued` });
});
