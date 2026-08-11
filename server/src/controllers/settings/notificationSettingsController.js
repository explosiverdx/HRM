import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const adminRoles = ["admin", "super admin", "superadmin"];
const modules = ["Attendance", "Leave", "Payroll", "Recruitment", "Performance", "Administration", "Reports"];
const channelNames = ["Email", "SMS", "Push Notification", "WhatsApp", "In-App Notification", "Browser Notification"];

let settings = {
  enableAllNotifications: true,
  quietHours: "22:00 - 07:00",
  weekendNotifications: false,
  holidayNotifications: false,
  workingHourNotifications: true,
  notificationSound: true,
  desktopNotification: true,
  mobileNotification: true
};

let channels = channelNames.map((name, index) => ({ id: index + 1, name, enabled: name !== "SMS", defaultSender: name === "Email" ? "hr@alishbatech.com" : "AlishbaTech HRMS", priority: index < 2 ? "High" : "Medium", retryAttempts: index < 2 ? 3 : 1, deliveryStatus: "Healthy" }));
let moduleNotifications = [
  ["Attendance", ["Check In Reminder", "Check Out Reminder", "Late Arrival", "Half Day", "Absent Alert", "Overtime Approval"]],
  ["Leave", ["Leave Applied", "Leave Approved", "Leave Rejected", "Leave Cancelled", "Leave Balance Alert"]],
  ["Payroll", ["Salary Generated", "Payslip Available", "Payroll Approved", "Payroll Failed", "Bonus Released"]],
  ["Recruitment", ["Candidate Applied", "Interview Scheduled", "Interview Reminder", "Interview Result", "Offer Letter Sent"]],
  ["Performance", ["KPI Due", "Review Reminder", "Rating Submitted", "Manager Feedback", "Appraisal Completed"]],
  ["Administration", ["User Created", "Role Changed", "Permission Updated", "Security Alert", "Audit Alert"]],
  ["Reports", ["Report Generated", "Export Completed", "Scheduled Report Ready"]]
].flatMap(([module, events]) => events.map((event, index) => ({ id: `${module}-${index}`, module, event, enabled: true })));

let rules = [
  { id: 1, ruleName: "Late Arrival Email", module: "Attendance", triggerEvent: "Late Arrival", channel: "Email", recipients: "Employee, Manager, HR", recipientType: "Role", recipientEmail: "hr@alishbatech.com", recipientPhone: "", messageTemplate: "Attendance Reminder", priority: "High", delay: "0 minutes", repeat: "Once", status: "Active", lastTriggered: "2026-07-06 09:45" },
  { id: 2, ruleName: "Leave Approval In-App", module: "Leave", triggerEvent: "Leave Approved", channel: "In-App Notification", recipients: "Employee", recipientType: "Employee", recipientEmail: "", recipientPhone: "", messageTemplate: "Leave Approval", priority: "Medium", delay: "0 minutes", repeat: "Once", status: "Active", lastTriggered: "2026-07-05 15:10" },
  { id: 3, ruleName: "Payslip WhatsApp", module: "Payroll", triggerEvent: "Payslip Available", channel: "WhatsApp", recipients: "All Employees", recipientType: "Role", recipientEmail: "", recipientPhone: "+91 90000 00000", messageTemplate: "Salary Notification", priority: "High", delay: "5 minutes", repeat: "Once", status: "Draft", lastTriggered: "-" }
];

let templates = [
  { id: 1, name: "Welcome Email", type: "Email", subject: "Welcome to AlishbaTech", body: "Hello {{employeeName}}, welcome to AlishbaTech HRMS.", variables: "{{employeeName}}, {{loginUrl}}", preview: "Hello Ananya, welcome to AlishbaTech HRMS.", status: "Active" },
  { id: 2, name: "Leave Approval", type: "Email", subject: "Leave Approved", body: "Your leave from {{fromDate}} to {{toDate}} has been approved.", variables: "{{fromDate}}, {{toDate}}", preview: "Your leave has been approved.", status: "Active" },
  { id: 3, name: "Attendance Reminder", type: "SMS", subject: "", body: "Reminder: please complete your attendance action.", variables: "{{employeeName}}", preview: "Reminder: please complete your attendance action.", status: "Active" },
  { id: 4, name: "Salary Notification", type: "WhatsApp", subject: "", body: "Your salary notification for {{month}} is available.", variables: "{{month}}", preview: "Your salary notification is available.", status: "Active" },
  { id: 5, name: "Push Alert", type: "Push", subject: "HRMS Alert", body: "Open HRMS for the latest update.", variables: "{{redirectUrl}}", preview: "HRMS Alert - Open HRMS.", icon: "bell", redirectUrl: "/employees/notifications", actionButton: "Open", status: "Active" }
];

let schedules = [
  { id: 1, notificationName: "Daily Check In Reminder", frequency: "Daily", scheduleTime: "09:20", recipients: "All Employees", status: "Active", nextRun: "2026-07-07 09:20", actions: "Edit" },
  { id: 2, notificationName: "Monthly Payslip Alert", frequency: "Monthly", scheduleTime: "18:00", recipients: "All Employees", status: "Active", nextRun: "2026-07-31 18:00", actions: "Edit" },
  { id: 3, notificationName: "Weekly Report Ready", frequency: "Weekly", scheduleTime: "17:30", recipients: "Managers", status: "Paused", nextRun: "2026-07-10 17:30", actions: "Resume" }
];

let history = [
  { id: 1, date: "2026-07-06 09:45", user: "Ananya Rao", module: "Attendance", channel: "Email", message: "Late arrival reminder sent", deliveryStatus: "Delivered", error: "", sentBy: "System" },
  { id: 2, date: "2026-07-05 15:10", user: "Imran Khan", module: "Leave", channel: "In-App Notification", message: "Leave approval update sent", deliveryStatus: "Delivered", error: "", sentBy: "HR" },
  { id: 3, date: "2026-07-04 18:00", user: "Sara Khan", module: "Payroll", channel: "SMS", message: "Payroll alert failed", deliveryStatus: "Failed", error: "Gateway timeout", sentBy: "System" }
];

let preferences = ["Super Admin", "Admin", "HR", "Manager", "Employee", "Recruiter", "Payroll", "Finance"].map((role, index) => ({ id: index + 1, role, email: true, sms: role === "Payroll", whatsapp: role !== "Employee", push: true, browser: true, inApp: true }));
let auditLogs = [{ id: 1, action: "Notification rule updated", actor: "Admin", notes: "Late Arrival Email set active", createdAt: "2026-07-06 09:30" }];

const canManage = (user) => adminRoles.includes((user?.role || "").toLowerCase());
const hasStore = () => Boolean(prisma.notificationSetting && prisma.notificationRule && prisma.notificationChannel && prisma.notificationSchedule && prisma.notificationAuditLog);

const ensureManage = (req, res) => {
  if (canManage(req.user)) return;
  res.status(403);
  throw new Error("Only Admin/Super Admin can modify notification settings");
};

const audit = async (req, action, notes = "") => {
  const row = { id: Date.now(), action, actor: req.user?.name || "User", notes, createdAt: new Date().toLocaleString() };
  auditLogs = [row, ...auditLogs];
  if (hasStore()) await prisma.notificationAuditLog.create({ data: { action, actor: row.actor, notes } }).catch(() => null);
};

const dashboard = () => ({
  totalNotificationRules: rules.length,
  activeNotifications: rules.filter((row) => row.status === "Active").length,
  emailNotifications: rules.filter((row) => row.channel === "Email").length,
  smsNotifications: rules.filter((row) => row.channel === "SMS").length,
  pushNotifications: rules.filter((row) => row.channel === "Push Notification").length + rules.filter((row) => row.channel === "In-App Notification").length,
  whatsAppNotifications: rules.filter((row) => row.channel === "WhatsApp").length,
  pendingAlerts: schedules.filter((row) => row.status === "Paused").length,
  failedNotifications: history.filter((row) => row.deliveryStatus === "Failed").length
});

const filteredRules = (query) => {
  const search = (query.search || "").toLowerCase();
  return rules.filter((row) => (!search || JSON.stringify(row).toLowerCase().includes(search))
    && (!query.module || row.module === query.module)
    && (!query.channel || row.channel === query.channel)
    && (!query.status || row.status === query.status));
};

const filteredHistory = (query) => {
  const search = (query.search || "").toLowerCase();
  return history.filter((row) => (!search || JSON.stringify(row).toLowerCase().includes(search))
    && (!query.module || row.module === query.module)
    && (!query.channel || row.channel === query.channel)
    && (!query.status || row.deliveryStatus === query.status));
};

const pageRows = (rows, query) => {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const sortBy = query.sortBy || "ruleName";
  const sortOrder = query.sortOrder === "desc" ? -1 : 1;
  const sorted = [...rows].sort((a, b) => String(a[sortBy] ?? "").localeCompare(String(b[sortBy] ?? "")) * sortOrder);
  return { rows: sorted.slice((page - 1) * limit, page * limit), total: sorted.length, page, pages: Math.ceil(sorted.length / limit) || 1 };
};

export const getNotificationSettingsDashboard = asyncHandler(async (req, res) => {
  res.json({ success: true, data: dashboard() });
});

export const getNotificationSettings = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { settings, channels, moduleNotifications, schedules, auditLogs, modules, channelNames } });
});

export const updateNotificationSettings = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  settings = { ...settings, ...(req.body.settings || req.body) };
  channels = Array.isArray(req.body.channels) ? req.body.channels : channels;
  moduleNotifications = Array.isArray(req.body.moduleNotifications) ? req.body.moduleNotifications : moduleNotifications;
  await audit(req, "Notification Settings Updated", "Global settings, channels, or module toggles updated");
  res.json({ success: true, data: { settings, channels, moduleNotifications } });
});

export const getNotificationRules = asyncHandler(async (req, res) => {
  res.json({ success: true, data: pageRows(filteredRules(req.query), req.query) });
});

export const createNotificationRule = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  if (!req.body.ruleName || !req.body.module || !req.body.triggerEvent) {
    res.status(400);
    throw new Error("Rule name, module, and trigger event are required");
  }
  if (rules.some((row) => row.ruleName.toLowerCase() === req.body.ruleName.toLowerCase())) {
    res.status(400);
    throw new Error("Notification rule already exists");
  }
  const row = { id: Date.now(), ruleName: req.body.ruleName, module: req.body.module, triggerEvent: req.body.triggerEvent, channel: req.body.channel || req.body.notificationChannel || "Email", recipients: req.body.recipients || req.body.recipientType || "Employee", recipientType: req.body.recipientType || "Role", recipientEmail: req.body.recipientEmail || "", recipientPhone: req.body.recipientPhone || "", messageTemplate: req.body.messageTemplate || "", priority: req.body.priority || "Medium", delay: req.body.delay || "0 minutes", repeat: req.body.repeat || "Once", status: req.body.status || "Active", lastTriggered: "-" };
  rules = [row, ...rules];
  await audit(req, "Notification Rule Created", row.ruleName);
  res.status(201).json({ success: true, data: row });
});

export const updateNotificationRule = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const existing = rules.find((row) => String(row.id) === String(req.params.id));
  if (!existing) {
    res.status(404);
    throw new Error("Notification rule not found");
  }
  if (req.body.ruleName && rules.some((row) => String(row.id) !== String(req.params.id) && row.ruleName.toLowerCase() === req.body.ruleName.toLowerCase())) {
    res.status(400);
    throw new Error("Notification rule already exists");
  }
  rules = rules.map((row) => String(row.id) === String(req.params.id) ? { ...row, ...req.body, channel: req.body.channel || req.body.notificationChannel || row.channel } : row);
  await audit(req, "Notification Rule Updated", req.body.ruleName || existing.ruleName);
  res.json({ success: true, data: rules.find((row) => String(row.id) === String(req.params.id)) });
});

export const deleteNotificationRule = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const row = rules.find((item) => String(item.id) === String(req.params.id));
  rules = rules.filter((item) => String(item.id) !== String(req.params.id));
  await audit(req, "Notification Rule Deleted", row?.ruleName || req.params.id);
  res.json({ success: true });
});

export const getNotificationTemplates = asyncHandler(async (req, res) => {
  res.json({ success: true, data: templates });
});

export const updateNotificationTemplate = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  if (!req.body.body && !req.body.message) {
    res.status(400);
    throw new Error("Template body is required");
  }
  templates = templates.map((row) => String(row.id) === String(req.params.id) ? { ...row, ...req.body, body: req.body.body || req.body.message || row.body } : row);
  await audit(req, "Notification Template Updated", req.body.name || req.params.id);
  res.json({ success: true, data: templates.find((row) => String(row.id) === String(req.params.id)) });
});

export const getNotificationHistory = asyncHandler(async (req, res) => {
  res.json({ success: true, data: pageRows(filteredHistory(req.query), { ...req.query, sortBy: req.query.sortBy || "date" }) });
});

export const sendTestNotification = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const channel = req.body.channel || "Email";
  const row = { id: Date.now(), date: new Date().toLocaleString(), user: req.body.recipient || "Test User", module: "Administration", channel, message: req.body.message || `Test ${channel} notification`, deliveryStatus: "Delivered", error: "", sentBy: req.user?.name || "Admin" };
  history = [row, ...history];
  await audit(req, "Test Notification Sent", channel);
  res.status(201).json({ success: true, data: row });
});

export const getNotificationPreferences = asyncHandler(async (req, res) => {
  res.json({ success: true, data: preferences });
});

export const updateNotificationPreferences = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  preferences = Array.isArray(req.body.preferences) ? req.body.preferences : preferences.map((row) => String(row.id) === String(req.body.id) ? { ...row, ...req.body } : row);
  await audit(req, "Notification Preferences Updated", "Role based preferences updated");
  res.json({ success: true, data: preferences });
});
