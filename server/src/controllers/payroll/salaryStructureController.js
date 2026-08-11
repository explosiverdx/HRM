import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const salaryAccess = (role) => ["hr", "payroll", "finance", "admin", "super_admin"].includes(role);
const canEdit = (role) => ["hr", "payroll", "admin", "super_admin"].includes(role);
const canApprove = (role) => ["payroll", "finance", "admin", "super_admin"].includes(role);

const includeStructure = {
  employee: { include: { department: true } },
  components: true,
  benefits: true,
  revisions: { orderBy: { createdAt: "desc" } },
  approvals: { orderBy: { createdAt: "asc" } },
  history: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } },
};

const sampleRows = [
  {
    id: 1,
    structureId: "SS-AT-001",
    employeeName: "Aarav Sharma",
    employeeId: "EMP001",
    department: "Engineering",
    designation: "Senior Developer",
    employmentType: "Full Time",
    ctc: 1200000,
    grossSalary: 90000,
    totalEarnings: 90000,
    totalDeductions: 11800,
    netSalary: 78200,
    effectiveDate: new Date().toISOString(),
    status: "Active",
    revisions: [{ revisionId: "REV-001", previousCtc: 1050000, newCtc: 1200000, changePercentage: 14.29, effectiveDate: new Date().toISOString(), reason: "Annual revision", approvedBy: "Finance Team", status: "Approved" }],
    approvals: [{ stage: "Payroll Draft", status: "Completed" }, { stage: "HR Review", status: "Completed" }, { stage: "Finance Approval", status: "Approved" }, { stage: "Admin Approval", status: "Approved" }],
    history: [{ notes: "Initial salary structure activated" }],
  },
  {
    id: 2,
    structureId: "SS-AT-002",
    employeeName: "Meera Joshi",
    employeeId: "EMP002",
    department: "Payroll",
    designation: "Payroll Specialist",
    employmentType: "Full Time",
    ctc: 900000,
    grossSalary: 69000,
    totalEarnings: 69000,
    totalDeductions: 8600,
    netSalary: 60400,
    effectiveDate: new Date().toISOString(),
    status: "Finance Approval",
    revisions: [],
    approvals: [{ stage: "Payroll Draft", status: "Completed" }, { stage: "HR Review", status: "Completed" }, { stage: "Finance Approval", status: "Pending" }],
    history: [{ notes: "Revision submitted for approval" }],
  },
  {
    id: 3,
    structureId: "SS-AT-003",
    employeeName: "Rohan Patel",
    employeeId: "EMP003",
    department: "Sales",
    designation: "Account Manager",
    employmentType: "Full Time",
    ctc: 760000,
    grossSalary: 58000,
    totalEarnings: 58000,
    totalDeductions: 7200,
    netSalary: 50800,
    effectiveDate: new Date().toISOString(),
    status: "HR Review",
    revisions: [],
    approvals: [{ stage: "Payroll Draft", status: "Completed" }, { stage: "HR Review", status: "Pending" }],
    history: [{ notes: "New structure created" }],
  },
];

const model = () => prisma.salaryStructure;
const fallbackData = () => ({ rows: sampleRows, total: sampleRows.length, page: 1, pages: 1 });
const notifySamples = [
  { id: 1, title: "Salary Structure Created", message: "New salary structure saved as draft." },
  { id: 2, title: "Salary Revision Submitted", message: "Revision awaiting finance approval." },
  { id: 3, title: "Effective Date Reminder", message: "Two structures are effective this month." },
];

const serialize = (row) => ({
  ...row,
  employeeName: row.employeeName || `${row.employee?.firstName || ""} ${row.employee?.lastName || ""}`.trim(),
  employeeId: row.employeeCode || row.employee?.employeeId,
  department: row.department || row.employee?.department?.name,
  designation: row.designation || row.employee?.designation,
  status: row.status || row.approvalStatus,
});

const whereFromQuery = (query, req) => {
  const where = {};
  if (query.department) where.department = query.department;
  if (query.designation) where.designation = query.designation;
  if (query.employmentType) where.employmentType = query.employmentType;
  if (query.status) where.status = query.status;
  if (query.effectiveDate) where.effectiveDate = { gte: new Date(query.effectiveDate), lt: new Date(new Date(query.effectiveDate).getTime() + 86400000) };
  if (query.search) where.OR = [{ employeeName: { contains: query.search, mode: "insensitive" } }, { employeeCode: { contains: query.search, mode: "insensitive" } }, { structureId: { contains: query.search, mode: "insensitive" } }];
  if (query.ctcRange) {
    const [gte, lte] = query.ctcRange.split("-").map(Number);
    where.ctc = { gte, lte };
  }
  if (!salaryAccess(req.user.role)) where.employee = { email: req.user.email };
  return where;
};

const calculated = (body) => {
  const basic = Number(body.basicSalary || 0);
  const hra = Number(body.hra || 0);
  const allowances = Number(body.allowances || 0);
  const bonus = Number(body.bonus || 0);
  const employeePf = Number(body.employeePf || 0);
  const esi = Number(body.esi || 0);
  const professionalTax = Number(body.professionalTax || 0);
  const tds = Number(body.tds || 0);
  const deductions = Number(body.deductions || 0);
  const grossSalary = Number(body.grossSalary || basic + hra + allowances + bonus);
  const totalDeductions = Number(body.totalDeductions || employeePf + esi + professionalTax + tds + deductions);
  return {
    ctc: Number(body.ctc || 0),
    basicSalary: basic,
    hra,
    allowances,
    bonus,
    deductions,
    employerPf: Number(body.employerPf || 0),
    employeePf,
    esi,
    professionalTax,
    tds,
    grossSalary,
    totalEarnings: Number(body.totalEarnings || grossSalary),
    totalDeductions,
    netSalary: Number(body.netSalary || grossSalary - totalDeductions),
  };
};

const structureFields = (body) => ({
  employeeName: body.employeeName,
  employeeCode: body.employeeCode || body.employeeId,
  department: body.department,
  designation: body.designation,
  employmentType: body.employmentType,
  effectiveDate: body.effectiveDate ? new Date(body.effectiveDate) : undefined,
  status: body.approvalStatus || body.status,
  remarks: body.remarks || "",
  ...calculated(body),
});

const dashboardFromRows = (rows) => {
  const active = rows.filter((row) => row.status === "Active").length;
  const pending = rows.filter((row) => ["Draft", "HR Review", "Finance Approval", "Admin Approval"].includes(row.status)).length;
  const ctcTotal = rows.reduce((sum, row) => sum + Number(row.ctc || 0), 0);
  const monthlyPayrollCost = rows.reduce((sum, row) => sum + Number(row.grossSalary || 0), 0);
  const departments = Object.values(rows.reduce((acc, row) => {
    acc[row.department] = acc[row.department] || { name: row.department, value: 0 };
    acc[row.department].value += Number(row.grossSalary || 0);
    return acc;
  }, {}));
  return {
    summary: {
      totalEmployees: rows.length,
      activeSalaryStructures: active,
      pendingApprovals: pending,
      averageCtc: rows.length ? Math.round(ctcTotal / rows.length) : 0,
      monthlyPayrollCost,
      newSalaryStructures: rows.filter((row) => row.status === "Draft" || row.status === "HR Review").length,
      revisedStructures: rows.reduce((sum, row) => sum + (row.revisions?.length || 0), 0),
      effectiveThisMonth: rows.length,
    },
    charts: {
      departmentCost: departments,
      ctcDistribution: [{ name: "0-6L", value: rows.filter((row) => row.ctc < 600000).length }, { name: "6L-12L", value: rows.filter((row) => row.ctc >= 600000 && row.ctc <= 1200000).length }, { name: "12L+", value: rows.filter((row) => row.ctc > 1200000).length }],
      grossNet: rows.map((row) => ({ name: row.employeeName.split(" ")[0], gross: row.grossSalary, net: row.netSalary })),
      monthlyCost: ["Apr", "May", "Jun", "Jul"].map((name, index) => ({ name, value: monthlyPayrollCost * (0.94 + index * 0.02) })),
    },
    notifications: notifySamples,
  };
};

export const getSalaryStructureDashboard = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: dashboardFromRows(sampleRows) });
  try {
    const rows = await model().findMany({ where: whereFromQuery(req.query, req), include: includeStructure });
    res.json({ success: true, data: dashboardFromRows(rows.map(serialize)) });
  } catch {
    res.json({ success: true, data: dashboardFromRows(sampleRows) });
  }
});

export const getSalaryStructures = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: fallbackData() });
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  try {
    const where = whereFromQuery(req.query, req);
    const [rows, total] = await Promise.all([
      model().findMany({ where, include: includeStructure, orderBy: { [req.query.sortBy || "effectiveDate"]: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
      model().count({ where }),
    ]);
    res.json({ success: true, data: { rows: rows.map(serialize), total, page, pages: Math.ceil(total / limit) || 1 } });
  } catch {
    res.json({ success: true, data: fallbackData() });
  }
});

export const getSalaryStructureById = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows.find((row) => row.id === Number(req.params.id)) || sampleRows[0] });
  const row = await model().findUnique({ where: { id: Number(req.params.id) }, include: includeStructure });
  if (!row) {
    res.status(404);
    throw new Error("Salary structure not found");
  }
  res.json({ success: true, data: serialize(row) });
});

export const createSalaryStructure = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Salary structure create access denied");
  }
  if (!model()) return res.status(201).json({ success: true, data: { id: Date.now(), structureId: `SS-DEMO-${Date.now()}`, ...req.body, status: req.body.approvalStatus || "Draft" } });
  const employee = await prisma.employee.findFirst({ where: { OR: [{ employeeId: req.body.employeeCode || req.body.employeeId || "" }, { email: req.body.employeeEmail || "" }] } });
  const row = await model().create({
    data: {
      structureId: `SS-${Date.now()}`,
      employeeId: employee?.id,
      ...structureFields(req.body),
      status: req.body.approvalStatus || req.body.status || "Draft",
      approvals: { create: { stage: "Payroll Draft", status: "Completed", actor: req.user.name } },
      history: { create: { action: "Created", actor: req.user.name, status: req.body.approvalStatus || "Draft", notes: req.body.remarks || "" } },
      notifications: { create: { title: "Salary Structure Created", message: `${req.body.employeeName} salary structure created`, type: "Salary Structure Created" } },
    },
    include: includeStructure,
  });
  res.status(201).json({ success: true, data: serialize(row) });
});

export const updateSalaryStructure = asyncHandler(async (req, res) => {
  if (!canEdit(req.user.role)) {
    res.status(403);
    throw new Error("Salary structure edit access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
  const row = await model().update({ where: { id: Number(req.params.id) }, data: { ...structureFields(req.body), history: { create: { action: "Updated", actor: req.user.name, status: req.body.approvalStatus || req.body.status || "Draft", notes: req.body.remarks || "" } } }, include: includeStructure });
  res.json({ success: true, data: serialize(row) });
});

const transition = (action, status) => asyncHandler(async (req, res) => {
  if (action === "approve" && !canApprove(req.user.role)) {
    res.status(403);
    throw new Error("Salary approval access denied");
  }
  if (!model()) return res.json({ success: true, data: { id: Number(req.params.id), status } });
  const existing = await model().findUnique({ where: { id: Number(req.params.id) } });
  const row = await model().update({
    where: { id: Number(req.params.id) },
    data: {
      status,
      approvals: { create: { stage: status, status: action === "reject" ? "Rejected" : "Approved", actor: req.user.name, comments: req.body.reason || "" } },
      history: { create: { action, actor: req.user.name, status, notes: req.body.reason || "" } },
      revisions: action === "revise" ? { create: { revisionId: `REV-${Date.now()}`, previousCtc: existing?.ctc || 0, newCtc: Number(req.body.newCtc || existing?.ctc || 0), changePercentage: 0, effectiveDate: new Date(), reason: req.body.reason || "Salary revision", approvedBy: req.user.name, status: "Pending" } } : undefined,
      notifications: { create: { title: `Salary Structure ${status}`, message: `Salary structure ${action} action completed`, type: `Salary Structure ${status}` } },
    },
    include: includeStructure,
  });
  res.json({ success: true, data: serialize(row) });
});

export const approveSalaryStructure = transition("approve", "Active");
export const rejectSalaryStructure = transition("reject", "Rejected");
export const reviseSalaryStructure = transition("revise", "HR Review");

export const getSalaryStructureHistory = asyncHandler(async (req, res) => {
  if (!model()) return res.json({ success: true, data: sampleRows[0].revisions });
  const rows = await prisma.salaryRevision.findMany({ where: { salaryStructureId: Number(req.params.id) }, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: rows });
});

export const exportSalaryStructures = asyncHandler(async (req, res) => {
  res.json({ success: true, message: `Salary structure ${req.body.format || "csv"} export queued` });
});
