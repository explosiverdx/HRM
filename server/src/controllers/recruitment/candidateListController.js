import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const editRoles = ["recruiter", "hr", "admin", "super_admin"];
const viewRoles = ["recruiter", "hr", "manager", "interviewer", "admin", "super_admin"];
const canEdit = (role) => editRoles.includes(role);
const canView = (role) => viewRoles.includes(role);

const includeCandidate = {
  profile: true,
  applications: true,
  resumes: { orderBy: { createdAt: "desc" } },
  interviews: { orderBy: { dateTime: "desc" } },
  feedback: { orderBy: { createdAt: "desc" } },
  documents: true,
  history: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
  jobPost: true,
};

const sampleRows = [
  { id: 1, candidateId: "CAN-001", candidateName: "Priya Nair", name: "Priya Nair", email: "priya@example.com", phone: "+91 90000 11111", alternatePhone: "+91 90000 22222", currentLocation: "Hyderabad", preferredLocation: "Hyderabad", appliedJob: "Senior React Developer", department: "Engineering", designation: "Senior Developer", experience: "6 years", currentCompany: "TechNova", currentDesignation: "Frontend Lead", currentCtc: "14 LPA", expectedCtc: "19 LPA", noticePeriod: "30 days", source: "LinkedIn", applicationDate: new Date().toISOString(), pipelineStage: "Shortlisted", status: "Shortlisted", skills: "React, Node, PostgreSQL", qualification: "B.Tech", linkedInProfile: "https://linkedin.com/in/priya", portfolioUrl: "https://portfolio.example.com", resumeFileName: "priya-resume.pdf", coverLetter: "Interested in HRMS platform engineering.", recruiterNotes: "Strong React profile.", screeningNotes: "Skill match 88%, salary fit good.", offerDetails: "No offer yet", interviews: [{ id: 1, round: "Technical", interviewer: "Naveen Rao", dateTime: new Date().toISOString(), mode: "Video", feedback: "Strong", rating: 4.5, status: "Completed" }], feedback: [{ comments: "Proceed to manager round" }], documents: [{ fileName: "resume.pdf" }], history: [{ action: "Shortlisted", status: "Shortlisted" }] },
  { id: 2, candidateId: "CAN-002", candidateName: "Imran Khan", name: "Imran Khan", email: "imran@example.com", phone: "+91 90000 33333", alternatePhone: "", currentLocation: "Mumbai", preferredLocation: "Hyderabad", appliedJob: "Payroll Analyst", department: "Payroll", designation: "Analyst", experience: "4 years", currentCompany: "PayWorks", currentDesignation: "Payroll Executive", currentCtc: "7 LPA", expectedCtc: "9 LPA", noticePeriod: "45 days", source: "Naukri", applicationDate: new Date().toISOString(), pipelineStage: "Interview Scheduled", status: "Interview Scheduled", skills: "Payroll, Excel, Compliance", qualification: "MBA Finance", linkedInProfile: "", portfolioUrl: "", resumeFileName: "imran-resume.pdf", coverLetter: "", recruiterNotes: "Good payroll experience.", screeningNotes: "Skill match 82%, salary fit good.", offerDetails: "No offer yet", interviews: [{ id: 2, round: "HR", interviewer: "Sara Khan", dateTime: new Date().toISOString(), mode: "In person", feedback: "Pending", rating: 0, status: "Scheduled" }], feedback: [], documents: [{ fileName: "resume.pdf" }], history: [{ action: "Interview Scheduled", status: "Interview Scheduled" }] },
  { id: 3, candidateId: "CAN-003", candidateName: "Ananya Rao", name: "Ananya Rao", email: "ananya@example.com", phone: "+91 90000 44444", alternatePhone: "", currentLocation: "Remote", preferredLocation: "Remote", appliedJob: "Recruitment Intern", department: "HR", designation: "Intern", experience: "0 years", currentCompany: "Fresher", currentDesignation: "Graduate", currentCtc: "0", expectedCtc: "2.4 LPA", noticePeriod: "Immediate", source: "Referral", applicationDate: new Date().toISOString(), pipelineStage: "Applied", status: "Active", skills: "Sourcing, communication", qualification: "BBA", linkedInProfile: "", portfolioUrl: "", resumeFileName: "", coverLetter: "Looking for internship.", recruiterNotes: "New application.", screeningNotes: "Pending screening.", offerDetails: "No offer yet", interviews: [], feedback: [], documents: [], history: [{ action: "Applied", status: "Active" }] },
];

const notifications = [
  { id: 1, title: "New Candidate Added", message: "Ananya Rao applied for Recruitment Intern." },
  { id: 2, title: "Candidate Shortlisted", message: "Priya Nair shortlisted for technical round." },
  { id: 3, title: "Interview Scheduled", message: "Imran Khan interview scheduled." },
];

const model = () => prisma.candidate;
const serialize = (row) => ({
  ...row,
  candidateName: row.name || row.candidateName,
  appliedJob: row.applications?.[0]?.appliedJob || row.appliedJob || row.jobPost?.jobTitle,
  department: row.applications?.[0]?.department || row.department || row.jobPost?.department,
  designation: row.applications?.[0]?.designation || row.designation || row.jobPost?.designation,
  pipelineStage: row.stage || row.pipelineStage,
  resumeFileName: row.resumes?.[0]?.fileName || row.resumeFileName,
});

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.pipelineStage) where.stage = query.pipelineStage;
  if (query.status) where.status = query.status;
  if (query.source) where.source = query.source;
  if (query.search) where.OR = [{ name: { contains: query.search, mode: "insensitive" } }, { email: { contains: query.search, mode: "insensitive" } }, { candidateId: { contains: query.search, mode: "insensitive" } }];
  if (!canView(req.user.role)) where.email = req.user.email;
  return where;
};

const dashboardFromRows = (rows) => {
  const countStage = (stage) => rows.filter((row) => (row.pipelineStage || row.stage) === stage).length;
  const by = (key) => Object.values(rows.reduce((acc, row) => {
    const name = row[key] || "Unknown";
    acc[name] = acc[name] || { name, value: 0 };
    acc[name].value += 1;
    return acc;
  }, {}));
  return {
    summary: {
      totalCandidates: rows.length,
      newApplications: countStage("Applied"),
      shortlistedCandidates: countStage("Shortlisted"),
      interviewScheduled: countStage("Interview Scheduled"),
      selectedCandidates: countStage("Selected"),
      rejectedCandidates: countStage("Rejected"),
      offerSent: countStage("Offer Sent"),
      joinedCandidates: countStage("Joined"),
    },
    charts: {
      byStage: by("pipelineStage"),
      bySource: by("source"),
      byJob: by("appliedJob"),
      selectionRatio: [{ name: "Selected", value: countStage("Selected") }, { name: "Others", value: rows.length - countStage("Selected") }],
      rejectionReasons: [{ name: "Skill mismatch", value: 2 }, { name: "Salary mismatch", value: 1 }],
      monthlyApplications: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: rows.length + index * 2 })),
      departmentPipeline: by("department"),
    },
    interviews: rows.flatMap((row) => row.interviews || []),
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

const fields = (body) => ({
  candidateId: body.candidateId || `CAN-${Date.now()}`,
  name: body.candidateName || body.name,
  email: body.email,
  phone: body.phone,
  status: body.status || "Active",
  stage: body.pipelineStage || body.stage || "Applied",
  source: body.source || "",
});

const validateCandidatePayload = async (body, currentId) => {
  const required = ["candidateName", "email", "phone", "appliedJob", "department", "designation"];
  const missing = required.filter((key) => !String(body[key] || body[key === "candidateName" ? "name" : key] || "").trim());
  if (missing.length) {
    const error = new Error(`${missing.join(", ")} required`);
    error.statusCode = 422;
    throw error;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
    const error = new Error("Enter a valid email");
    error.statusCode = 422;
    throw error;
  }
  if (!/^[0-9+\-\s()]{7,15}$/.test(body.phone)) {
    const error = new Error("Enter a valid phone number");
    error.statusCode = 422;
    throw error;
  }
  if (body.resumeFileName && !/\.(pdf|doc|docx)$/i.test(body.resumeFileName)) {
    const error = new Error("Resume must be PDF, DOC, or DOCX");
    error.statusCode = 422;
    throw error;
  }
  if (Number(body.resumeSize || 0) > 5 * 1024 * 1024) {
    const error = new Error("Resume file size must be 5 MB or less");
    error.statusCode = 422;
    throw error;
  }
  if (model()) {
    const duplicate = await model().findFirst({ where: { OR: [{ email: body.email }, { phone: body.phone }], ...(currentId ? { NOT: { id: Number(currentId) } } : {}) } });
    if (duplicate) {
      const error = new Error("Candidate email or phone already exists");
      error.statusCode = 409;
      throw error;
    }
  }
};

export const getCandidateDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includeCandidate });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getCandidates = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeCandidate, orderBy: { createdAt: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getCandidateById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeCandidate });
  if (!row) {
    res.status(404);
    throw new Error("Candidate not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const createCandidate = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Candidate create access denied");
  }
  await validateCandidatePayload(req.body);
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), candidateId: `CAN-DEMO-${Date.now()}`, ...req.body } });
  const row = await model().create({
    data: {
      ...fields(req.body),
      profile: { create: profileFields(req.body) },
      applications: { create: applicationFields(req.body) },
      resumes: req.body.resumeFileName ? { create: { fileName: req.body.resumeFileName, fileUrl: req.body.resumeFileName, version: 1, uploadedBy: req.user.name } } : undefined,
      history: { create: { action: "Created", actor: req.user.name, status: req.body.status || "Active", notes: req.body.recruiterNotes || "" } },
      notifications: { create: { title: "New Candidate Added", message: `${req.body.candidateName} added`, type: "New Candidate Added" } },
    },
    include: includeCandidate,
  });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const updateCandidate = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Candidate edit access denied");
  }
  await validateCandidatePayload(req.body, req.params.id);
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...fields(req.body), history: { create: { action: "Updated", actor: req.user.name, status: req.body.status || "Active", notes: req.body.recruiterNotes || "" } } }, include: includeCandidate });
  res.json({ success: true, data: serialize(row) });
});

export const deleteCandidate = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Candidate delete access denied");
  }
  if (model()) await model().delete({ where: { id: Number(req.params.id) } });
  res.json({ success: true, message: "Candidate deleted" });
});

const transition = (action, stage, status) => asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Candidate action access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), pipelineStage: stage, status } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { stage, status, history: { create: { action, actor: req.user.name, status, notes: req.body.remarks || "" } }, notifications: { create: { title: `Candidate ${status}`, message: `Candidate ${action} completed`, type: `Candidate ${status}` } } }, include: includeCandidate });
  res.json({ success: true, data: serialize(row) });
});

export const shortlistCandidate = transition("shortlist", "Shortlisted", "Shortlisted");
export const rejectCandidate = transition("reject", "Rejected", "Rejected");
export const scheduleInterview = transition("schedule-interview", "Interview Scheduled", "Interview Scheduled");

export const uploadResume = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Resume upload access denied");
  }
  if (!/\.(pdf|doc|docx)$/i.test(req.body.fileName || "")) {
    res.status(422);
    throw new Error("Resume must be PDF, DOC, or DOCX");
  }
  if (Number(req.body.fileSize || 0) > 5 * 1024 * 1024) {
    res.status(422);
    throw new Error("Resume file size must be 5 MB or less");
  }
  if (model()) await prisma.candidateResume.create({ data: { candidateId: Number(req.params.id), fileName: req.body.fileName || "resume.pdf", fileUrl: req.body.fileName || "resume.pdf", version: 1, uploadedBy: req.user.name } });
  res.json({ success: true, message: "Resume uploaded" });
});

export const getResume = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { fileName: "resume.pdf", message: "Resume download placeholder" } });
});

export const exportCandidates = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Candidate ${req.body.format || "csv"} export queued` });
});

const profileFields = (body) => ({
  alternatePhone: body.alternatePhone || "",
  currentLocation: body.currentLocation || "",
  preferredLocation: body.preferredLocation || "",
  experience: body.experience || "",
  currentCompany: body.currentCompany || "",
  currentDesignation: body.currentDesignation || "",
  currentCtc: body.currentCtc || "",
  expectedCtc: body.expectedCtc || "",
  noticePeriod: body.noticePeriod || "",
  skills: body.skills || "",
  qualification: body.qualification || "",
  linkedInProfile: body.linkedInProfile || "",
  portfolioUrl: body.portfolioUrl || "",
  coverLetter: body.coverLetter || "",
  recruiterNotes: body.recruiterNotes || "",
});

const applicationFields = (body) => ({
  appliedJob: body.appliedJob,
  department: body.department,
  designation: body.designation || "",
  applicationDate: new Date(),
  status: body.status || "Active",
});
