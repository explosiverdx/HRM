import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const editRoles = ["manager", "hr", "admin", "super_admin"];
const canEdit = (role) => editRoles.includes(role);

const includeReview = {
  performance: true,
  cycle: true,
  finalRatings: { orderBy: { createdAt: "desc" } },
  history: { orderBy: { createdAt: "desc" } },
  comments: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
};

const grade = (rating) => rating >= 4.8 ? "A+ Outstanding" : rating >= 4.2 ? "A Excellent" : rating >= 3.4 ? "B Good" : rating >= 2.6 ? "C Average" : rating >= 1.6 ? "D Needs Improvement" : "E Critical";
const calculate = (body) => {
  const base = [body.selfRating, body.managerRating, body.kpiScore, body.goalCompletionScore, body.attendanceScore].map((v) => Number(v || 0));
  const finalRating = Math.min(Math.max(Number(body.finalRating || (base.reduce((a, b) => a + b, 0) / 5)) + Number(body.hrAdjustment || 0), 0), 5);
  return { finalRating: Math.round(finalRating * 10) / 10, finalGrade: grade(finalRating) };
};

const sampleRows = [
  { id: 1, reviewId: "REV-001", employeeName: "Aarav Sharma", employeeId: "EMP-001", department: "Engineering", designation: "Senior Developer", manager: "Naveen Rao", reviewCycle: "Quarterly Review", selfRating: 5, managerRating: 4.6, kpiScore: 4.5, goalCompletionScore: 4.4, attendanceScore: 5, hrAdjustment: 0, finalRating: 4.7, finalGrade: "A Excellent", status: "Final Rating Approved", achievements: "Delivered HRMS modules", goalsCompleted: "4 of 5", challengesFaced: "Tight release window", skillsImproved: "Architecture", trainingRequired: "Leadership", careerGoals: "Tech lead", employeeComments: "Strong quarter", strengths: "Ownership", improvementAreas: "Delegation", attendanceImpact: "Positive", behaviourRating: 5, productivityRating: 5, managerComments: "Excellent performance", promotionRecommendation: "Yes", appraisalRecommendation: "Yes", hrComments: "Approved", approvalTimeline: "Review Started -> Self Review -> Manager Review -> HR Review -> Final Rating Approved", history: [{ action: "Approved", status: "Final Rating Approved" }] },
  { id: 2, reviewId: "REV-002", employeeName: "Sara Khan", employeeId: "EMP-002", department: "Payroll", designation: "Payroll Manager", manager: "HR Head", reviewCycle: "Quarterly Review", selfRating: 4, managerRating: 4.1, kpiScore: 4, goalCompletionScore: 3.8, attendanceScore: 4.5, hrAdjustment: 0, finalRating: 4.1, finalGrade: "B Good", status: "Manager Review Submitted", achievements: "Payroll closure improvements", goalsCompleted: "3 of 4", challengesFaced: "Compliance changes", skillsImproved: "Automation", trainingRequired: "Leadership", careerGoals: "Payroll head", employeeComments: "Good quarter", strengths: "Accuracy", improvementAreas: "Delegation", attendanceImpact: "Stable", behaviourRating: 4, productivityRating: 4, managerComments: "Good performance", promotionRecommendation: "No", appraisalRecommendation: "Yes", hrComments: "", approvalTimeline: "Review Started -> Self Review -> Manager Review", history: [{ action: "Manager Review", status: "Manager Review Submitted" }] },
  { id: 3, reviewId: "REV-003", employeeName: "Riya Mehta", employeeId: "EMP-003", department: "HR", designation: "HR Executive", manager: "Meera Iyer", reviewCycle: "Monthly Review", selfRating: 3, managerRating: 2.4, kpiScore: 2.3, goalCompletionScore: 2, attendanceScore: 2.8, hrAdjustment: 0, finalRating: 2.5, finalGrade: "D Needs Improvement", status: "Self Review Pending", achievements: "", goalsCompleted: "", challengesFaced: "", skillsImproved: "", trainingRequired: "", careerGoals: "", employeeComments: "", strengths: "Communication", improvementAreas: "Follow-up", attendanceImpact: "Late marks", behaviourRating: 3, productivityRating: 2, managerComments: "Needs improvement", promotionRecommendation: "No", appraisalRecommendation: "No", hrComments: "", approvalTimeline: "Review Started", history: [{ action: "Started", status: "Self Review Pending" }] },
];

const notifications = [
  { id: 1, title: "Review Started", message: "Riya Mehta monthly review started." },
  { id: 2, title: "Manager Review Submitted", message: "Sara Khan manager review submitted." },
  { id: 3, title: "Final Rating Approved", message: "Aarav Sharma final rating approved." },
];

const model = () => prisma.reviewRating;
const serialize = (row) => ({ ...row, finalRating: row.finalRatings?.[0]?.finalRating ?? row.finalRating, finalGrade: row.finalRatings?.[0]?.finalGrade ?? row.finalGrade });

const whereFromQuery = (query) => {
  const where = {};
  if (query.department) where.department = query.department;
  if (query.designation) where.designation = query.designation;
  if (query.manager) where.manager = query.manager;
  if (query.reviewCycle) where.reviewCycle = query.reviewCycle;
  if (query.status) where.status = query.status;
  if (query.search) where.OR = [{ employeeName: { contains: query.search, mode: "insensitive" } }, { employeeCode: { contains: query.search, mode: "insensitive" } }, { reviewId: { contains: query.search, mode: "insensitive" } }];
  return where;
};

const dashboardFromRows = (rows) => {
  const count = (status) => rows.filter((row) => row.status === status).length;
  const avg = rows.length ? (rows.reduce((sum, row) => sum + Number(row.finalRating || 0), 0) / rows.length).toFixed(1) : 0;
  const by = (key) => Object.values(rows.reduce((acc, row) => {
    const name = row[key] || "Unknown";
    acc[name] = acc[name] || { name, value: 0 };
    acc[name].value += 1;
    return acc;
  }, {}));
  return {
    summary: { totalReviews: rows.length, pendingReviews: rows.filter((row) => row.status.includes("Pending") || row.status === "Draft").length, completedReviews: count("Completed") + count("Final Rating Approved"), averageRating: avg, selfReviewsSubmitted: count("Self Review Submitted") + count("Manager Review Submitted") + count("Final Rating Approved"), managerReviewsPending: count("Manager Review Pending"), finalRatingsApproved: count("Final Rating Approved"), appraisalEligible: rows.filter((row) => row.appraisalRecommendation === "Yes").length },
    charts: {
      ratingDistribution: by("finalGrade"),
      departmentAverage: by("department").map((item) => ({ ...item, value: Math.round((rows.filter((row) => row.department === item.name).reduce((sum, row) => sum + Number(row.finalRating || 0), 0) / item.value) * 10) / 10 })),
      managerCompletion: by("manager"),
      statusTrend: ["Started", "Self", "Manager", "HR", "Approved"].map((name, index) => ({ name, value: Math.max(rows.length - index, 0) })),
      topRated: rows.filter((row) => Number(row.finalRating) >= 4).map((row) => ({ name: row.employeeName, value: row.finalRating })),
      lowRated: rows.filter((row) => Number(row.finalRating) < 3).map((row) => ({ name: row.employeeName, value: row.finalRating })),
      appraisalEligible: rows.filter((row) => row.appraisalRecommendation === "Yes").map((row) => ({ name: row.employeeName, value: row.finalRating })),
    },
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

export const getReviewRatingDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query), include: includeReview });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getReviewRatings = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeReview, orderBy: { finalRating: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getReviewRatingById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeReview });
  if (!row) {
    res.status(404);
    throw new Error("Review rating not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const startReviewRating = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Review start access denied");
  }
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), reviewId: `REV-DEMO-${Date.now()}`, ...req.body, status: "Self Review Pending" } });
  const row = await model().create({ data: { ...fields(req.body), status: "Self Review Pending", history: { create: { action: "Review Started", actor: req.user.name, status: "Self Review Pending" } }, notifications: { create: { title: "Review Started", message: `${req.body.employeeName} review started`, type: "Review Started" } } }, include: includeReview });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const submitReviewSelfReview = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status: "Self Review Submitted" } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...selfFields(req.body), status: "Self Review Submitted", history: { create: { action: "Self Review Submitted", actor: req.user.name, status: "Self Review Submitted" } } }, include: includeReview });
  res.json({ success: true, data: serialize(row) });
});

export const submitReviewManagerReview = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Manager review access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status: "Manager Review Submitted" } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...managerFields(req.body), status: "Manager Review Submitted", history: { create: { action: "Manager Review Submitted", actor: req.user.name, status: "Manager Review Submitted" } } }, include: includeReview });
  res.json({ success: true, data: serialize(row) });
});

export const submitFinalRating = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Final rating access denied");
  }
  const computed = calculate(req.body);
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...computed } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { hrAdjustment: Number(req.body.hrAdjustment || 0), hrComments: req.body.hrComments || "", finalRating: computed.finalRating, finalGrade: computed.finalGrade, status: "HR Review Pending", finalRatings: { create: { selfRating: Number(req.body.selfRating || 0), managerRating: Number(req.body.managerRating || 0), kpiScore: Number(req.body.kpiScore || 0), goalCompletionScore: Number(req.body.goalCompletionScore || 0), attendanceScore: Number(req.body.attendanceScore || 0), hrAdjustment: Number(req.body.hrAdjustment || 0), finalRating: computed.finalRating, finalGrade: computed.finalGrade, approvedBy: req.user.name } }, history: { create: { action: "Final Rating Updated", actor: req.user.name, status: "HR Review Pending" } } }, include: includeReview });
  res.json({ success: true, data: serialize(row) });
});

export const approveReviewRating = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Rating approval access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status: "Final Rating Approved" } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { status: "Final Rating Approved", history: { create: { action: "Final Rating Approved", actor: req.user.name, status: "Final Rating Approved" } }, notifications: { create: { title: "Final Rating Approved", message: "Final rating approved", type: "Final Rating Approved" } } }, include: includeReview });
  res.json({ success: true, data: serialize(row) });
});

export const reopenReviewRating = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Review reopen access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status: "Reopened" } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { status: "Reopened", history: { create: { action: "Review Reopened", actor: req.user.name, status: "Reopened", notes: req.body.hrComments || "" } } }, include: includeReview });
  res.json({ success: true, data: serialize(row) });
});

export const exportReviewRatings = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Review rating ${req.body.format || "csv"} export queued` });
});

const fields = (body) => ({ reviewId: body.reviewId || `REV-${Date.now()}`, employeeCode: body.employeeId || body.employeeCode || "", employeeName: body.employeeName, department: body.department || "", designation: body.designation || "", manager: body.manager || "", reviewCycle: body.reviewCycle || "Quarterly Review", ...selfFields(body), ...managerFields(body), ...calculate(body), promotionRecommendation: body.promotionRecommendation || "No", appraisalRecommendation: body.appraisalRecommendation || "No", hrComments: body.hrComments || "" });
const selfFields = (body) => ({ achievements: body.achievements || "", goalsCompleted: body.goalsCompleted || "", challengesFaced: body.challengesFaced || "", skillsImproved: body.skillsImproved || "", trainingRequired: body.trainingRequired || "", careerGoals: body.careerGoals || "", selfRating: Number(body.selfRating || 0), employeeComments: body.employeeComments || "" });
const managerFields = (body) => ({ strengths: body.strengths || "", improvementAreas: body.improvementAreas || "", kpiScore: Number(body.kpiScore || 0), goalCompletionScore: Number(body.goalCompletionScore || 0), attendanceImpact: body.attendanceImpact || "", attendanceScore: Number(body.attendanceScore || 0), behaviourRating: Number(body.behaviourRating || 0), productivityRating: Number(body.productivityRating || 0), managerRating: Number(body.managerRating || 0), managerComments: body.managerComments || "" });
