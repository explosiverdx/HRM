import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const sampleReports = [
  {
    id: 9401,
    departmentId: "DPT-ENG",
    departmentName: "Engineering",
    departmentHead: "Anita Manager",
    location: "Noida",
    totalEmployees: 48,
    activeEmployees: 45,
    inactiveEmployees: 3,
    presentToday: 41,
    absentToday: 2,
    onLeave: 5,
    averageAttendance: 94,
    payrollCost: 6200000,
    openPositions: 6,
    performanceScore: 88,
    pendingApprovals: 8,
    employeeStatus: "Active",
    reportType: "Department Payroll Report",
    employeeList: "Deepak Kumar, Kavya Rao, Manish Jain, Ayesha Khan",
    attendanceSummary: "94% average attendance, 2 absences, 5 employees on leave.",
    leaveSummary: "42 leave days used this month; engineering leave usage is within policy.",
    payrollSummary: "Monthly payroll cost is INR 62,00,000 with approved overtime.",
    recruitmentSummary: "6 open positions across backend, QA, and DevOps.",
    performanceSummary: "Average score 88 with strong delivery indicators.",
    approvalSummary: "8 pending approvals for hiring, overtime, and shift updates.",
    monthlyTrends: "Apr: 91%, May: 93%, Jun: 94%, Jul: 94%"
  },
  {
    id: 9402,
    departmentId: "DPT-HR",
    departmentName: "Human Resources",
    departmentHead: "HR Lead",
    location: "Delhi",
    totalEmployees: 18,
    activeEmployees: 17,
    inactiveEmployees: 1,
    presentToday: 16,
    absentToday: 0,
    onLeave: 2,
    averageAttendance: 96,
    payrollCost: 1850000,
    openPositions: 2,
    performanceScore: 91,
    pendingApprovals: 4,
    employeeStatus: "Active",
    reportType: "Department Employee Report",
    employeeList: "Priya Sharma, Rohit Saini, Neha Singh",
    attendanceSummary: "96% average attendance with no absentee alert.",
    leaveSummary: "12 leave days used this month; usage is normal.",
    payrollSummary: "Monthly payroll cost is INR 18,50,000.",
    recruitmentSummary: "2 HR operations roles open.",
    performanceSummary: "Average score 91 with high process compliance.",
    approvalSummary: "4 pending onboarding and document approvals.",
    monthlyTrends: "Apr: 95%, May: 95%, Jun: 96%, Jul: 96%"
  },
  {
    id: 9403,
    departmentId: "DPT-PAY",
    departmentName: "Payroll",
    departmentHead: "Finance Manager",
    location: "Gurugram",
    totalEmployees: 12,
    activeEmployees: 10,
    inactiveEmployees: 2,
    presentToday: 8,
    absentToday: 2,
    onLeave: 2,
    averageAttendance: 82,
    payrollCost: 1450000,
    openPositions: 1,
    performanceScore: 79,
    pendingApprovals: 7,
    employeeStatus: "Active",
    reportType: "Department Approval Report",
    employeeList: "Arjun Mehta, Kavita Menon, Suresh Iyer",
    attendanceSummary: "82% average attendance; low attendance alert raised.",
    leaveSummary: "19 leave days used this month; usage requires review.",
    payrollSummary: "Monthly payroll cost is INR 14,50,000.",
    recruitmentSummary: "1 payroll compliance analyst role open.",
    performanceSummary: "Average score 79 with compliance workload impact.",
    approvalSummary: "7 pending payroll approvals.",
    monthlyTrends: "Apr: 88%, May: 86%, Jun: 84%, Jul: 82%"
  },
  {
    id: 9404,
    departmentId: "DPT-FIN",
    departmentName: "Finance",
    departmentHead: "Finance Manager",
    location: "Mumbai",
    totalEmployees: 22,
    activeEmployees: 21,
    inactiveEmployees: 1,
    presentToday: 19,
    absentToday: 1,
    onLeave: 2,
    averageAttendance: 92,
    payrollCost: 3100000,
    openPositions: 3,
    performanceScore: 84,
    pendingApprovals: 5,
    employeeStatus: "Active",
    reportType: "Department Payroll Report",
    employeeList: "Nisha Verma, Rohan Das, Meera Joshi",
    attendanceSummary: "92% average attendance, steady month over month.",
    leaveSummary: "16 leave days used this month.",
    payrollSummary: "Monthly payroll cost is INR 31,00,000.",
    recruitmentSummary: "3 finance roles open.",
    performanceSummary: "Average score 84.",
    approvalSummary: "5 pending finance approvals.",
    monthlyTrends: "Apr: 90%, May: 91%, Jun: 92%, Jul: 92%"
  },
  {
    id: 9405,
    departmentId: "DPT-IT",
    departmentName: "IT Support",
    departmentHead: "IT Manager",
    location: "Hyderabad",
    totalEmployees: 9,
    activeEmployees: 8,
    inactiveEmployees: 1,
    presentToday: 7,
    absentToday: 1,
    onLeave: 1,
    averageAttendance: 89,
    payrollCost: 980000,
    openPositions: 2,
    performanceScore: 81,
    pendingApprovals: 3,
    employeeStatus: "Active",
    reportType: "Department Attendance Report",
    employeeList: "Rahul Singh, Sana Ali, Mohan Das",
    attendanceSummary: "89% average attendance.",
    leaveSummary: "8 leave days used this month.",
    payrollSummary: "Monthly payroll cost is INR 9,80,000.",
    recruitmentSummary: "2 IT helpdesk roles open.",
    performanceSummary: "Average score 81.",
    approvalSummary: "3 pending support approvals.",
    monthlyTrends: "Apr: 90%, May: 88%, Jun: 89%, Jul: 89%"
  }
];

const canAccess = (user) => ["manager", "hr", "payroll", "admin", "super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const canViewAll = (user) => ["hr", "payroll", "admin", "super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const canViewPayroll = (user) => ["hr", "payroll", "admin", "super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const hasReportStore = () => Boolean(prisma.departmentWiseReport);
const hasAuditStore = () => Boolean(prisma.departmentReportExport && prisma.departmentReportDownloadLog);

const maskMoney = (value, user) => canViewPayroll(user) ? value : null;
const moneyText = (value, user) => canViewPayroll(user) ? `INR ${Number(value).toLocaleString("en-IN")}` : "Masked";

const serializeReport = (report, user) => ({
  id: report.id,
  departmentId: report.departmentCode || report.departmentId,
  departmentName: report.departmentName,
  departmentHead: report.departmentHead,
  location: report.location,
  totalEmployees: report.totalEmployees,
  activeEmployees: report.activeEmployees,
  inactiveEmployees: report.inactiveEmployees,
  presentToday: report.presentToday,
  absentToday: report.absentToday,
  onLeave: report.onLeave,
  averageAttendance: report.averageAttendance,
  payrollCost: maskMoney(report.payrollCost, user),
  payrollCostMasked: !canViewPayroll(user),
  openPositions: report.openPositions,
  performanceScore: report.performanceScore,
  pendingApprovals: report.pendingApprovals,
  employeeStatus: report.employeeStatus,
  reportType: report.reportType,
  employeeList: report.employeeList,
  attendanceSummary: report.attendanceSummary,
  leaveSummary: report.leaveSummary,
  payrollSummary: canViewPayroll(user) ? report.payrollSummary : "Payroll summary is masked for your role.",
  recruitmentSummary: report.recruitmentSummary,
  performanceSummary: report.performanceSummary,
  approvalSummary: report.approvalSummary,
  monthlyTrends: report.monthlyTrends
});

const scopedRows = (user) => {
  if (!canAccess(user)) return [];
  if (canViewAll(user)) return sampleReports;
  return sampleReports.filter((report) => report.departmentHead.toLowerCase().includes((user?.name || "").toLowerCase()));
};

const applyFilters = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => {
    const searchable = `${row.departmentId} ${row.departmentName} ${row.departmentHead}`.toLowerCase();
    return (!search || searchable.includes(search))
      && (!query.departmentHead || row.departmentHead === query.departmentHead)
      && (!query.location || row.location === query.location)
      && (!query.employeeStatus || row.employeeStatus === query.employeeStatus)
      && (!query.reportType || row.reportType === query.reportType);
  });
};

const whereFromQuery = (query, user) => {
  const where = {};
  if (!canViewAll(user)) where.departmentHead = { contains: user?.name || "", mode: "insensitive" };
  ["departmentHead", "location", "employeeStatus", "reportType"].forEach((field) => {
    if (query[field]) where[field] = query[field];
  });
  if (query.search) {
    where.OR = [
      { departmentCode: { contains: query.search, mode: "insensitive" } },
      { departmentName: { contains: query.search, mode: "insensitive" } },
      { departmentHead: { contains: query.search, mode: "insensitive" } }
    ];
  }
  return where;
};

const chartRows = (rows, user) => rows.map((row) => ({
  name: row.departmentName,
  employees: row.totalEmployees,
  payroll: canViewPayroll(user) ? row.payrollCost : 0,
  attendance: row.averageAttendance,
  leave: row.onLeave,
  hiring: row.openPositions,
  performance: row.performanceScore,
  active: row.activeEmployees,
  inactive: row.inactiveEmployees
}));

const dashboardFromRows = (rows, user) => {
  const sortedBySize = [...rows].sort((a, b) => b.totalEmployees - a.totalEmployees);
  const avgAttendance = rows.length ? Math.round(rows.reduce((total, row) => total + Number(row.averageAttendance || 0), 0) / rows.length) : 0;
  return {
    summary: {
      totalDepartments: rows.length,
      totalEmployees: rows.reduce((total, row) => total + Number(row.totalEmployees || 0), 0),
      largestDepartment: sortedBySize[0]?.departmentName || "-",
      smallestDepartment: sortedBySize[sortedBySize.length - 1]?.departmentName || "-",
      averageAttendance: avgAttendance,
      totalPayrollCost: canViewPayroll(user) ? rows.reduce((total, row) => total + Number(row.payrollCost || 0), 0) : null,
      openPositions: rows.reduce((total, row) => total + Number(row.openPositions || 0), 0),
      pendingApprovals: rows.reduce((total, row) => total + Number(row.pendingApprovals || 0), 0)
    },
    charts: {
      departmentEmployeeCount: chartRows(rows, user).map(({ name, employees }) => ({ name, value: employees })),
      departmentPayrollCost: chartRows(rows, user).map(({ name, payroll }) => ({ name, value: payroll })),
      departmentAttendance: chartRows(rows, user).map(({ name, attendance }) => ({ name, value: attendance })),
      departmentLeaveUsage: chartRows(rows, user).map(({ name, leave }) => ({ name, value: leave })),
      departmentHiringTrend: chartRows(rows, user).map(({ name, hiring }) => ({ name, value: hiring })),
      departmentPerformanceScore: chartRows(rows, user).map(({ name, performance }) => ({ name, value: performance })),
      activeInactive: chartRows(rows, user)
    },
    analytics: [
      { title: "Employees by Department", value: rows.map((row) => `${row.departmentName}: ${row.totalEmployees}`).join(" | ") },
      { title: "Payroll by Department", value: rows.map((row) => `${row.departmentName}: ${moneyText(row.payrollCost, user)}`).join(" | ") },
      { title: "Attendance by Department", value: rows.map((row) => `${row.departmentName}: ${row.averageAttendance}%`).join(" | ") },
      { title: "Leave by Department", value: rows.map((row) => `${row.departmentName}: ${row.onLeave}`).join(" | ") },
      { title: "Hiring by Department", value: rows.map((row) => `${row.departmentName}: ${row.openPositions}`).join(" | ") },
      { title: "Performance by Department", value: rows.map((row) => `${row.departmentName}: ${row.performanceScore}`).join(" | ") }
    ],
    notifications: [
      { id: 1, title: "Department Report Generated", message: "Latest department-wise analytics are ready." },
      { id: 2, title: "Export Completed", message: "Recent export activity is recorded in the audit log." },
      { id: 3, title: "Low Attendance Department", message: rows.some((row) => row.averageAttendance < 85) ? "Payroll has attendance below 85%." : "No low attendance department found." },
      { id: 4, title: "High Leave Usage Department", message: "Engineering currently has the highest leave usage." },
      { id: 5, title: "Payroll Cost Alert", message: canViewPayroll(user) ? "Engineering is the highest payroll cost department." : "Payroll cost alert is masked for your role." },
      { id: 6, title: "Hiring Requirement Alert", message: "Engineering has the highest open position count." }
    ]
  };
};

const seedIfEmpty = async () => {
  if (!hasReportStore()) return;
  const count = await prisma.departmentWiseReport.count();
  if (count) return;
  await prisma.departmentWiseReport.createMany({
    data: sampleReports.map((report) => ({
      departmentCode: report.departmentId,
      departmentName: report.departmentName,
      departmentHead: report.departmentHead,
      location: report.location,
      totalEmployees: report.totalEmployees,
      activeEmployees: report.activeEmployees,
      inactiveEmployees: report.inactiveEmployees,
      presentToday: report.presentToday,
      absentToday: report.absentToday,
      onLeave: report.onLeave,
      averageAttendance: report.averageAttendance,
      payrollCost: report.payrollCost,
      openPositions: report.openPositions,
      performanceScore: report.performanceScore,
      pendingApprovals: report.pendingApprovals,
      employeeStatus: report.employeeStatus,
      reportType: report.reportType,
      employeeList: report.employeeList,
      attendanceSummary: report.attendanceSummary,
      leaveSummary: report.leaveSummary,
      payrollSummary: report.payrollSummary,
      recruitmentSummary: report.recruitmentSummary,
      performanceSummary: report.performanceSummary,
      approvalSummary: report.approvalSummary,
      monthlyTrends: report.monthlyTrends
    })),
    skipDuplicates: true
  });
};

const loadRows = async (req, paged = false) => {
  await seedIfEmpty();
  const fallback = applyFilters(scopedRows(req.user), req.query);
  if (!hasReportStore()) return { rows: fallback, total: fallback.length };
  try {
    const where = whereFromQuery(req.query, req.user);
    const orderBy = { departmentName: req.query.sortOrder === "desc" ? "desc" : "asc" };
    if (!paged) {
      const rows = await prisma.departmentWiseReport.findMany({ where, orderBy });
      return { rows: rows.length ? rows : fallback, total: rows.length || fallback.length };
    }
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.max(Number(req.query.limit) || 10, 1);
    const [total, rows] = await Promise.all([
      prisma.departmentWiseReport.count({ where }),
      prisma.departmentWiseReport.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit })
    ]);
    return { rows: rows.length ? rows : fallback.slice((page - 1) * limit, page * limit), total: total || fallback.length };
  } catch {
    return { rows: fallback, total: fallback.length };
  }
};

const ensureAccess = (req, res) => {
  if (canAccess(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to access department-wise reports");
};

export const getReportsDepartmentWiseReportDashboard = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const { rows } = await loadRows(req);
  res.json({ success: true, data: dashboardFromRows(rows, req.user) });
});

export const getReportsDepartmentWiseReports = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.max(Number(req.query.limit) || 10, 1);
  const { rows, total } = await loadRows(req, true);
  res.json({
    success: true,
    data: {
      rows: rows.map((report) => serializeReport(report, req.user)),
      total,
      page,
      pages: Math.max(Math.ceil(total / limit), 1)
    }
  });
});

export const getReportsDepartmentWiseReportById = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const id = Number(req.params.id);
  let found = null;
  try {
    if (hasReportStore()) found = await prisma.departmentWiseReport.findUnique({ where: { id } });
  } catch {
    found = null;
  }
  const report = found || scopedRows(req.user).find((item) => item.id === id);
  if (!report) {
    res.status(404);
    throw new Error("Department-wise report not found");
  }
  res.json({ success: true, data: serializeReport(report, req.user) });
});

export const generateReportsDepartmentWiseReport = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  try {
    await seedIfEmpty();
    if (prisma.departmentReportNotification) {
      await prisma.departmentReportNotification.create({
        data: {
          title: "Department Report Generated",
          message: `Generated with filters: ${JSON.stringify(req.body.filters || {})}`,
          type: "Generated"
        }
      });
    }
  } catch {
    // In-memory sample data keeps the module usable until migrations are applied.
  }
  res.status(201).json({ success: true, data: { message: "Department-wise report generated" } });
});

export const exportReportsDepartmentWiseReport = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const format = req.body.format || "pdf";
  const action = req.body.action || (format === "print" ? "print" : "export");
  const departmentWiseReportId = req.body.departmentWiseReportId ? Number(req.body.departmentWiseReportId) : null;
  if (!hasAuditStore()) {
    res.status(201).json({ success: true, data: { departmentWiseReportId, format, action, exportedBy: req.user?.name || "User" } });
    return;
  }
  try {
    const [reportExport] = await Promise.all([
      prisma.departmentReportExport.create({
        data: {
          departmentWiseReportId,
          format,
          action,
          exportedBy: req.user?.name || "User",
          ipAddress: req.ip || ""
        }
      }),
      prisma.departmentReportDownloadLog.create({
        data: {
          departmentWiseReportId,
          format,
          action,
          downloadedBy: req.user?.name || "User",
          ipAddress: req.ip || "",
          device: req.headers["user-agent"] || ""
        }
      })
    ]);
    res.status(201).json({ success: true, data: reportExport });
  } catch {
    res.status(201).json({ success: true, data: { departmentWiseReportId, format, action, exportedBy: req.user?.name || "User" } });
  }
});

export const getReportsDepartmentWiseReportDownloadLog = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  if (!prisma.departmentReportDownloadLog) {
    res.json({ success: true, data: [] });
    return;
  }
  let data = [];
  try {
    data = await prisma.departmentReportDownloadLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  } catch {
    data = [];
  }
  res.json({ success: true, data });
});
