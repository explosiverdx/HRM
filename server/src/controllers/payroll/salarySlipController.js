import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const includeSlip = {
  employee: { include: { department: true } },
  earnings: true,
  deductions: true,
  components: true,
  payment: true,
  downloads: true,
  notifications: { orderBy: { createdAt: "desc" } },
};

const privileged = (role) => ["hr", "payroll", "admin", "super_admin"].includes(role);
const payrollAccess = (role) => ["payroll", "admin", "super_admin"].includes(role);
const mask = (value = "", visible = 4) => value ? `${"*".repeat(Math.max(String(value).length - visible, 4))}${String(value).slice(-visible)}` : "";

const getEmployee = async (req) => {
  const employee = await prisma.employee.findFirst({ where: { email: req.user.email }, include: { department: true } });
  return employee || prisma.employee.findFirst({ include: { department: true }, orderBy: { id: "asc" } });
};

const ensureOwnSlip = async (req, id) => {
  const employee = await getEmployee(req);
  const slip = await prisma.salarySlip.findUnique({ where: { id: Number(id) }, include: includeSlip });
  if (!slip || (!privileged(req.user.role) && slip.employeeId !== employee?.id)) {
    const error = new Error("Salary slip not found or access denied");
    error.statusCode = 404;
    throw error;
  }
  return slip;
};

const serialize = (slip, role) => {
  const canSee = privileged(role);
  return {
    ...slip,
    history: slip.history || [],
    displayPanNumber: canSee ? slip.panNumber : mask(slip.panNumber),
    displayBankAccountNumber: canSee ? slip.bankAccountNumber : mask(slip.bankAccountNumber),
    displayUanNumber: canSee ? slip.uanNumber : mask(slip.uanNumber),
  };
};

export const getMySalarySlip = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req);
  const month = Number(req.query.month || new Date().getMonth() + 1);
  const year = Number(req.query.year || new Date().getFullYear());
  const slip = await prisma.salarySlip.findFirst({ where: { employeeId: employee.id, month, year }, include: includeSlip, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: slip ? serialize(slip, req.user.role) : null });
});

export const getMySalarySlipById = asyncHandler(async (req, res) => {
  const slip = await ensureOwnSlip(req, req.params.id);
  res.json({ success: true, data: serialize(slip, req.user.role) });
});

export const getMySalaryHistory = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const where = {
    employeeId: employee.id,
    status: req.query.status || undefined,
    financialYear: req.query.financialYear || undefined,
  };
  const [rows, total, notifications] = await Promise.all([
    prisma.salarySlip.findMany({ where, include: includeSlip, orderBy: { [req.query.sortBy || "year"]: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.salarySlip.count({ where }),
    prisma.salarySlipNotification.findMany({ where: { employeeId: employee.id }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  res.json({ success: true, data: { rows: rows.map((row) => serialize(row, req.user.role)), total, page, pages: Math.ceil(total / limit) || 1, notifications } });
});

export const downloadSalarySlip = asyncHandler(async (req, res) => {
  const slip = await ensureOwnSlip(req, req.params.id);
  await prisma.salarySlipDownloadLog.create({ data: { salarySlipId: slip.id, employeeId: slip.employeeId, downloadedBy: req.user.name, format: req.query.format || "pdf", ipAddress: req.ip } });
  await prisma.salarySlipNotification.create({ data: { salarySlipId: slip.id, employeeId: slip.employeeId, title: "Salary slip downloaded", message: `${slip.payPeriod} salary slip downloaded`, type: "Salary Slip Downloaded" } });
  res.json({ success: true, data: serialize(slip, req.user.role) });
});

export const emailSalarySlip = asyncHandler(async (req, res) => {
  const slip = await ensureOwnSlip(req, req.params.id);
  await prisma.salarySlipNotification.create({ data: { salarySlipId: slip.id, employeeId: slip.employeeId, title: "Salary slip emailed", message: `Salary slip sent to ${slip.employee.email}`, type: "Salary Slip Generated" } });
  res.json({ success: true, message: "Salary slip email queued" });
});

export const getSalaryDashboard = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req);
  const slip = await prisma.salarySlip.findFirst({ where: { employeeId: employee.id }, include: includeSlip, orderBy: [{ year: "desc" }, { month: "desc" }] });
  const history = await prisma.salarySlip.findMany({ where: { employeeId: employee.id }, orderBy: [{ year: "desc" }, { month: "desc" }], take: 12 });
  res.json({ success: true, data: { current: slip ? serialize(slip, req.user.role) : null, history } });
});

export const getAllSalarySlips = asyncHandler(async (req, res) => {
  if (!privileged(req.user.role)) {
    res.status(403);
    throw new Error("Salary access denied");
  }
  const rows = await prisma.salarySlip.findMany({ include: includeSlip, orderBy: [{ year: "desc" }, { month: "desc" }] });
  res.json({ success: true, data: rows.map((row) => serialize(row, req.user.role)) });
});

export const getEmployeeSalarySlips = asyncHandler(async (req, res) => {
  if (!privileged(req.user.role)) {
    res.status(403);
    throw new Error("Salary access denied");
  }
  const rows = await prisma.salarySlip.findMany({ where: { employeeId: Number(req.params.employeeId) }, include: includeSlip, orderBy: [{ year: "desc" }, { month: "desc" }] });
  res.json({ success: true, data: rows.map((row) => serialize(row, req.user.role)) });
});

export const generateSalarySlip = asyncHandler(async (req, res) => {
  if (!payrollAccess(req.user.role)) {
    res.status(403);
    throw new Error("Only Payroll/Admin can generate salary slips");
  }
  const employee = await prisma.employee.findUnique({ where: { id: Number(req.body.employeeId) }, include: { department: true } });
  const grossSalary = Number(req.body.grossSalary || employee.salary / 12);
  const totalDeductions = Number(req.body.totalDeductions || 6500);
  const slip = await prisma.salarySlip.create({
    data: {
      slipNumber: `SS-${employee.employeeId}-${req.body.month}-${req.body.year}-${Date.now()}`,
      employeeId: employee.id,
      month: Number(req.body.month),
      year: Number(req.body.year),
      financialYear: req.body.financialYear,
      payPeriod: `${req.body.month}/${req.body.year}`,
      paidDays: Number(req.body.paidDays || 30),
      totalWorkingDays: Number(req.body.totalWorkingDays || 30),
      presentDays: Number(req.body.presentDays || 24),
      grossSalary,
      totalEarnings: grossSalary,
      totalDeductions,
      taxDeducted: Number(req.body.taxDeducted || 2500),
      pfEsiDeduction: Number(req.body.pfEsiDeduction || 3000),
      bonusIncentive: Number(req.body.bonusIncentive || 0),
      netSalary: grossSalary - totalDeductions,
      netPayWords: req.body.netPayWords || "Net pay amount in words",
      status: "Generated",
      history: { create: { action: "Generated", actor: req.user.name, status: "Generated" } },
    },
    include: includeSlip,
  });
  res.status(201).json({ success: true, data: slip });
});

export const updateSalarySlip = asyncHandler(async (req, res) => {
  if (!payrollAccess(req.user.role)) {
    res.status(403);
    throw new Error("Only Payroll/Admin can update salary slips");
  }
  const slip = await prisma.salarySlip.update({ where: { id: Number(req.params.id) }, data: req.body, include: includeSlip });
  res.json({ success: true, data: slip });
});

export const approveSalarySlip = asyncHandler(async (req, res) => {
  if (!payrollAccess(req.user.role)) {
    res.status(403);
    throw new Error("Only Payroll/Admin can approve salary slips");
  }
  const slip = await prisma.salarySlip.update({ where: { id: Number(req.params.id) }, data: { approvalStatus: "Approved", history: { create: { action: "Approved", actor: req.user.name, status: "Approved" } } }, include: includeSlip });
  res.json({ success: true, data: slip });
});

export const releaseSalarySlip = asyncHandler(async (req, res) => {
  if (!payrollAccess(req.user.role)) {
    res.status(403);
    throw new Error("Only Payroll/Admin can release salary slips");
  }
  const slip = await prisma.salarySlip.update({ where: { id: Number(req.params.id) }, data: { status: "Paid", paymentDate: new Date(), history: { create: { action: "Released", actor: req.user.name, status: "Paid" } } }, include: includeSlip });
  res.json({ success: true, data: slip });
});
