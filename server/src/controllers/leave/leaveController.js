import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const includeLeave = {
  approvals: true,
  history: { orderBy: { createdAt: "desc" } },
  attachments: true,
  comments: true,
  notifications: true,
};

const leaveTypes = ["Casual Leave", "Sick Leave", "Earned Leave", "Annual Leave", "Maternity Leave", "Paternity Leave", "Emergency Leave", "Bereavement Leave", "Marriage Leave", "Study Leave", "Leave Without Pay", "Comp Off", "Half Day", "Work From Home", "Short Leave", "Outdoor Duty"];

const dayStart = (value) => {
  const date = new Date(value);
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

const daysBetween = (start, end, halfDayOption = "None") => {
  const total = Math.floor((dayStart(end) - dayStart(start)) / 86400000) + 1;
  return halfDayOption !== "None" ? 0.5 : Math.max(total, 0);
};

const getEmployee = async (req) => {
  const employee = await prisma.employee.findFirst({ where: { email: req.user.email }, include: { department: true, profile: true } });
  return employee || prisma.employee.findFirst({ include: { department: true, profile: true }, orderBy: { id: "asc" } });
};

const ensureEmployee = async (req) => {
  const employee = await getEmployee(req);
  if (!employee) {
    const error = new Error("Employee not found");
    error.statusCode = 404;
    throw error;
  }
  return employee;
};

const monthRange = (query = {}) => {
  const now = new Date();
  const year = Number(query.year) || now.getFullYear();
  const month = Number(query.month) || now.getMonth() + 1;
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) };
};

const validateLeave = async (employee, body, existingId) => {
  const startDate = dayStart(body.startDate);
  const endDate = dayStart(body.endDate);
  const totalDays = daysBetween(startDate, endDate, body.halfDayOption);
  const errors = [];
  if (startDate > endDate) errors.push("Start date cannot be after end date");
  if (startDate < dayStart(new Date()) && !body.reason) errors.push("Past date leave requires reason");
  if (body.leaveType === "Sick Leave" && totalDays > 2 && !body.medicalCertificateUrl) errors.push("Sick leave above 2 days requires medical certificate");

  const balance = await prisma.leaveBalance.findUnique({ where: { employeeCode_leaveType: { employeeCode: employee.employeeId, leaveType: body.leaveType } } });
  if (body.leaveType !== "Leave Without Pay" && balance && totalDays > balance.remaining) errors.push("Leave exceeds available balance");

  const duplicate = await prisma.leaveRequest.findFirst({
    where: {
      employeeCode: employee.employeeId,
      status: { notIn: ["Cancelled", "Rejected"] },
      id: existingId ? { not: existingId } : undefined,
      OR: [
        { startDate: { lte: endDate }, endDate: { gte: startDate } },
      ],
    },
  });
  if (duplicate) errors.push("Duplicate or overlapping leave request exists for selected dates");

  if (errors.length) {
    const error = new Error(errors.join(", "));
    error.statusCode = 422;
    throw error;
  }
  return { startDate, endDate, totalDays };
};

const requestData = (employee, body, dates) => ({
  employeeName: `${employee.firstName} ${employee.lastName}`,
  employeeCode: employee.employeeId,
  employeeEmail: employee.email,
  department: employee.department?.name || "",
  designation: employee.designation,
  manager: employee.profile?.reportingManager || "Reporting Manager",
  leaveType: body.leaveType,
  startDate: dates.startDate,
  endDate: dates.endDate,
  totalDays: dates.totalDays,
  halfDayOption: body.halfDayOption || "None",
  halfDayPart: body.halfDayPart || "",
  reason: body.reason,
  emergencyContact: body.emergencyContact || "",
  handoverPerson: body.handoverPerson || "",
  handoverNotes: body.handoverNotes || "",
  attachmentUrl: body.attachmentUrl || "",
  medicalCertificateUrl: body.medicalCertificateUrl || "",
  contactDuringLeave: body.contactDuringLeave || "",
  addressDuringLeave: body.addressDuringLeave || "",
  payrollImpact: body.leaveType === "Leave Without Pay" ? "Payroll deduction may apply" : "No payroll impact",
  currentApprover: employee.profile?.reportingManager || "Reporting Manager",
  status: body.status || "Pending",
  location: body.location || "Head Office",
  priority: body.leaveType === "Emergency Leave" ? "High" : "Medium",
});

export const getLeaves = asyncHandler(async (req, res) => {
  const rows = await prisma.leaveRequest.findMany({ include: includeLeave, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: rows });
});

export const getMyBalance = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const balances = await prisma.leaveBalance.findMany({ where: { employeeCode: employee.employeeId }, orderBy: { leaveType: "asc" } });
  res.json({ success: true, data: balances });
});

export const getMyRequests = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 10), 1), 50);
  const search = req.query.search || "";
  const where = {
    employeeCode: employee.employeeId,
    leaveType: req.query.leaveType || undefined,
    status: req.query.status || undefined,
    currentApprover: req.query.currentApprover ? { contains: req.query.currentApprover, mode: "insensitive" } : undefined,
    OR: search ? [
      { requestId: { contains: search, mode: "insensitive" } },
      { leaveType: { contains: search, mode: "insensitive" } },
      { reason: { contains: search, mode: "insensitive" } },
    ] : undefined,
  };
  const [rows, total, notifications] = await Promise.all([
    prisma.leaveRequest.findMany({ where, include: includeLeave, orderBy: { [req.query.sortBy || "createdAt"]: req.query.sortOrder === "asc" ? "asc" : "desc" }, skip: (page - 1) * limit, take: limit }),
    prisma.leaveRequest.count({ where }),
    prisma.leaveNotification.findMany({ where: { leaveRequest: { employeeCode: employee.employeeId } }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  res.json({ success: true, data: { employee, rows, total, page, pages: Math.ceil(total / limit) || 1, notifications } });
});

export const getLeaveStatusDashboard = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const [rows, balances] = await Promise.all([
    prisma.leaveRequest.findMany({ where: { employeeCode: employee.employeeId }, include: includeLeave, orderBy: { createdAt: "desc" } }),
    prisma.leaveBalance.findMany({ where: { employeeCode: employee.employeeId }, orderBy: { leaveType: "asc" } }),
  ]);
  const now = dayStart(new Date());
  const count = (status) => rows.filter((row) => row.status === status).length;
  const summary = {
    totalLeaveRequests: rows.length,
    pendingRequests: rows.filter((row) => ["Submitted", "Pending", "Pending Manager Approval", "Pending HR Approval", "Pending Payroll Validation"].includes(row.status)).length,
    approvedLeaves: count("Approved"),
    rejectedLeaves: count("Rejected"),
    cancelledLeaves: count("Cancelled"),
    upcomingLeaves: rows.filter((row) => row.startDate >= now && !["Cancelled", "Rejected"].includes(row.status)).length,
    leaveBalance: balances.reduce((sum, item) => sum + Number(item.remaining || 0), 0),
    leaveWithoutPay: rows.filter((row) => row.leaveType === "Leave Without Pay").reduce((sum, item) => sum + Number(item.totalDays || 0), 0),
  };
  res.json({ success: true, data: { employee, summary, balances, rows } });
});

export const getLeaveById = asyncHandler(async (req, res) => {
  const row = await prisma.leaveRequest.findUnique({ where: { id: Number(req.params.id) }, include: includeLeave });
  if (!row) {
    res.status(404);
    throw new Error("Leave request not found");
  }
  res.json({ success: true, data: row });
});

export const getLeaveHistory = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.leaveRequest.findMany({
    where: { employeeCode: employee.employeeId, status: { in: ["Approved", "Rejected", "Cancelled", "Expired"] } },
    include: includeLeave,
    orderBy: { startDate: "desc" },
  });
  res.json({ success: true, data: rows });
});

export const getUpcomingLeaves = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.leaveRequest.findMany({
    where: { employeeCode: employee.employeeId, startDate: { gte: dayStart(new Date()) }, status: { notIn: ["Cancelled", "Rejected"] } },
    include: includeLeave,
    orderBy: { startDate: "asc" },
  });
  res.json({ success: true, data: rows });
});

export const applyLeave = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const dates = await validateLeave(employee, req.body);
  const row = await prisma.leaveRequest.create({
    data: {
      requestId: `LR-${Date.now()}`,
      ...requestData(employee, req.body, dates),
      approvals: { create: [{ approver: employee.profile?.reportingManager || "Reporting Manager", stage: "Reporting Manager Approval", status: "Pending" }, { approver: "HR Team", stage: "HR Verification", status: "Pending" }] },
      history: { create: { action: req.body.status === "Draft" ? "Draft Saved" : "Leave Submitted", actor: req.user.name, status: req.body.status || "Pending", notes: req.body.reason } },
      notifications: { create: { title: req.body.status === "Draft" ? "Leave draft saved" : "Leave submitted", message: `${req.body.leaveType} request created`, type: "Leave Submitted" } },
    },
    include: includeLeave,
  });
  res.status(201).json({ success: true, data: row });
});

export const updateLeave = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const dates = await validateLeave(employee, req.body, Number(req.params.id));
  const row = await prisma.leaveRequest.update({
    where: { id: Number(req.params.id) },
    data: { ...requestData(employee, req.body, dates), history: { create: { action: "Leave Updated", actor: req.user.name, status: req.body.status || "Pending", notes: req.body.reason } } },
    include: includeLeave,
  });
  res.json({ success: true, data: row });
});

export const cancelLeave = asyncHandler(async (req, res) => {
  const row = await prisma.leaveRequest.update({
    where: { id: Number(req.params.id) },
    data: { status: "Cancelled", currentApprover: "None", history: { create: { action: "Leave Cancelled", actor: req.user.name, status: "Cancelled", notes: req.body.reason || "" } }, notifications: { create: { title: "Leave cancelled", message: "Leave request was cancelled", type: "Leave Cancelled" } } },
    include: includeLeave,
  });
  res.json({ success: true, data: row });
});

export const addLeaveComment = asyncHandler(async (req, res) => {
  const comment = await prisma.leaveComment.create({ data: { leaveRequestId: Number(req.params.id), author: req.user.name, message: req.body.message } });
  res.status(201).json({ success: true, data: comment });
});

export const addLeaveAttachment = asyncHandler(async (req, res) => {
  const attachment = await prisma.leaveAttachment.create({ data: { leaveRequestId: Number(req.params.id), fileName: req.body.fileName, fileUrl: req.body.fileUrl || "", fileType: req.body.fileType || "document", uploadedBy: req.user.name } });
  res.status(201).json({ success: true, data: attachment });
});

export const getLeaveCalendar = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const { start, end } = monthRange(req.query);
  const [myLeaves, holidays, teamLeaves] = await Promise.all([
    prisma.leaveRequest.findMany({ where: { employeeCode: employee.employeeId, startDate: { lte: end }, endDate: { gte: start } }, orderBy: { startDate: "asc" } }),
    prisma.holiday.findMany({ where: { date: { gte: start, lt: end } }, orderBy: { date: "asc" } }),
    prisma.teamLeaveCalendar.findMany({ where: { startDate: { lte: end }, endDate: { gte: start } }, orderBy: { startDate: "asc" } }),
  ]);
  res.json({ success: true, data: { myLeaves, holidays, teamLeaves } });
});

export const exportLeave = asyncHandler(async (req, res) => {
  const employee = await ensureEmployee(req);
  const rows = await prisma.leaveRequest.findMany({ where: { employeeCode: employee.employeeId }, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { fileName: `leave-${employee.employeeId}.${req.body.format || "csv"}`, rows } });
});

export const updateLeaveStatus = asyncHandler(async (req, res) => {
  const row = await prisma.leaveRequest.update({
    where: { id: Number(req.params.id) },
    data: { status: req.body.status, history: { create: { action: "Status Updated", actor: req.user.name, status: req.body.status, notes: req.body.comments || "" } } },
    include: includeLeave,
  });
  res.json({ success: true, data: row });
});

export { leaveTypes };
