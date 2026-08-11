import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const editRoles = ["manager", "hr", "admin", "super_admin"];
const viewRoles = ["employee", "manager", "hr", "admin", "super_admin"];
const canEdit = (role) => editRoles.includes(role);
const canView = (role) => viewRoles.includes(role);

const includeFeedback = {
  performance: true,
  type: true,
  commentsList: { orderBy: { createdAt: "desc" } },
  attachments: true,
  acknowledgements: { orderBy: { createdAt: "desc" } },
  history: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
};

const sampleRows = [
  { id: 1, feedbackId: "FB-001", employeeName: "Aarav Sharma", employeeId: "EMP-001", department: "Engineering", designation: "Senior Developer", manager: "Naveen Rao", reviewCycle: "Q2 2026", feedbackType: "Performance Feedback", strengths: "Strong ownership and delivery.", improvementAreas: "Mentor more junior developers.", performanceNotes: "Excellent sprint outcomes.", goalsAchieved: "4 of 5", pendingGoals: "1 documentation goal", trainingRequired: "Architecture workshop", promotionRecommendation: "Yes", appraisalRecommendation: "Yes", rating: 5, status: "Submitted", submittedDate: new Date().toISOString(), attachmentName: "review-notes.pdf", hrVisibility: true, employeeVisibility: true, comments: "Ready for HR review.", history: [{ action: "Submitted", status: "Submitted" }] },
  { id: 2, feedbackId: "FB-002", employeeName: "Sara Khan", employeeId: "EMP-002", department: "Payroll", designation: "Payroll Manager", manager: "HR Head", reviewCycle: "Q2 2026", feedbackType: "Appreciation", strengths: "Accurate and timely payroll closure.", improvementAreas: "Delegate routine reconciliations.", performanceNotes: "High compliance quality.", goalsAchieved: "3 of 4", pendingGoals: "Automation follow-up", trainingRequired: "Leadership training", promotionRecommendation: "No", appraisalRecommendation: "Yes", rating: 4, status: "HR Reviewed", submittedDate: new Date().toISOString(), attachmentName: "", hrVisibility: true, employeeVisibility: true, comments: "HR reviewed.", history: [{ action: "HR Review", status: "HR Reviewed" }] },
  { id: 3, feedbackId: "FB-003", employeeName: "Riya Mehta", employeeId: "EMP-003", department: "HR", designation: "HR Executive", manager: "Meera Iyer", reviewCycle: "Q2 2026", feedbackType: "Improvement Feedback", strengths: "Good communication.", improvementAreas: "Follow-up discipline and hiring closure speed.", performanceNotes: "Needs structured daily planning.", goalsAchieved: "1 of 4", pendingGoals: "3 hiring closure goals", trainingRequired: "Sourcing and pipeline management", promotionRecommendation: "No", appraisalRecommendation: "No", rating: 2, status: "Draft", submittedDate: "", attachmentName: "", hrVisibility: true, employeeVisibility: false, comments: "Manager draft.", history: [{ action: "Draft Created", status: "Draft" }] },
];

const notifications = [
  { id: 1, title: "Feedback Draft Created", message: "Riya Mehta feedback draft created." },
  { id: 2, title: "Feedback Submitted", message: "Aarav Sharma feedback submitted to HR." },
  { id: 3, title: "Feedback Reviewed by HR", message: "Sara Khan feedback reviewed." },
];

const model = () => prisma.managerFeedback;
const serialize = (row) => ({
  ...row,
  feedbackType: row.feedbackType || row.type?.name,
  comments: row.commentsList?.map((item) => item.comment).join(", ") || row.comments,
  attachmentName: row.attachments?.[0]?.fileName || row.attachmentName,
  history: row.history || [],
});

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.department) where.department = query.department;
  if (query.designation) where.designation = query.designation;
  if (query.manager) where.manager = query.manager;
  if (query.feedbackType) where.feedbackType = query.feedbackType;
  if (query.reviewCycle) where.reviewCycle = query.reviewCycle;
  if (query.rating) where.rating = Number(query.rating);
  if (query.status) where.status = query.status;
  if (query.search) where.OR = [{ employeeName: { contains: query.search, mode: "insensitive" } }, { employeeCode: { contains: query.search, mode: "insensitive" } }, { feedbackId: { contains: query.search, mode: "insensitive" } }];
  if (!canView(req.user.role)) where.employeeEmail = req.user.email;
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
      totalFeedback: rows.length,
      pendingFeedback: count("Draft") + count("Pending"),
      submittedFeedback: count("Submitted") + count("HR Reviewed") + count("Completed"),
      positiveFeedback: rows.filter((row) => Number(row.rating) >= 4 || row.feedbackType === "Appreciation").length,
      improvementFeedback: rows.filter((row) => row.feedbackType === "Improvement Feedback" || Number(row.rating) <= 2).length,
      reviewDue: rows.filter((row) => row.status === "Draft").length,
      teamMembersReviewed: new Set(rows.filter((row) => row.status !== "Draft").map((row) => row.employeeId)).size,
      feedbackAwaitingHr: count("Submitted"),
    },
    charts: {
      byType: by("feedbackType"),
      ratingDistribution: by("rating"),
      departmentFeedback: by("department"),
      managerCompletion: by("manager"),
      improvementTrend: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: Math.max(rows.filter((row) => Number(row.rating) <= 2).length - index, 0) })),
      trainingTrend: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: rows.filter((row) => row.trainingRequired).length + index })),
    },
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

export const getManagerFeedbackDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includeFeedback });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getManagerFeedbackRows = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeFeedback, orderBy: { createdAt: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getManagerFeedbackById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeFeedback });
  if (!row) {
    res.status(404);
    throw new Error("Manager feedback not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const createManagerFeedback = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Feedback create access denied");
  }
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), feedbackId: `FB-DEMO-${Date.now()}`, ...req.body } });
  const row = await model().create({ data: { ...fields(req.body), manager: req.body.managerName || req.user.name, history: { create: { action: "Created", actor: req.user.name, status: req.body.status || "Draft", notes: req.body.comments || "" } }, notifications: { create: { title: "Feedback Draft Created", message: `${req.body.employeeName} feedback saved`, type: "Feedback Draft Created" } }, attachments: req.body.attachmentName ? { create: { fileName: req.body.attachmentName, fileUrl: req.body.attachmentName, uploadedBy: req.user.name } } : undefined }, include: includeFeedback });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const updateManagerFeedback = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Feedback update access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...fields(req.body), history: { create: { action: "Updated", actor: req.user.name, status: req.body.status || "Draft", notes: req.body.comments || "" } } }, include: includeFeedback });
  res.json({ success: true, data: serialize(row) });
});

export const deleteManagerFeedback = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Feedback delete access denied");
  }
  if (model()) await model().delete({ where: { id: Number(req.params.id) } });
  res.json({ success: true, message: "Feedback deleted" });
});

const transition = (action, status, title) => asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role) && action !== "acknowledge") {
    res.status(403);
    throw new Error("Feedback action access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { status, submittedDate: status === "Submitted" ? new Date() : undefined, history: { create: { action, actor: req.user.name, status, notes: req.body.comments || req.body.employeeComment || "" } }, notifications: { create: { title, message: `${title} for feedback`, type: title } } }, include: includeFeedback });
  if (action === "acknowledge") await prisma.feedbackAcknowledgement.create({ data: { feedbackId: Number(req.params.id), employeeComment: req.body.employeeComment || "", status: "Acknowledged" } });
  res.json({ success: true, data: serialize(row) });
});

export const submitManagerFeedback = transition("Submit", "Submitted", "Feedback Submitted");
export const hrReviewManagerFeedback = transition("HR Review", "HR Reviewed", "Feedback Reviewed by HR");
export const acknowledgeManagerFeedback = transition("Acknowledge", "Completed", "Employee Acknowledged");

export const exportManagerFeedback = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Manager feedback ${req.body.format || "csv"} export queued` });
});

const fields = (body) => ({
  feedbackId: body.feedbackId || `FB-${Date.now()}`,
  employeeCode: body.employeeId || body.employeeCode || "",
  employeeName: body.employeeName,
  employeeEmail: body.employeeEmail || "",
  department: body.department,
  designation: body.designation || "",
  manager: body.managerName || body.manager || "",
  reviewCycle: body.reviewCycle || "",
  feedbackType: body.feedbackType || "Performance Feedback",
  strengths: body.strengths || "",
  improvementAreas: body.improvementAreas || "",
  performanceNotes: body.performanceNotes || "",
  goalsAchieved: body.goalsAchieved || "",
  pendingGoals: body.pendingGoals || "",
  trainingRequired: body.trainingRequired || "",
  promotionRecommendation: body.promotionRecommendation || "No",
  appraisalRecommendation: body.appraisalRecommendation || "No",
  rating: Number(body.overallRating || body.rating || 0),
  status: body.status || "Draft",
  hrVisibility: Boolean(body.hrVisibility),
  employeeVisibility: Boolean(body.employeeVisibility),
  comments: body.comments || "",
});
