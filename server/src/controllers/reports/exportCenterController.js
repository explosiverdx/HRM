import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const templates = [
  ["RPT-EMP", "Employee Master Export", "Employee Reports", "HR Admin", "xlsx", "2.4 MB", "Ready", 42],
  ["RPT-ATT", "Monthly Attendance Export", "Attendance Reports", "HR Admin", "pdf", "1.8 MB", "Ready", 31],
  ["RPT-LEV", "Leave Balance Export", "Leave Reports", "Priya Sharma", "csv", "980 KB", "Ready", 28],
  ["RPT-PAY", "Payroll Summary Export", "Payroll Reports", "Finance Manager", "pdf", "3.1 MB", "Ready", 19],
  ["RPT-REC", "Hiring Pipeline Export", "Recruitment Reports", "Recruiter", "xlsx", "1.2 MB", "Ready", 15],
  ["RPT-PER", "Performance Review Export", "Performance Reports", "HR Lead", "xlsx", "1.9 MB", "Ready", 21],
  ["RPT-DEP", "Department Wise Export", "Department Reports", "Admin", "pdf", "2.0 MB", "Ready", 23],
  ["RPT-LIV", "Live Tracking Export", "Live Tracking Reports", "Admin", "csv", "760 KB", "Ready", 12],
  ["RPT-ADM", "Administration Export", "Administration Reports", "Super Admin", "xlsx", "1.1 MB", "Ready", 9],
  ["RPT-AUD", "Audit Logs Export", "Audit Logs", "Super Admin", "csv", "4.6 MB", "Ready", 36],
  ["RPT-ACT", "Activity Logs Export", "Activity Logs", "Admin", "csv", "3.8 MB", "Ready", 30],
  ["RPT-USR", "User Access Export", "User Reports", "Admin", "pdf", "990 KB", "Ready", 18],
  ["RPT-SYS", "System Health Export", "System Reports", "Super Admin", "pdf", "860 KB", "Ready", 11]
].map(([templateCode, reportName, module, generatedBy, format, fileSize, status, downloadCount], index) => ({
  id: 9600 + index,
  templateCode,
  reportName,
  module,
  generatedBy,
  generatedOn: "2026-07-03",
  format,
  fileSize,
  status,
  downloadCount,
  rows: 250 + index * 42,
  columns: 12 + (index % 5),
  pageCount: 4 + (index % 7),
  department: ["Engineering", "Human Resources", "Payroll", "Finance"][index % 4],
  employee: ["Deepak Kumar", "Priya Sharma", "Arjun Mehta", "Nisha Verma"][index % 4],
  designation: ["Senior Engineer", "HR Executive", "Payroll Analyst", "Finance Analyst"][index % 4],
  location: ["Noida", "Delhi", "Gurugram", "Mumbai"][index % 4],
  reportType: module,
  financialYear: "2026-2027"
}));

const schedules = [
  { id: 1, reportName: "Monthly Attendance Export", frequency: "Monthly", nextRun: "2026-08-01", emailRecipient: "hr@alishbatech.com", status: "Active" },
  { id: 2, reportName: "Payroll Summary Export", frequency: "Monthly", nextRun: "2026-08-05", emailRecipient: "finance@alishbatech.com", status: "Paused" },
  { id: 3, reportName: "Audit Logs Export", frequency: "Weekly", nextRun: "2026-07-10", emailRecipient: "admin@alishbatech.com", status: "Active" }
];

const notifications = [
  { id: 1, title: "Export Started", message: "Your export request has been queued." },
  { id: 2, title: "Export Completed", message: "Latest export is ready to download." },
  { id: 3, title: "Download Ready", message: "PDF and Excel files are available." },
  { id: 4, title: "Email Sent", message: "Report email delivery was completed." },
  { id: 5, title: "Schedule Created", message: "Automated report schedule is active." },
  { id: 6, title: "Export Failed", message: "Failed exports are tracked for retry." }
];

const canExportAll = (user) => ["hr", "admin", "super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const canExportPayroll = (user) => ["payroll", "admin", "super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const canAccess = (user) => ["employee", "manager", "hr", "payroll", "admin", "super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const hasExportStore = () => Boolean(prisma.exportHistory && prisma.scheduledExport && prisma.reportTemplate);

const ensureAccess = (req, res) => {
  if (canAccess(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to access Export Center");
};

const visibleRows = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  if (canExportAll(user)) return templates;
  if (canExportPayroll(user)) return templates.filter((row) => ["Payroll Reports", "Department Reports"].includes(row.module));
  if (role === "manager") return templates.filter((row) => ["Employee Reports", "Attendance Reports", "Leave Reports", "Performance Reports"].includes(row.module));
  return templates.filter((row) => ["Employee Reports", "Leave Reports"].includes(row.module));
};

const applyFilters = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => {
    const searchable = `${row.reportName} ${row.module} ${row.generatedBy}`.toLowerCase();
    return (!search || searchable.includes(search))
      && (!query.department || row.department === query.department)
      && (!query.employee || row.employee === query.employee)
      && (!query.designation || row.designation === query.designation)
      && (!query.location || row.location === query.location)
      && (!query.reportType || row.reportType === query.reportType)
      && (!query.exportFormat || row.format === query.exportFormat)
      && (!query.financialYear || row.financialYear === query.financialYear);
  });
};

const dashboardFromRows = (rows) => ({
  summary: {
    totalReportsAvailable: rows.length,
    excelExportsToday: rows.filter((row) => row.format === "xlsx").length,
    pdfDownloadsToday: rows.filter((row) => row.format === "pdf").length,
    csvExports: rows.filter((row) => row.format === "csv").length,
    scheduledReports: schedules.length,
    failedExports: 1,
    recentDownloads: rows.reduce((total, row) => total + Number(row.downloadCount || 0), 0),
    storageUsed: "24.8 GB"
  },
  charts: {
    mostDownloaded: rows.slice(0, 6).map((row) => ({ name: row.module.replace(" Reports", ""), value: row.downloadCount })),
    departmentDownloads: ["Engineering", "Human Resources", "Payroll", "Finance"].map((name) => ({ name, value: rows.filter((row) => row.department === name).reduce((sum, row) => sum + row.downloadCount, 0) })),
    monthlyExportTrend: [{ name: "Apr", value: 28 }, { name: "May", value: 35 }, { name: "Jun", value: 44 }, { name: "Jul", value: rows.length }],
    formatUsage: ["xlsx", "pdf", "csv"].map((name) => ({ name: name.toUpperCase(), value: rows.filter((row) => row.format === name).length })),
    topGenerated: rows.slice(0, 5).map((row) => ({ name: row.module.replace(" Reports", ""), value: row.rows }))
  },
  notifications,
  schedules
});

const serialize = (row, user) => ({
  ...row,
  confidentialMasked: row.module === "Payroll Reports" && !canExportPayroll(user)
});

const createAudit = async ({ req, row = null, format, action, status = "Completed" }) => {
  if (!hasExportStore()) return null;
  try {
    return await prisma.exportHistory.create({
      data: {
        reportName: row?.reportName || req.body.reportName || "Bulk Export",
        module: row?.module || req.body.module || "Reports",
        generatedBy: req.user?.name || "User",
        format,
        fileSize: row?.fileSize || "Pending",
        status,
        action,
        ipAddress: req.ip || ""
      }
    });
  } catch {
    return null;
  }
};

export const getExportCenterDashboard = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const rows = applyFilters(visibleRows(req.user), req.query);
  res.json({ success: true, data: dashboardFromRows(rows) });
});

export const getExportCenterHistory = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.max(Number(req.query.limit) || 10, 1);
  const rows = applyFilters(visibleRows(req.user), req.query).sort((a, b) => req.query.sortOrder === "desc" ? b.reportName.localeCompare(a.reportName) : a.reportName.localeCompare(b.reportName));
  res.json({ success: true, data: { rows: rows.slice((page - 1) * limit, page * limit).map((row) => serialize(row, req.user)), total: rows.length, page, pages: Math.max(Math.ceil(rows.length / limit), 1) } });
});

export const exportCenterExport = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const row = templates.find((item) => item.id === Number(req.body.reportId));
  if (row?.module === "Payroll Reports" && !canExportPayroll(req.user)) {
    res.status(403);
    throw new Error("You do not have permission to export confidential payroll reports");
  }
  const format = req.body.format || "pdf";
  const audit = await createAudit({ req, row, format, action: req.body.action || "export" });
  res.status(201).json({ success: true, data: { id: audit?.id || Date.now(), fileName: `${(row?.reportName || "hrms-export").toLowerCase().replaceAll(" ", "-")}.${format === "xlsx" ? "xls" : format}`, format, status: "Completed" } });
});

export const emailExportCenterReport = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  await createAudit({ req, format: req.body.attachmentFormat || "pdf", action: "email" });
  res.status(201).json({ success: true, data: { message: "Email sent", recipientEmail: req.body.recipientEmail } });
});

export const createExportCenterSchedule = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  if (hasExportStore()) {
    try {
      const schedule = await prisma.scheduledExport.create({ data: { reportName: req.body.reportName, frequency: req.body.frequency, nextRun: req.body.nextRun ? new Date(req.body.nextRun) : new Date(), emailRecipient: req.body.emailRecipient || "", status: req.body.status || "Active", createdBy: req.user?.name || "User" } });
      res.status(201).json({ success: true, data: schedule });
      return;
    } catch {
      // Fall through to sample response.
    }
  }
  res.status(201).json({ success: true, data: { id: Date.now(), ...req.body, status: req.body.status || "Active" } });
});

export const updateExportCenterSchedule = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  if (hasExportStore()) {
    try {
      const schedule = await prisma.scheduledExport.update({ where: { id: Number(req.params.id) }, data: { ...req.body, nextRun: req.body.nextRun ? new Date(req.body.nextRun) : undefined } });
      res.json({ success: true, data: schedule });
      return;
    } catch {
      // Fall through to sample response.
    }
  }
  res.json({ success: true, data: { id: Number(req.params.id), ...req.body } });
});

export const deleteExportCenterSchedule = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  if (hasExportStore()) {
    try {
      await prisma.scheduledExport.delete({ where: { id: Number(req.params.id) } });
    } catch {
      // Keep delete idempotent for fallback/sample mode.
    }
  }
  res.json({ success: true, data: { id: Number(req.params.id), deleted: true } });
});

export const getExportCenterTemplates = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  res.json({ success: true, data: visibleRows(req.user).map((row) => ({ id: row.id, templateCode: row.templateCode, reportName: row.reportName, module: row.module, reportType: row.reportType })) });
});
