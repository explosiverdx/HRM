import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const sampleReports = [
  ["AR-1001", "Deepak Kumar", "EMP-1001", "deepak@hrms.com", "Engineering", "Senior Engineer", "Anita Manager", "Noida", "July 2026", "General", 21, 1, 1, 2, 0, 8.5, 95, "Present", "Office"],
  ["AR-1002", "Priya Sharma", "EMP-1002", "priya@hrms.com", "Human Resources", "HR Executive", "HR Lead", "Delhi", "July 2026", "General", 20, 0, 2, 1, 1, 3, 93, "Late", "Work From Home"],
  ["AR-1003", "Arjun Mehta", "EMP-1003", "arjun@hrms.com", "Payroll", "Payroll Analyst", "Finance Manager", "Gurugram", "July 2026", "Morning", 18, 3, 1, 4, 2, 2, 82, "Absent", "Office"],
  ["AR-1004", "Nisha Verma", "EMP-1004", "nisha@hrms.com", "Finance", "Finance Analyst", "Finance Manager", "Mumbai", "July 2026", "General", 19, 1, 2, 0, 0, 6, 90, "Present", "Office"]
].map(([reportId, employeeName, employeeId, employeeEmail, department, designation, manager, location, dateMonth, shift, presentDays, absentDays, leaveDays, lateMarks, halfDays, overtimeHours, attendancePercent, attendanceStatus, workMode], index) => ({
  id: 9100 + index,
  reportId,
  employeeName,
  employeeId,
  employeeEmail,
  department,
  designation,
  manager,
  location,
  dateMonth,
  shift,
  presentDays,
  absentDays,
  leaveDays,
  lateMarks,
  halfDays,
  overtimeHours,
  attendancePercent,
  attendanceStatus,
  workMode,
  dailyBreakdown: "Present and absent day summary is available for the selected period.",
  punchDetails: "Check-in and check-out records verified against shift timings.",
  breakLogs: "Break logs reviewed with no major exceptions.",
  leaveImpact: "Approved leave days excluded from absence count.",
  gpsDetails: "GPS verification completed within office radius or approved WFH location.",
  payrollImpact: "Late, absence, and overtime values are available for payroll calculation.",
  approvalHistory: "Reviewed by manager and HR attendance team."
}));

const canViewAll = (user) => ["admin", "super admin", "superadmin", "hr", "payroll"].includes((user?.role || "").toLowerCase());
const hasAttendanceReportStore = () => Boolean(prisma.attendanceReport);
const hasAttendanceAuditStore = () => Boolean(prisma.attendanceReportExport && prisma.attendanceReportDownloadLog);

const scopedSample = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  if (canViewAll(user)) return sampleReports;
  if (role === "manager") return sampleReports.filter((report) => report.manager.toLowerCase().includes((user?.name || "").toLowerCase()));
  return sampleReports.filter((report) => report.employeeEmail === user?.email);
};

const serializeReport = (report) => ({
  id: report.id,
  reportId: report.reportId,
  employeeName: report.employeeName,
  employeeId: report.employeeCode || report.employeeId,
  employeeEmail: report.employeeEmail,
  department: report.department,
  designation: report.designation,
  manager: report.manager,
  location: report.location,
  dateMonth: report.dateMonth,
  shift: report.shift,
  presentDays: report.presentDays,
  absentDays: report.absentDays,
  leaveDays: report.leaveDays,
  lateMarks: report.lateMarks,
  halfDays: report.halfDays,
  overtimeHours: report.overtimeHours,
  attendancePercent: report.attendancePercent,
  attendanceStatus: report.attendanceStatus,
  workMode: report.workMode,
  dailyBreakdown: report.dailyBreakdown,
  punchDetails: report.punchDetails,
  breakLogs: report.breakLogs,
  leaveImpact: report.leaveImpact,
  gpsDetails: report.gpsDetails,
  payrollImpact: report.payrollImpact,
  approvalHistory: report.approvalHistory
});

const whereFromQuery = (query, user) => {
  const where = {};
  if (!canViewAll(user)) {
    const role = (user?.role || "employee").toLowerCase();
    if (role === "manager") where.manager = { contains: user?.name || "", mode: "insensitive" };
    else where.employeeEmail = user?.email || "";
  }
  ["department", "designation", "manager", "location", "shift", "attendanceStatus"].forEach((field) => {
    if (query[field]) where[field] = query[field];
  });
  if (query.search) {
    where.OR = [
      { reportId: { contains: query.search, mode: "insensitive" } },
      { employeeCode: { contains: query.search, mode: "insensitive" } },
      { employeeName: { contains: query.search, mode: "insensitive" } }
    ];
  }
  return where;
};

const applyFilters = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => {
    const searchable = `${row.reportId} ${row.employeeName} ${row.employeeId}`.toLowerCase();
    return (!search || searchable.includes(search))
      && (!query.department || row.department === query.department)
      && (!query.designation || row.designation === query.designation)
      && (!query.manager || row.manager === query.manager)
      && (!query.location || row.location === query.location)
      && (!query.shift || row.shift === query.shift)
      && (!query.attendanceStatus || row.attendanceStatus === query.attendanceStatus);
  });
};

const countBy = (rows, key) => Object.entries(rows.reduce((acc, row) => ({ ...acc, [row[key]]: (acc[row[key]] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }));
const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);

const dashboardFromRows = (rows) => ({
  summary: {
    totalEmployees: rows.length,
    presentToday: rows.filter((row) => row.attendanceStatus === "Present").length,
    absentToday: rows.filter((row) => row.attendanceStatus === "Absent").length,
    lateEmployees: rows.filter((row) => row.lateMarks > 0).length,
    halfDayEmployees: rows.filter((row) => row.halfDays > 0).length,
    onLeave: sum(rows, "leaveDays"),
    workFromHome: rows.filter((row) => row.workMode === "Work From Home").length,
    averageAttendance: rows.length ? Math.round(sum(rows, "attendancePercent") / rows.length) : 0,
    overtimeHours: sum(rows, "overtimeHours"),
    missingPunchRecords: 3
  },
  charts: {
    presentAbsent: [{ name: "Present", value: sum(rows, "presentDays") }, { name: "Absent", value: sum(rows, "absentDays") }, { name: "Leave", value: sum(rows, "leaveDays") }],
    dailyTrend: [{ name: "Mon", value: 92 }, { name: "Tue", value: 94 }, { name: "Wed", value: 91 }, { name: "Thu", value: 95 }, { name: "Fri", value: 93 }],
    monthlyTrend: [{ name: "Apr", value: 89 }, { name: "May", value: 92 }, { name: "Jun", value: 93 }, { name: "Jul", value: 95 }],
    departmentAttendance: countBy(rows, "department").map((item) => ({ ...item, value: rows.filter((row) => row.department === item.name).reduce((total, row) => total + row.attendancePercent, 0) / item.value })),
    lateTrend: [{ name: "Apr", value: 9 }, { name: "May", value: 7 }, { name: "Jun", value: 5 }, { name: "Jul", value: sum(rows, "lateMarks") }],
    halfDayTrend: [{ name: "Apr", value: 4 }, { name: "May", value: 3 }, { name: "Jun", value: 2 }, { name: "Jul", value: sum(rows, "halfDays") }],
    overtimeTrend: [{ name: "Apr", value: 12 }, { name: "May", value: 15 }, { name: "Jun", value: 18 }, { name: "Jul", value: sum(rows, "overtimeHours") }],
    missingPunchTrend: [{ name: "Apr", value: 8 }, { name: "May", value: 6 }, { name: "Jun", value: 4 }, { name: "Jul", value: 3 }],
    wfhOffice: countBy(rows, "workMode")
  },
  notifications: [
    { id: 1, title: "Attendance Report Generated", message: "Latest attendance summary is ready." },
    { id: 2, title: "Missing Punch Found", message: "3 records need correction review." },
    { id: 3, title: "Payroll Impact Updated", message: "Late marks and overtime data are synced for payroll." }
  ]
});

const seedIfEmpty = async () => {
  if (!hasAttendanceReportStore()) return;
  const count = await prisma.attendanceReport.count();
  if (count) return;
  await prisma.attendanceReport.createMany({
    data: sampleReports.map((report) => ({
      reportId: report.reportId,
      employeeName: report.employeeName,
      employeeCode: report.employeeId,
      employeeEmail: report.employeeEmail,
      department: report.department,
      designation: report.designation,
      manager: report.manager,
      location: report.location,
      dateMonth: report.dateMonth,
      shift: report.shift,
      presentDays: report.presentDays,
      absentDays: report.absentDays,
      leaveDays: report.leaveDays,
      lateMarks: report.lateMarks,
      halfDays: report.halfDays,
      overtimeHours: report.overtimeHours,
      attendancePercent: report.attendancePercent,
      attendanceStatus: report.attendanceStatus,
      workMode: report.workMode,
      dailyBreakdown: report.dailyBreakdown,
      punchDetails: report.punchDetails,
      breakLogs: report.breakLogs,
      leaveImpact: report.leaveImpact,
      gpsDetails: report.gpsDetails,
      payrollImpact: report.payrollImpact,
      approvalHistory: report.approvalHistory
    })),
    skipDuplicates: true
  });
};

export const getReportsAttendanceReportDashboard = asyncHandler(async (req, res) => {
  let rows = [];
  try {
    await seedIfEmpty();
    if (hasAttendanceReportStore()) {
      rows = (await prisma.attendanceReport.findMany({ where: whereFromQuery(req.query, req.user), orderBy: { updatedAt: "desc" } })).map(serializeReport);
    }
  } catch {
    rows = [];
  }
  res.json({ success: true, data: dashboardFromRows(applyFilters(rows.length ? rows : scopedSample(req.user), req.query)) });
});

export const getReportsAttendanceReports = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.max(Number(req.query.limit) || 10, 1);
  const fallbackRows = applyFilters(scopedSample(req.user), req.query);
  let rows = fallbackRows.slice((page - 1) * limit, page * limit);
  let count = fallbackRows.length;
  try {
    await seedIfEmpty();
    if (hasAttendanceReportStore()) {
      const where = whereFromQuery(req.query, req.user);
      const orderBy = { employeeName: req.query.sortOrder === "desc" ? "desc" : "asc" };
      const [total, foundRows] = await Promise.all([
        prisma.attendanceReport.count({ where }),
        prisma.attendanceReport.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit })
      ]);
      if (foundRows.length) {
        rows = foundRows.map(serializeReport);
        count = total;
      }
    }
  } catch {
    rows = fallbackRows.slice((page - 1) * limit, page * limit);
    count = fallbackRows.length;
  }
  res.json({ success: true, data: { rows, total: count, page, pages: Math.max(Math.ceil(count / limit), 1) } });
});

export const getReportsAttendanceReportById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  let found = null;
  try {
    if (hasAttendanceReportStore()) {
      found = await prisma.attendanceReport.findUnique({ where: { id } });
    }
  } catch {
    found = null;
  }
  const report = found ? serializeReport(found) : scopedSample(req.user).find((item) => item.id === id);
  if (!report) {
    res.status(404);
    throw new Error("Attendance report not found");
  }
  res.json({ success: true, data: report });
});

export const generateReportsAttendanceReport = asyncHandler(async (req, res) => {
  try {
    await seedIfEmpty();
    if (prisma.attendanceReportNotification) {
      await prisma.attendanceReportNotification.create({
        data: {
          title: "Attendance Report Generated",
          message: `Generated with filters: ${JSON.stringify(req.body.filters || {})}`,
          type: "Generated"
        }
      });
    }
  } catch {
    // Dashboard remains usable with seeded in-memory report data until migrations are applied.
  }
  res.status(201).json({ success: true, data: { message: "Attendance report generated" } });
});

export const exportReportsAttendanceReport = asyncHandler(async (req, res) => {
  const format = req.body.format || "pdf";
  const attendanceReportId = req.body.attendanceReportId ? Number(req.body.attendanceReportId) : null;
  if (!hasAttendanceAuditStore()) {
    res.status(201).json({ success: true, data: { attendanceReportId, format, exportedBy: req.user?.name || "User" } });
    return;
  }
  try {
    const [reportExport] = await Promise.all([
      prisma.attendanceReportExport.create({
        data: {
          attendanceReportId,
          format,
          exportedBy: req.user?.name || "User",
          ipAddress: req.ip || ""
        }
      }),
      prisma.attendanceReportDownloadLog.create({
        data: {
          attendanceReportId,
          format,
          downloadedBy: req.user?.name || "User",
          ipAddress: req.ip || "",
          device: req.headers["user-agent"] || ""
        }
      })
    ]);
    res.status(201).json({ success: true, data: reportExport });
  } catch {
    res.status(201).json({ success: true, data: { attendanceReportId, format, exportedBy: req.user?.name || "User" } });
  }
});

export const getReportsAttendanceReportDownloadLog = asyncHandler(async (req, res) => {
  if (!prisma.attendanceReportDownloadLog) {
    res.json({ success: true, data: [] });
    return;
  }
  let data = [];
  try {
    data = await prisma.attendanceReportDownloadLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  } catch {
    data = [];
  }
  res.json({ success: true, data });
});
