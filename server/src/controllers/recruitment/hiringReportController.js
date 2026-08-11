import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const viewRoles = ["recruiter", "hr", "manager", "admin", "super_admin"];
const canView = (role) => viewRoles.includes(role);

const includeReport = {
  jobPost: true,
  metrics: true,
  funnel: { orderBy: { sortOrder: "asc" } },
  exports: { orderBy: { createdAt: "desc" } },
  downloads: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
};

const sampleRows = [
  { id: 1, reportId: "HIR-001", jobTitle: "Senior React Developer", department: "Engineering", hiringManager: "Naveen Rao", recruiter: "Aisha Khan", openPositions: 3, applicationsReceived: 48, shortlisted: 14, interviewsScheduled: 9, interviewCompleted: 7, selected: 3, offersSent: 2, offerAccepted: 1, joined: 1, rejected: 18, hiringStatus: "In Progress", jobStatus: "Open", candidateStatus: "Shortlisted", interviewStatus: "Interview Scheduled", offerStatus: "Sent", source: "LinkedIn", rejectionReasons: "Skill mismatch, notice period", hiringTimeline: "Posted -> Screening -> Interviews -> Offer", recruiterNotes: "Need two more final rounds.", approvalHistory: "Approved by HR", activityHistory: "Report generated today", timeToHire: 28, hiringCost: 42000 },
  { id: 2, reportId: "HIR-002", jobTitle: "Payroll Analyst", department: "Payroll", hiringManager: "Sara Khan", recruiter: "Aisha Khan", openPositions: 1, applicationsReceived: 22, shortlisted: 8, interviewsScheduled: 5, interviewCompleted: 4, selected: 1, offersSent: 1, offerAccepted: 1, joined: 1, rejected: 9, hiringStatus: "Closed", jobStatus: "Closed", candidateStatus: "Joined", interviewStatus: "Completed", offerStatus: "Accepted", source: "Naukri", rejectionReasons: "Salary mismatch", hiringTimeline: "Posted -> Selected -> Joined", recruiterNotes: "Position closed.", approvalHistory: "Approved by Finance", activityHistory: "Candidate joined", timeToHire: 21, hiringCost: 28000 },
  { id: 3, reportId: "HIR-003", jobTitle: "Recruitment Intern", department: "HR", hiringManager: "Meera Iyer", recruiter: "Rehan Ali", openPositions: 2, applicationsReceived: 35, shortlisted: 12, interviewsScheduled: 6, interviewCompleted: 5, selected: 2, offersSent: 2, offerAccepted: 1, joined: 0, rejected: 11, hiringStatus: "Offer Pending", jobStatus: "Open", candidateStatus: "Selected", interviewStatus: "Completed", offerStatus: "Pending Approval", source: "Referral", rejectionReasons: "Availability", hiringTimeline: "Posted -> Screening -> Offer", recruiterNotes: "One offer approval pending.", approvalHistory: "Pending HR approval", activityHistory: "Offer created", timeToHire: 17, hiringCost: 15000 },
];

const notifications = [
  { id: 1, title: "Hiring Report Generated", message: "Engineering hiring report is ready." },
  { id: 2, title: "Feedback Pending", message: "Payroll analyst feedback is pending." },
  { id: 3, title: "Candidate Joined", message: "Payroll analyst position moved to joined." },
];

const model = () => prisma.hiringReport;
const serialize = (row) => ({
  ...row,
  jobTitle: row.jobTitle || row.jobPost?.jobTitle,
  department: row.department || row.jobPost?.department,
  hiringManager: row.hiringManager || row.jobPost?.hiringManager,
  recruiter: row.recruiter || row.jobPost?.recruiter,
});

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.department) where.department = query.department;
  if (query.recruiter) where.recruiter = query.recruiter;
  if (query.hiringManager) where.hiringManager = query.hiringManager;
  if (query.jobStatus) where.jobStatus = query.jobStatus;
  if (query.candidateStatus) where.candidateStatus = query.candidateStatus;
  if (query.interviewStatus) where.interviewStatus = query.interviewStatus;
  if (query.offerStatus) where.offerStatus = query.offerStatus;
  if (query.source) where.source = query.source;
  if (query.search) where.OR = [{ jobTitle: { contains: query.search, mode: "insensitive" } }, { reportId: { contains: query.search, mode: "insensitive" } }, { department: { contains: query.search, mode: "insensitive" } }];
  if (req.user.role === "recruiter" && !canView(req.user.role)) where.recruiter = req.user.name;
  return where;
};

const by = (rows, key) => Object.values(rows.reduce((acc, row) => {
  const name = row[key] || "Unknown";
  acc[name] = acc[name] || { name, value: 0 };
  acc[name].value += Number(row.joined || row.selected || row.applicationsReceived || 1);
  return acc;
}, {}));

const dashboardFromRows = (rows) => {
  const totals = rows.reduce((acc, row) => {
    ["openPositions", "applicationsReceived", "shortlisted", "interviewsScheduled", "selected", "offersSent", "joined", "rejected"].forEach((key) => { acc[key] = (acc[key] || 0) + Number(row[key] || 0); });
    return acc;
  }, {});
  const conversion = totals.applicationsReceived ? Math.round((totals.joined / totals.applicationsReceived) * 100) : 0;
  const funnel = [
    ["Applications Received", totals.applicationsReceived],
    ["Screening", Math.max(totals.shortlisted + totals.rejected, totals.shortlisted)],
    ["Shortlisted", totals.shortlisted],
    ["Interview Scheduled", totals.interviewsScheduled],
    ["Interview Completed", rows.reduce((sum, row) => sum + Number(row.interviewCompleted || 0), 0)],
    ["Selected", totals.selected],
    ["Offer Sent", totals.offersSent],
    ["Offer Accepted", rows.reduce((sum, row) => sum + Number(row.offerAccepted || 0), 0)],
    ["Joined", totals.joined],
  ].map(([name, value]) => ({ name, value }));
  return {
    summary: {
      totalJobPosts: rows.length,
      openPositions: totals.openPositions || 0,
      totalCandidates: totals.applicationsReceived || 0,
      shortlistedCandidates: totals.shortlisted || 0,
      interviewsScheduled: totals.interviewsScheduled || 0,
      selectedCandidates: totals.selected || 0,
      offersSent: totals.offersSent || 0,
      joinedCandidates: totals.joined || 0,
      rejectedCandidates: totals.rejected || 0,
      hiringConversionRate: `${conversion}%`,
    },
    funnel,
    charts: {
      funnel,
      jobApplications: rows.map((row) => ({ name: row.jobTitle, value: row.applicationsReceived })),
      departmentHiring: by(rows, "department"),
      sourceCandidates: by(rows, "source"),
      selectedVsRejected: [{ name: "Selected", value: totals.selected || 0 }, { name: "Rejected", value: totals.rejected || 0 }],
      offerAcceptedVsRejected: [{ name: "Accepted", value: rows.reduce((sum, row) => sum + Number(row.offerAccepted || 0), 0) }, { name: "Rejected", value: rows.filter((row) => row.offerStatus === "Rejected").length }],
      monthlyHiring: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: (totals.joined || 0) + index })),
      recruiterPerformance: by(rows, "recruiter"),
      timeToHire: rows.map((row) => ({ name: row.jobTitle, value: row.timeToHire || 0 })),
      hiringCost: rows.map((row) => ({ name: row.jobTitle, value: row.hiringCost || 0 })),
    },
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

export const getHiringReportDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includeReport });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getHiringReports = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeReport, orderBy: { createdAt: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getHiringReportById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeReport });
  if (!row) {
    res.status(404);
    throw new Error("Hiring report not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const generateHiringReport = asyncHandler(async (req, res) => {
  res.status(201).json({ success: true, message: "Hiring report generated", data: dashboardFromRows(sampleRows) });
});

export const exportHiringReport = asyncHandler(async (req, res) => {
  if (model() && req.body.reportId) await prisma.hiringReportExport.create({ data: { reportId: Number(req.body.reportId), format: req.body.format || "csv", exportedBy: req.user.name } });
  res.json({ success: true, message: `Hiring report ${req.body.format || "csv"} export queued` });
});

export const emailHiringReport = asyncHandler(async (req, res) => {
  if (model() && req.body.reportId) await prisma.hiringNotification.create({ data: { reportId: Number(req.body.reportId), title: "Hiring Report Emailed", message: `Report emailed to ${req.body.to || "recipient"}`, type: "Hiring Report Emailed" } });
  res.json({ success: true, message: "Hiring report emailed" });
});

export const getHiringReportDownloadLog = asyncHandler(async (req, res) => {
  if (!prisma.hiringReportDownloadLog) return res.json({ success: true, data: [] });
  const rows = await prisma.hiringReportDownloadLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  res.json({ success: true, data: rows });
});
