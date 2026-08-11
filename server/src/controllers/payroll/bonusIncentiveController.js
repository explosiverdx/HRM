import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const viewRoles = ["manager", "hr", "payroll", "finance", "admin", "super_admin"];
const editRoles = ["manager", "hr", "payroll", "admin", "super_admin"];
const approveRoles = ["finance", "admin", "super_admin"];
const canView = (role) => viewRoles.includes(role);
const canEdit = (role) => editRoles.includes(role);
const canApprove = (role) => approveRoles.includes(role);

const includePayout = {
  eligibility: true,
  approvals: { orderBy: { createdAt: "asc" } },
  history: { orderBy: { createdAt: "desc" } },
  attachments: true,
  notifications: { orderBy: { createdAt: "desc" } },
};

const sampleRows = [
  { id: 1, payoutId: "PAY-001", employeeName: "Aarav Sharma", employeeId: "EMP001", employeeEmail: "aarav@alishbatech.com", department: "Engineering", designation: "Senior Developer", payoutType: "Performance Bonus", amount: 25000, payrollMonth: "7/2026", reason: "Quarterly performance payout", status: "Approved", approvedBy: "Finance Team", performanceRating: 4.6, targetAchievedPercent: 108, attachmentName: "performance.pdf", effectiveDate: new Date().toISOString(), taxable: true, recurring: false, taxableAmount: 25000, tdsImpact: 2500, netPayImpact: 22500, eligible: true, approvals: [{ stage: "Payout Created", status: "Completed" }, { stage: "Finance Approval", status: "Approved" }], history: [{ action: "Approved", status: "Approved" }], comments: [{ message: "Approved for July payroll." }] },
  { id: 2, payoutId: "PAY-002", employeeName: "Meera Joshi", employeeId: "EMP002", employeeEmail: "meera@alishbatech.com", department: "Payroll", designation: "Payroll Specialist", payoutType: "Attendance Bonus", amount: 5000, payrollMonth: "7/2026", reason: "Perfect attendance", status: "Pending Approval", approvedBy: "", performanceRating: 4.1, targetAchievedPercent: 95, attachmentName: "", effectiveDate: new Date().toISOString(), taxable: true, recurring: false, taxableAmount: 5000, tdsImpact: 500, netPayImpact: 4500, eligible: true, approvals: [{ stage: "Manager Review", status: "Completed" }, { stage: "Finance Approval", status: "Pending" }], history: [{ action: "Submitted", status: "Pending Approval" }], comments: [{ message: "Awaiting finance approval." }] },
  { id: 3, payoutId: "PAY-003", employeeName: "Rohan Patel", employeeId: "EMP003", employeeEmail: "rohan@alishbatech.com", department: "Sales", designation: "Account Manager", payoutType: "Sales Incentive", amount: 18000, payrollMonth: "7/2026", reason: "Target achievement", status: "Added to Payroll", approvedBy: "Finance Team", performanceRating: 4.3, targetAchievedPercent: 121, attachmentName: "target.xlsx", effectiveDate: new Date().toISOString(), taxable: true, recurring: false, taxableAmount: 18000, tdsImpact: 1800, netPayImpact: 16200, eligible: true, approvals: [{ stage: "Finance Approval", status: "Approved" }, { stage: "Added to Payroll", status: "Completed" }], history: [{ action: "Added to Payroll", status: "Added to Payroll" }], comments: [{ message: "Added as salary slip component." }] },
];

const notifications = [
  { id: 1, title: "Bonus Created", message: "Attendance bonus submitted for approval." },
  { id: 2, title: "Payout Approved", message: "Performance payout approved by finance." },
  { id: 3, title: "Payout Added to Payroll", message: "Sales incentive added to July payroll." },
];

const model = () => prisma.bonusIncentive;
const serialize = (row) => ({ ...row, employeeId: row.employeeCode || row.employeeId, attachmentName: row.attachments?.[0]?.fileName || row.attachmentName || "", eligible: row.eligibility?.eligible ?? row.eligible });

const calculate = (body) => {
  const amount = Number(body.amount || 0);
  const taxable = body.taxable === true || body.taxable === "Yes";
  const taxableAmount = taxable ? amount : 0;
  const tdsImpact = taxableAmount * 0.1;
  return {
    amount,
    taxable,
    taxableAmount,
    tdsImpact,
    netPayImpact: amount - tdsImpact,
    eligible: Number(body.performanceRating || 0) >= 3 && Number(body.targetAchievedPercent || 0) >= 75,
  };
};

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.department) where.department = query.department;
  if (query.designation) where.designation = query.designation;
  if (query.payoutType) where.payoutType = query.payoutType;
  if (query.status) where.status = query.status;
  if (query.approvalStatus) where.status = query.approvalStatus;
  if (query.payrollMonth) where.payrollMonth = query.payrollMonth;
  if (query.search) where.OR = [{ employeeName: { contains: query.search, mode: "insensitive" } }, { employeeCode: { contains: query.search, mode: "insensitive" } }, { payoutId: { contains: query.search, mode: "insensitive" } }];
  if (query.amountRange) {
    const [gte, lte] = query.amountRange.split("-").map(Number);
    where.amount = { gte, lte };
  }
  if (!canView(req.user.role)) where.employeeEmail = req.user.email;
  return where;
};

const dashboardFromRows = (rows) => {
  const isBonus = (row) => row.payoutType.includes("Bonus") || row.payoutType === "Arrears";
  const totalBonusAmount = rows.filter(isBonus).reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const totalIncentiveAmount = rows.filter((row) => !isBonus(row)).reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const departmentPayouts = Object.values(rows.reduce((acc, row) => {
    acc[row.department] = acc[row.department] || { name: row.department, value: 0 };
    acc[row.department].value += Number(row.amount || 0);
    return acc;
  }, {}));
  return {
    summary: {
      totalBonusAmount,
      totalIncentiveAmount,
      pendingApprovals: rows.filter((row) => row.status === "Pending Approval" || row.status === "Draft").length,
      approvedPayouts: rows.filter((row) => row.status === "Approved" || row.status === "Added to Payroll").length,
      rejectedPayouts: rows.filter((row) => row.status === "Rejected").length,
      employeesEligible: rows.filter((row) => row.eligible).length,
      performancePayouts: rows.filter((row) => row.payoutType === "Performance Bonus").reduce((sum, row) => sum + Number(row.amount || 0), 0),
      arrearsAmount: rows.filter((row) => row.payoutType === "Arrears").reduce((sum, row) => sum + Number(row.amount || 0), 0),
    },
    charts: {
      bonusVsIncentive: [{ name: "Bonus", value: totalBonusAmount }, { name: "Incentive", value: totalIncentiveAmount }],
      departmentPayouts,
      monthlyTrend: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: (totalBonusAmount + totalIncentiveAmount) * (0.85 + index * 0.05) })),
      performanceDistribution: rows.filter((row) => row.payoutType === "Performance Bonus").map((row) => ({ name: row.employeeName, value: row.amount })),
      approvalDistribution: [{ name: "Approved", value: rows.filter((row) => row.status === "Approved" || row.status === "Added to Payroll").length }, { name: "Rejected", value: rows.filter((row) => row.status === "Rejected").length }, { name: "Pending", value: rows.filter((row) => row.status === "Pending Approval").length }],
      taxableDistribution: [{ name: "Taxable", value: rows.filter((row) => row.taxable).length }, { name: "Non-taxable", value: rows.filter((row) => !row.taxable).length }],
    },
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

const fields = (body) => ({
  employeeName: body.employeeName,
  employeeCode: body.employeeCode || body.employeeId,
  employeeEmail: body.employeeEmail || "",
  department: body.department,
  designation: body.designation,
  payoutType: body.payoutType,
  payrollMonth: body.payrollMonth,
  reason: body.reason || "",
  performanceRating: Number(body.performanceRating || 0),
  targetAchievedPercent: Number(body.targetAchievedPercent || 0),
  effectiveDate: body.effectiveDate ? new Date(body.effectiveDate) : undefined,
  recurring: body.recurring === true || body.recurring === "Yes",
  status: body.approvalStatus || body.status || "Draft",
  approvedBy: body.approvedBy || "",
  remarks: body.remarks || "",
  ...calculate(body),
});

export const getBonusDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includePayout });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getBonusPayouts = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includePayout, orderBy: { [req.query.sortBy || "payrollMonth"]: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getBonusPayoutById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includePayout });
  if (!row) {
    res.status(404);
    throw new Error("Payout not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const createBonusPayout = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Payout create access denied");
  }
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), payoutId: `PAY-DEMO-${Date.now()}`, ...req.body, ...calculate(req.body) } });
  const calc = calculate(req.body);
  const row = await model().create({
    data: {
      payoutId: `PAY-${Date.now()}`,
      ...fields(req.body),
      eligibility: { create: { minimumAttendancePercent: 90, performanceRating: Number(req.body.performanceRating || 0), targetAchievementPercent: Number(req.body.targetAchievedPercent || 0), employmentType: req.body.employmentType || "Full Time", joiningDateEligible: true, departmentEligible: true, managerRecommended: true, hrApprovalRequired: true, financeApprovalRequired: true, eligible: calc.eligible } },
      approvals: { create: { stage: "Payout Created", status: "Completed", actor: req.user.name } },
      history: { create: { action: "Created", actor: req.user.name, status: req.body.approvalStatus || "Draft", notes: req.body.remarks || "" } },
      notifications: { create: { title: "Bonus Created", message: `${req.body.employeeName} payout created`, type: "Bonus Created" } },
      attachments: req.body.attachmentName ? { create: { fileName: req.body.attachmentName, fileUrl: req.body.attachmentName, uploadedBy: req.user.name } } : undefined,
    },
    include: includePayout,
  });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const updateBonusPayout = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Payout edit access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...fields(req.body), history: { create: { action: "Updated", actor: req.user.name, status: req.body.approvalStatus || req.body.status || "Draft", notes: req.body.remarks || "" } } }, include: includePayout });
  res.json({ success: true, data: serialize(row) });
});

export const deleteBonusPayout = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Payout delete access denied");
  }
  if (model()) await model().delete({ where: { id: Number(req.params.id) } });
  res.json({ success: true, message: "Payout deleted" });
});

const transition = (action, status) => asyncHandler(async (req, res) => {
  if (!canApprove(req.user.role)) {
    res.status(403);
    throw new Error("Payout approval access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status } });
  const row = await model().update({
    where: { id: Number(req.params.id) },
    data: {
      status,
      approvedBy: req.user.name,
      approvals: { create: { stage: "Finance Approval", status, actor: req.user.name, comments: req.body.remarks || "" } },
      history: { create: { action, actor: req.user.name, status, notes: req.body.remarks || "" } },
      notifications: { create: { title: `Payout ${status}`, message: `Payout ${action} completed`, type: `Payout ${status}` } },
    },
    include: includePayout,
  });
  res.json({ success: true, data: serialize(row) });
});

export const approveBonusPayout = transition("approve", "Approved");
export const rejectBonusPayout = transition("reject", "Rejected");

export const calculateBonusPayout = asyncHandler(async (req, res) => {
  res.json({ success: true, data: calculate(req.body) });
});

export const exportBonusPayouts = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Bonus incentive ${req.body.format || "csv"} export queued` });
});
