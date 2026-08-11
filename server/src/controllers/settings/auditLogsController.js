import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const viewRoles = ["admin", "super admin", "superadmin", "hr"];
const fullRoles = ["admin", "super admin", "superadmin"];
const categories = ["Login History", "Logout History", "User Activity Logs", "Admin Action Logs", "Role & Permission Changes", "Employee Data Changes", "Payroll Changes", "Attendance Changes", "Leave Changes", "Recruitment Changes", "Report Downloads", "Export Logs", "Security Alerts", "System Errors"];
const severityLevels = ["Info", "Low", "Medium", "High", "Critical"];
const statuses = ["Success", "Failed", "Warning", "Blocked", "Unauthorized"];

let logs = [
  { id: 1, logId: "AUD-0001", userName: "Admin User", userRole: "admin", module: "Authentication", actionType: "Login History", description: "Admin logged in successfully", oldValue: "", newValue: "", ipAddress: "127.0.0.1", device: "Windows Desktop", browser: "Chrome", location: "Hyderabad", timestamp: "2026-07-06 09:05", status: "Success", severity: "Info", relatedRecordId: "USR-001", timeline: ["Login page opened", "Credentials verified", "Token issued"] },
  { id: 2, logId: "AUD-0002", userName: "Unknown User", userRole: "guest", module: "Authentication", actionType: "Failed Login Attempts", description: "Failed login attempt for admin@hrms.com", oldValue: "", newValue: "", ipAddress: "103.44.21.18", device: "Mobile", browser: "Edge", location: "Unknown", timestamp: "2026-07-06 09:18", status: "Failed", severity: "High", relatedRecordId: "LOGIN-FAIL-44", timeline: ["Login submitted", "Password mismatch", "Attempt recorded"] },
  { id: 3, logId: "AUD-0003", userName: "Priya Sharma", userRole: "hr", module: "Employee", actionType: "Employee Data Changes", description: "Employee work location updated", oldValue: "Remote", newValue: "Hyderabad Head Office", ipAddress: "127.0.0.1", device: "Windows Desktop", browser: "Chrome", location: "Hyderabad", timestamp: "2026-07-06 10:30", status: "Success", severity: "Medium", relatedRecordId: "EMP-101", timeline: ["Employee opened", "Location changed", "Audit saved"] },
  { id: 4, logId: "AUD-0004", userName: "Rahul Singh", userRole: "payroll", module: "Payroll", actionType: "Payroll Changes", description: "Payroll export downloaded", oldValue: "****", newValue: "Masked export generated", ipAddress: "127.0.0.1", device: "Windows Desktop", browser: "Chrome", location: "Noida", timestamp: "2026-07-06 11:10", status: "Warning", severity: "High", relatedRecordId: "PAY-2026-07", timeline: ["Payroll report opened", "Export requested", "Sensitive export alert created"] },
  { id: 5, logId: "AUD-0005", userName: "Admin User", userRole: "admin", module: "Settings", actionType: "Role & Permission Changes", description: "Role permission matrix updated", oldValue: "Masked previous permissions", newValue: "Masked new permissions", ipAddress: "127.0.0.1", device: "Windows Desktop", browser: "Chrome", location: "Hyderabad", timestamp: "2026-07-06 11:35", status: "Success", severity: "Critical", relatedRecordId: "ROLE-HR", timeline: ["Role opened", "Permission changed", "Approval logged"] }
];

let securityAlerts = [
  { id: 1, alertType: "Failed Login Attempt", userName: "Unknown User", ipAddress: "103.44.21.18", severity: "High", status: "Open", createdAt: "2026-07-06 09:18" },
  { id: 2, alertType: "Sensitive Data Exported", userName: "Rahul Singh", ipAddress: "127.0.0.1", severity: "High", status: "Reviewed", createdAt: "2026-07-06 11:10" },
  { id: 3, alertType: "Permission Change", userName: "Admin User", ipAddress: "127.0.0.1", severity: "Critical", status: "Reviewed", createdAt: "2026-07-06 11:35" }
];

let notifications = [
  { id: 1, title: "Failed Login Attempt", message: "Failed login attempt detected for admin@hrms.com", type: "Security", createdAt: "2026-07-06 09:18" },
  { id: 2, title: "Role Changed", message: "Role permissions were updated", type: "Audit", createdAt: "2026-07-06 11:35" },
  { id: 3, title: "Sensitive Data Exported", message: "Payroll export was downloaded", type: "Export", createdAt: "2026-07-06 11:10" }
];

const hasStore = () => Boolean(prisma.auditLog && prisma.securityAlert && prisma.auditNotification);
const canView = (user) => viewRoles.includes((user?.role || "").toLowerCase());
const canExport = (user) => fullRoles.includes((user?.role || "").toLowerCase());

const ensureView = (req, res) => {
  if (canView(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to view audit logs");
};

const ensureExport = (req, res) => {
  if (canExport(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to export audit logs");
};

const mask = (value) => {
  if (!value) return "";
  if (/password|salary|token|account|permission/i.test(String(value))) return "****";
  return String(value);
};

const loadStore = async () => {
  if (!hasStore()) return;
  const stored = await prisma.auditLog.findMany({ orderBy: { id: "desc" } }).catch(() => []);
  if (!stored.length) {
    await prisma.auditLog.createMany({ data: logs.map(({ id, timeline, ...row }) => ({ ...row, activityTimeline: timeline.join(" | ") })), skipDuplicates: true }).catch(() => null);
    await prisma.securityAlert.createMany({ data: securityAlerts.map(({ id, ...row }) => row), skipDuplicates: true }).catch(() => null);
    await prisma.auditNotification.createMany({ data: notifications.map(({ id, ...row }) => row), skipDuplicates: true }).catch(() => null);
    return;
  }
  logs = stored.map((row) => ({ ...row, timeline: String(row.activityTimeline || "").split(" | ").filter(Boolean), oldValue: mask(row.oldValue), newValue: mask(row.newValue) }));
  securityAlerts = await prisma.securityAlert.findMany({ orderBy: { id: "desc" } }).catch(() => securityAlerts);
  notifications = await prisma.auditNotification.findMany({ orderBy: { id: "desc" } }).catch(() => notifications);
};

const applyFilters = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => (!search || JSON.stringify(row).toLowerCase().includes(search))
    && (!query.role || row.userRole === query.role)
    && (!query.module || row.module === query.module)
    && (!query.actionType || row.actionType === query.actionType)
    && (!query.status || row.status === query.status)
    && (!query.ipAddress || row.ipAddress.includes(query.ipAddress))
    && (!query.device || row.device.toLowerCase().includes(String(query.device).toLowerCase()))
    && (!query.severity || row.severity === query.severity));
};

const paginate = (rows, query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const sortBy = query.sortBy || "timestamp";
  const sortOrder = query.sortOrder === "asc" ? 1 : -1;
  const sorted = [...rows].sort((a, b) => String(a[sortBy] ?? "").localeCompare(String(b[sortBy] ?? "")) * sortOrder);
  return { rows: sorted.slice((page - 1) * limit, page * limit), total: sorted.length, page, pages: Math.ceil(sorted.length / limit) || 1 };
};

const dashboard = () => ({
  totalLogs: logs.length,
  loginLogs: logs.filter((row) => row.actionType === "Login History").length,
  adminActions: logs.filter((row) => row.actionType === "Admin Action Logs" || row.userRole === "admin").length,
  failedLoginAttempts: logs.filter((row) => row.actionType === "Failed Login Attempts" || row.status === "Failed").length,
  dataChanges: logs.filter((row) => row.actionType.includes("Changes")).length,
  securityAlerts: securityAlerts.length,
  todaysActivities: logs.filter((row) => row.timestamp.startsWith("2026-07-06")).length,
  suspiciousActivities: logs.filter((row) => ["High", "Critical"].includes(row.severity)).length
});

export const getAuditLogsDashboard = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: dashboard() });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: { ...paginate(applyFilters(logs, req.query), req.query), categories, severityLevels, statuses, securityAlerts, notifications } });
});

export const getAuditLogById = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  const row = logs.find((item) => String(item.id) === String(req.params.id));
  if (!row) {
    res.status(404);
    throw new Error("Audit log not found");
  }
  res.json({ success: true, data: row });
});

export const getAuditLoginHistory = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: logs.filter((row) => ["Login History", "Logout History", "Failed Login Attempts"].includes(row.actionType)) });
});

export const getAuditSecurityAlerts = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: securityAlerts });
});

export const exportAuditLogs = asyncHandler(async (req, res) => {
  ensureExport(req, res);
  await loadStore();
  const format = req.body.format || "csv";
  notifications = [{ id: Date.now(), title: "Audit Report Generated", message: `Audit logs exported as ${format.toUpperCase()}`, type: "Audit", createdAt: new Date().toISOString().slice(0, 10) }, ...notifications];
  res.json({ success: true, data: { format, records: applyFilters(logs, req.body), generatedAt: new Date().toISOString() } });
});

export const getAuditReport = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: { reportType: req.query.type || "Daily Audit Report", summary: dashboard(), records: applyFilters(logs, req.query), notifications } });
});
