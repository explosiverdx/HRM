import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const sampleReports = [
  {
    id: 9001,
    employeeId: "EMP-1001",
    employeeName: "Deepak Kumar",
    employeeEmail: "deepak@hrms.com",
    department: "Engineering",
    designation: "Senior Engineer",
    manager: "Anita Manager",
    location: "Noida",
    joiningDate: "2025-01-12",
    employmentType: "Full Time",
    status: "Active",
    email: "deepak@alishbatech.com",
    phone: "+91 98765 10001",
    documentsStatus: "Complete",
    attendanceSummary: "Average attendance 94%, 2 late arrivals, 0 missing punches.",
    leaveSummary: "Used 4 days, pending 1 day, remaining 12 days.",
    payrollSummary: "Payroll processed successfully for current cycle.",
    documents: "Aadhaar, PAN, offer letter, joining form",
    assets: "Laptop, ID card, access card",
    trainingDetails: "Security awareness, HRMS onboarding",
    performanceSummary: "Meets expectations with strong delivery quality.",
    historyNotes: "Confirmed employee with clean service history."
  },
  {
    id: 9002,
    employeeId: "EMP-1002",
    employeeName: "Priya Sharma",
    employeeEmail: "priya@hrms.com",
    department: "Human Resources",
    designation: "HR Executive",
    manager: "HR Lead",
    location: "Delhi",
    joiningDate: "2025-03-04",
    employmentType: "Full Time",
    status: "Active",
    email: "priya@alishbatech.com",
    phone: "+91 98765 10002",
    documentsStatus: "Pending",
    attendanceSummary: "Average attendance 96%, no missing punches.",
    leaveSummary: "Used 2 days, remaining 14 days.",
    payrollSummary: "Payroll active, bank verification complete.",
    documents: "PAN pending, joining form uploaded",
    assets: "Laptop, ID card",
    trainingDetails: "Recruitment process, employee relations",
    performanceSummary: "Strong HR operations support.",
    historyNotes: "New joiner document follow-up required."
  },
  {
    id: 9003,
    employeeId: "EMP-1003",
    employeeName: "Arjun Mehta",
    employeeEmail: "arjun@hrms.com",
    department: "Payroll",
    designation: "Payroll Analyst",
    manager: "Finance Manager",
    location: "Gurugram",
    joiningDate: "2024-10-18",
    employmentType: "Full Time",
    status: "Inactive",
    email: "arjun@alishbatech.com",
    phone: "+91 98765 10003",
    documentsStatus: "Complete",
    attendanceSummary: "Exit attendance reconciled.",
    leaveSummary: "Leave encashment processed.",
    payrollSummary: "Final settlement pending finance closure.",
    documents: "Exit checklist, resignation letter",
    assets: "Laptop returned",
    trainingDetails: "Payroll compliance",
    performanceSummary: "Good performance before exit.",
    historyNotes: "Resigned employee, FNF in progress."
  },
  {
    id: 9004,
    employeeId: "EMP-1004",
    employeeName: "Nisha Verma",
    employeeEmail: "nisha@hrms.com",
    department: "Finance",
    designation: "Finance Analyst",
    manager: "Finance Manager",
    location: "Mumbai",
    joiningDate: "2026-06-01",
    employmentType: "Contract",
    status: "Active",
    email: "nisha@alishbatech.com",
    phone: "+91 98765 10004",
    documentsStatus: "Pending",
    attendanceSummary: "New joiner attendance capture started.",
    leaveSummary: "No leave used.",
    payrollSummary: "First payroll setup in progress.",
    documents: "Address proof pending",
    assets: "Laptop allocated",
    trainingDetails: "Finance onboarding",
    performanceSummary: "Under probation review.",
    historyNotes: "Probation employee."
  }
];

const canViewAll = (user) => ["admin", "super admin", "superadmin", "hr"].includes((user?.role || "").toLowerCase());

const scopedSample = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  if (canViewAll(user)) return sampleReports;
  if (role === "manager") return sampleReports.filter((report) => report.manager.toLowerCase().includes((user?.name || "").toLowerCase()));
  return sampleReports.filter((report) => report.employeeEmail === user?.email);
};

const serializeReport = (report) => ({
  id: report.id,
  employeeId: report.employeeCode || report.employeeId,
  employeeName: report.employeeName,
  employeeEmail: report.employeeEmail,
  department: report.department,
  designation: report.designation,
  manager: report.manager,
  location: report.location,
  joiningDate: report.joiningDate,
  employmentType: report.employmentType,
  status: report.status,
  email: report.email,
  phone: report.phone,
  documentsStatus: report.documentsStatus || (report.documents?.toLowerCase().includes("pending") ? "Pending" : "Complete"),
  attendanceSummary: report.attendanceSummary,
  leaveSummary: report.leaveSummary,
  payrollSummary: report.payrollSummary,
  documents: report.documents,
  assets: report.assets,
  trainingDetails: report.trainingDetails,
  performanceSummary: report.performanceSummary,
  historyNotes: report.historyNotes
});

const applyFilters = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => {
    const searchable = `${row.employeeId} ${row.employeeName} ${row.email}`.toLowerCase();
    return (!search || searchable.includes(search))
      && (!query.department || row.department === query.department)
      && (!query.designation || row.designation === query.designation)
      && (!query.manager || row.manager === query.manager)
      && (!query.location || row.location === query.location)
      && (!query.employmentType || row.employmentType === query.employmentType)
      && (!query.status || row.status === query.status)
      && (!query.documentStatus || row.documentsStatus === query.documentStatus);
  });
};

const whereFromQuery = (query, user) => {
  const where = {};
  if (!canViewAll(user)) {
    const role = (user?.role || "employee").toLowerCase();
    if (role === "manager") where.manager = { contains: user?.name || "", mode: "insensitive" };
    else where.employeeEmail = user?.email || "";
  }
  ["department", "designation", "manager", "location", "employmentType", "status"].forEach((field) => {
    if (query[field]) where[field] = query[field];
  });
  if (query.search) {
    where.OR = [
      { employeeCode: { contains: query.search, mode: "insensitive" } },
      { employeeName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } }
    ];
  }
  return where;
};

const countBy = (rows, key) => Object.entries(rows.reduce((acc, row) => ({ ...acc, [row[key]]: (acc[row[key]] || 0) + 1 }), {})).map(([name, value]) => ({ name, value }));

const dashboardFromRows = (rows) => {
  const departments = new Set(rows.map((row) => row.department));
  return {
    summary: {
      totalEmployees: rows.length,
      activeEmployees: rows.filter((row) => row.status === "Active").length,
      inactiveEmployees: rows.filter((row) => row.status !== "Active").length,
      newJoiners: rows.filter((row) => new Date(row.joiningDate) >= new Date("2026-06-01")).length,
      employeesOnLeave: 1,
      pendingDocuments: rows.filter((row) => row.documentsStatus === "Pending").length,
      resignedEmployees: rows.filter((row) => ["Resigned", "Inactive"].includes(row.status)).length,
      departmentCount: departments.size
    },
    charts: {
      departmentEmployees: countBy(rows, "department"),
      locationEmployees: countBy(rows, "location"),
      activeInactive: countBy(rows, "status"),
      monthlyJoiners: [{ name: "Jan", value: 1 }, { name: "Mar", value: 1 }, { name: "Jun", value: 2 }],
      employmentTypes: countBy(rows, "employmentType"),
      documentPendingTrend: [{ name: "Apr", value: 4 }, { name: "May", value: 3 }, { name: "Jun", value: 2 }, { name: "Jul", value: 2 }],
      resignationTrend: [{ name: "Q1", value: 0 }, { name: "Q2", value: 1 }, { name: "Q3", value: 0 }]
    },
    notifications: [
      { id: 1, title: "Employee Report Generated", message: "Latest employee master data is ready." },
      { id: 2, title: "Pending Documents Found", message: "2 employee profiles need document follow-up." },
      { id: 3, title: "Report Downloaded", message: "Download activity is captured in audit logs." }
    ]
  };
};

const seedIfEmpty = async () => {
  const count = await prisma.employeeReport.count();
  if (count) return;
  for (const report of sampleReports) {
    await prisma.employeeReport.create({
      data: {
        reportNumber: `ER-${report.employeeId}`,
        employeeCode: report.employeeId,
        employeeName: report.employeeName,
        employeeEmail: report.employeeEmail,
        department: report.department,
        designation: report.designation,
        manager: report.manager,
        location: report.location,
        joiningDate: new Date(report.joiningDate),
        employmentType: report.employmentType,
        status: report.status,
        email: report.email,
        phone: report.phone,
        attendanceSummary: report.attendanceSummary,
        leaveSummary: report.leaveSummary,
        payrollSummary: report.payrollSummary,
        performanceSummary: report.performanceSummary,
        documents: report.documents,
        assets: report.assets,
        trainingDetails: report.trainingDetails,
        historyNotes: report.historyNotes
      }
    });
  }
};

export const getReportsEmployeeReportDashboard = asyncHandler(async (req, res) => {
  await seedIfEmpty();
  const rows = (await prisma.employeeReport.findMany({ where: whereFromQuery(req.query, req.user), orderBy: { updatedAt: "desc" } })).map(serializeReport);
  res.json({ success: true, data: dashboardFromRows(applyFilters(rows.length ? rows : scopedSample(req.user), req.query)) });
});

export const getReportsEmployeeReports = asyncHandler(async (req, res) => {
  await seedIfEmpty();
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.max(Number(req.query.limit) || 10, 1);
  const orderBy = { employeeName: req.query.sortOrder === "desc" ? "desc" : "asc" };
  const where = whereFromQuery(req.query, req.user);
  const [total, foundRows] = await Promise.all([
    prisma.employeeReport.count({ where }),
    prisma.employeeReport.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit })
  ]);
  const fallbackRows = applyFilters(scopedSample(req.user), req.query);
  const rows = foundRows.length ? foundRows.map(serializeReport) : fallbackRows.slice((page - 1) * limit, page * limit);
  const count = total || fallbackRows.length;
  res.json({ success: true, data: { rows, total: count, page, pages: Math.max(Math.ceil(count / limit), 1) } });
});

export const getReportsEmployeeReportById = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const found = await prisma.employeeReport.findUnique({ where: { id } });
  const report = found ? serializeReport(found) : scopedSample(req.user).find((item) => item.id === id);
  if (!report) {
    res.status(404);
    throw new Error("Employee report not found");
  }
  res.json({ success: true, data: report });
});

export const generateReportsEmployeeReport = asyncHandler(async (req, res) => {
  const report = await prisma.employeeReport.findFirst({ orderBy: { updatedAt: "desc" } });
  if (report) {
    await prisma.reportHistory.create({
      data: {
        employeeReportId: report.id,
        action: "Generated",
        actor: req.user?.name || "System",
        notes: `Generated from Reports Dashboard with filters: ${JSON.stringify(req.body.filters || {})}`
      }
    });
  }
  res.status(201).json({ success: true, data: { message: "Employee report generated" } });
});

export const exportReportsEmployeeReport = asyncHandler(async (req, res) => {
  const format = req.body.format || "pdf";
  const employeeReportId = req.body.employeeReportId ? Number(req.body.employeeReportId) : null;
  const [reportExport] = await Promise.all([
    prisma.employeeReportExport.create({
      data: {
        employeeReportId,
        format,
        exportedBy: req.user?.name || "User",
        ipAddress: req.ip || ""
      }
    }),
    prisma.employeeReportDownloadLog.create({
      data: {
        employeeReportId,
        format,
        downloadedBy: req.user?.name || "User",
        ipAddress: req.ip || "",
        device: req.headers["user-agent"] || ""
      }
    })
  ]);
  res.status(201).json({ success: true, data: reportExport });
});

export const getReportsEmployeeReportDownloadLog = asyncHandler(async (req, res) => {
  const data = await prisma.employeeReportDownloadLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  res.json({ success: true, data });
});
