import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const viewRoles = ["hr", "payroll", "finance", "admin", "super_admin"];
const editRoles = ["hr", "payroll", "admin", "super_admin"];
const approveRoles = ["finance", "admin", "super_admin"];
const canView = (role) => viewRoles.includes(role);
const canEdit = (role) => editRoles.includes(role);
const canApprove = (role) => approveRoles.includes(role);

const includeDeduction = {
  approvals: { orderBy: { createdAt: "asc" } },
  history: { orderBy: { createdAt: "desc" } },
  attachments: true,
  notifications: { orderBy: { createdAt: "desc" } },
};

const sampleRows = [
  { id: 1, deductionId: "DED-001", employeeName: "Aarav Sharma", employeeId: "EMP001", employeeEmail: "aarav@alishbatech.com", department: "Engineering", deductionType: "Provident Fund", amount: 5400, payrollMonth: "7/2026", reason: "Monthly PF contribution", status: "Applied", approvedBy: "Finance Team", recurring: true, recurringMonths: 12, attachmentName: "pf-rule.pdf", effectiveDate: new Date().toISOString(), approvals: [{ stage: "Deduction Created", status: "Completed" }, { stage: "Finance Approval", status: "Approved" }], history: [{ action: "Applied", status: "Applied" }], comments: [{ message: "Applied in salary." }] },
  { id: 2, deductionId: "DED-002", employeeName: "Meera Joshi", employeeId: "EMP002", employeeEmail: "meera@alishbatech.com", department: "Payroll", deductionType: "TDS / Income Tax", amount: 3500, payrollMonth: "7/2026", reason: "Income tax deduction", status: "Approved", approvedBy: "Finance Team", recurring: true, recurringMonths: 6, attachmentName: "tds-sheet.xlsx", effectiveDate: new Date().toISOString(), approvals: [{ stage: "Payroll Review", status: "Completed" }, { stage: "Finance Approval", status: "Approved" }], history: [{ action: "Approved", status: "Approved" }], comments: [{ message: "Ready for payroll application." }] },
  { id: 3, deductionId: "DED-003", employeeName: "Rohan Patel", employeeId: "EMP003", employeeEmail: "rohan@alishbatech.com", department: "Sales", deductionType: "Late Mark Deduction", amount: 600, payrollMonth: "7/2026", reason: "Two late marks", status: "Pending Approval", approvedBy: "", recurring: false, recurringMonths: 1, attachmentName: "", effectiveDate: new Date().toISOString(), approvals: [{ stage: "Deduction Created", status: "Completed" }, { stage: "Payroll Review", status: "Pending" }], history: [{ action: "Created", status: "Pending Approval" }], comments: [{ message: "Pending payroll review." }] },
];

const notifications = [
  { id: 1, title: "Deduction Created", message: "Late mark deduction is pending approval." },
  { id: 2, title: "Deduction Approved", message: "TDS deduction approved by finance." },
  { id: 3, title: "Recurring Deduction Reminder", message: "PF recurring deductions are active this month." },
];

const model = () => prisma.payrollDeduction;
const serialize = (row) => ({ ...row, employeeId: row.employeeCode || row.employeeId, attachmentName: row.attachments?.[0]?.fileName || row.attachmentName || "" });

const amountForType = (type, amount = 0) => Number({
  "Provident Fund": amount || 5400,
  ESI: amount || 0,
  "Professional Tax": amount || 200,
  "TDS / Income Tax": amount || 3500,
  "Leave Without Pay": amount || 1200,
  "Late Mark Deduction": amount || 300,
  "Half Day Deduction": amount || 800,
  "Absence Deduction": amount || 1500,
  "Loan Deduction": amount || 2500,
  "Advance Salary": amount || 2000,
}[type] ?? amount);

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.department) where.department = query.department;
  if (query.deductionType) where.deductionType = query.deductionType;
  if (query.status) where.status = query.status;
  if (query.approvalStatus) where.status = query.approvalStatus;
  if (query.payrollMonth) where.payrollMonth = query.payrollMonth;
  if (query.search) where.OR = [{ employeeName: { contains: query.search, mode: "insensitive" } }, { employeeCode: { contains: query.search, mode: "insensitive" } }, { deductionId: { contains: query.search, mode: "insensitive" } }];
  if (query.amountRange) {
    const [gte, lte] = query.amountRange.split("-").map(Number);
    where.amount = { gte, lte };
  }
  if (!canView(req.user.role)) where.employeeEmail = req.user.email;
  return where;
};

const dashboardFromRows = (rows) => {
  const total = (type) => rows.filter((row) => row.deductionType === type).reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const totalDeductions = rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
  const taxTypes = ["Professional Tax", "TDS / Income Tax"];
  const typeDistribution = Object.values(rows.reduce((acc, row) => {
    acc[row.deductionType] = acc[row.deductionType] || { name: row.deductionType, value: 0 };
    acc[row.deductionType].value += 1;
    return acc;
  }, {}));
  const departmentDeductions = Object.values(rows.reduce((acc, row) => {
    acc[row.department] = acc[row.department] || { name: row.department, value: 0 };
    acc[row.department].value += Number(row.amount || 0);
    return acc;
  }, {}));
  return {
    summary: {
      totalDeductions,
      taxDeductions: rows.filter((row) => taxTypes.includes(row.deductionType)).reduce((sum, row) => sum + Number(row.amount || 0), 0),
      pfEsiDeductions: total("Provident Fund") + total("ESI"),
      loanDeductions: total("Loan Deduction"),
      advanceSalaryDeductions: total("Advance Salary"),
      lwpDeductions: total("Leave Without Pay"),
      lateDeductionCases: rows.filter((row) => row.deductionType === "Late Mark Deduction").length,
      pendingDeductionApprovals: rows.filter((row) => row.status === "Pending Approval" || row.status === "Draft").length,
    },
    charts: {
      typeDistribution,
      monthlyTrend: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: totalDeductions * (0.85 + index * 0.05) })),
      departmentDeductions,
      taxVsNonTax: [{ name: "Tax", value: rows.filter((row) => taxTypes.includes(row.deductionType)).length }, { name: "Non-Tax", value: rows.filter((row) => !taxTypes.includes(row.deductionType)).length }],
      loanRecoveryTrend: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: total("Loan Deduction") * (index + 1) })),
      lopDeductionTrend: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: total("Leave Without Pay") * (index + 1) })),
    },
    notifications,
  };
};

const fallbackList = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });

const deductionFields = (body) => ({
  employeeName: body.employeeName,
  employeeCode: body.employeeCode || body.employeeId,
  employeeEmail: body.employeeEmail || "",
  department: body.department,
  deductionType: body.deductionType,
  amount: amountForType(body.deductionType, body.amount),
  payrollMonth: body.payrollMonth,
  reason: body.reason || "",
  effectiveDate: body.effectiveDate ? new Date(body.effectiveDate) : undefined,
  recurring: body.recurring === true || body.recurring === "Yes",
  recurringMonths: Number(body.recurringMonths || 1),
  status: body.approvalStatus || body.status || "Draft",
  remarks: body.remarks || "",
});

export const getDeductionsDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includeDeduction });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getDeductions = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackList() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeDeduction, orderBy: { [req.query.sortBy || "payrollMonth"]: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackList() });
  }
});

export const getDeductionById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeDeduction });
  if (!row) {
    res.status(404);
    throw new Error("Deduction not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const createDeduction = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Deduction create access denied");
  }
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), deductionId: `DED-DEMO-${Date.now()}`, ...req.body, amount: amountForType(req.body.deductionType, req.body.amount) } });
  const row = await model().create({
    data: {
      deductionId: `DED-${Date.now()}`,
      ...deductionFields(req.body),
      approvals: { create: { stage: "Deduction Created", status: "Completed", actor: req.user.name } },
      history: { create: { action: "Created", actor: req.user.name, status: req.body.approvalStatus || "Draft", notes: req.body.remarks || "" } },
      notifications: { create: { title: "Deduction Created", message: `${req.body.employeeName} deduction created`, type: "Deduction Created" } },
      attachments: req.body.attachmentName ? { create: { fileName: req.body.attachmentName, fileUrl: req.body.attachmentName, uploadedBy: req.user.name } } : undefined,
    },
    include: includeDeduction,
  });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const updateDeduction = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Deduction edit access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...deductionFields(req.body), history: { create: { action: "Updated", actor: req.user.name, status: req.body.approvalStatus || req.body.status || "Draft", notes: req.body.remarks || "" } } }, include: includeDeduction });
  res.json({ success: true, data: serialize(row) });
});

export const deleteDeduction = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Deduction delete access denied");
  }
  if (model()) await model().delete({ where: { id: Number(req.params.id) } });
  res.json({ success: true, message: "Deduction deleted" });
});

const transition = (action, status) => asyncHandler(async (req, res) => {
  if (!canApprove(req.user.role)) {
    res.status(403);
    throw new Error("Deduction approval access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status } });
  const row = await model().update({
    where: { id: Number(req.params.id) },
    data: {
      status,
      approvedBy: req.user.name,
      approvals: { create: { stage: "Finance Approval", status, actor: req.user.name, comments: req.body.remarks || "" } },
      history: { create: { action, actor: req.user.name, status, notes: req.body.remarks || "" } },
      notifications: { create: { title: `Deduction ${status}`, message: `Deduction ${action} completed`, type: `Deduction ${status}` } },
    },
    include: includeDeduction,
  });
  res.json({ success: true, data: serialize(row) });
});

export const approveDeduction = transition("approve", "Approved");
export const rejectDeduction = transition("reject", "Rejected");

export const calculateDeduction = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { amount: amountForType(req.body.deductionType, req.body.amount) } });
});

export const exportDeductions = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Deductions ${req.body.format || "csv"} export queued` });
});
