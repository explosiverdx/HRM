import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const privilegedRoles = ["manager", "hr", "payroll", "admin", "super_admin"];
const preferenceCategories = ["Attendance", "Leave", "Payroll", "Approvals", "Help Desk", "Announcements", "Security Alerts"];

const getEmployee = async (user) => {
  const employee = await prisma.employee.findUnique({
    where: { email: user.email },
    include: { department: { select: { name: true } } },
  });
  if (employee) return employee;
  return prisma.employee.findFirst({ include: { department: { select: { name: true } } } });
};

const normalizeNotificationStatus = (status) => {
  if (status === "Read") return { status: "Read", isRead: true };
  if (status === "Unread") return { status: "Unread", isRead: false };
  if (status === "Archived") return { status: "Archived", archivedAt: new Date() };
  if (status === "Deleted") return { status: "Deleted", deletedAt: new Date() };
  return { status };
};

const normalizeRecipientStatus = (status) => ({
  ...normalizeNotificationStatus(status),
  ...(status === "Read" ? { readAt: new Date() } : {}),
  ...(status === "Unread" ? { readAt: null } : {}),
});

const recipientWhere = (employeeId, ids = []) => ({
  employeeId,
  ...(ids.length ? { notificationId: { in: ids.map(Number) } } : {}),
  deletedAt: null,
});

const notificationInclude = {
  employee: { include: { department: { select: { name: true } } } },
  recipients: { include: { employee: true } },
  history: { orderBy: { createdAt: "desc" } },
  actions: true,
  attachments: true,
};

const visibleWhere = (employee, user) => {
  if (privilegedRoles.includes(user.role)) return {};
  return {
    OR: [
      { employeeId: employee.id },
      { recipients: { some: { employeeId: employee.id } } },
    ],
  };
};

const createHistory = (notificationId, action, actor, notes = "") =>
  prisma.notificationHistory.create({ data: { notificationId, action, actor, notes } });

export const getMyNotifications = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  if (!employee) {
    res.status(404);
    throw new Error("Employee not found");
  }

  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const search = String(req.query.search || "").trim();
  const sortBy = ["createdAt", "priority", "status", "category", "title"].includes(req.query.sortBy) ? req.query.sortBy : "createdAt";
  const sortOrder = req.query.sortOrder === "asc" ? "asc" : "desc";

  const filters = {
    AND: [
      visibleWhere(employee, req.user),
      ...(search ? [{ OR: [{ title: { contains: search, mode: "insensitive" } }, { message: { contains: search, mode: "insensitive" } }, { notificationId: { contains: search, mode: "insensitive" } }] }] : []),
    ],
    deletedAt: null,
    ...(req.query.category ? { category: req.query.category } : {}),
    ...(req.query.priority ? { priority: req.query.priority } : {}),
    ...(req.query.status ? { status: req.query.status } : {}),
    ...(req.query.actionRequired ? { actionRequired: req.query.actionRequired === "true" } : {}),
    ...(req.query.startDate || req.query.endDate ? { createdAt: { ...(req.query.startDate ? { gte: new Date(req.query.startDate) } : {}), ...(req.query.endDate ? { lte: new Date(req.query.endDate) } : {}) } } : {}),
  };

  const [rows, total, summary] = await Promise.all([
    prisma.notification.findMany({ where: filters, include: notificationInclude, orderBy: { [sortBy]: sortOrder }, skip: (page - 1) * limit, take: limit }),
    prisma.notification.count({ where: filters }),
    prisma.notification.findMany({ where: { ...visibleWhere(employee, req.user), deletedAt: null }, select: { status: true, priority: true, actionRequired: true, category: true, createdAt: true } }),
  ]);

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const stats = {
    total: summary.length,
    unread: summary.filter((item) => item.status === "Unread" || !item.status).length,
    read: summary.filter((item) => item.status === "Read").length,
    highPriority: summary.filter((item) => ["High", "Critical"].includes(item.priority)).length,
    today: summary.filter((item) => item.createdAt.toISOString().slice(0, 10) === todayKey).length,
    pendingActions: summary.filter((item) => item.actionRequired).length,
    approvalAlerts: summary.filter((item) => item.category === "Approvals").length,
    systemAlerts: summary.filter((item) => ["System Alerts", "Security Alerts"].includes(item.category)).length,
  };

  res.json({ success: true, data: { employee, rows, total, page, pages: Math.ceil(total / limit) || 1, stats } });
});

export const getUnreadCount = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const count = employee ? await prisma.notification.count({ where: { ...visibleWhere(employee, req.user), deletedAt: null, status: "Unread" } }) : 0;
  res.json({ success: true, data: { count } });
});

export const getNotification = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  const row = await prisma.notification.findFirst({
    where: { id: Number(req.params.id), deletedAt: null, ...visibleWhere(employee, req.user) },
    include: notificationInclude,
  });
  if (!row) {
    res.status(404);
    throw new Error("Notification not found");
  }
  res.json({ success: true, data: row });
});

const updateOne = async (req, res, status, action) => {
  const employee = await getEmployee(req.user);
  const existing = await prisma.notification.findFirst({ where: { id: Number(req.params.id), ...visibleWhere(employee, req.user) } });
  if (!existing) {
    res.status(404);
    throw new Error("Notification not found");
  }
  const data = normalizeNotificationStatus(status);
  const row = await prisma.notification.update({ where: { id: existing.id }, data, include: notificationInclude });
  if (employee) {
    await prisma.notificationRecipient.updateMany({ where: recipientWhere(employee.id, [existing.id]), data: normalizeRecipientStatus(status) });
  }
  await createHistory(existing.id, action, req.user.name, `${action} from employee notifications`);
  res.json({ success: true, data: row, message: action });
};

export const markAsRead = asyncHandler((req, res) => updateOne(req, res, "Read", "Marked as Read"));
export const markAsUnread = asyncHandler((req, res) => updateOne(req, res, "Unread", "Marked as Unread"));
export const archiveNotification = asyncHandler((req, res) => updateOne(req, res, "Archived", "Archived"));
export const deleteNotification = asyncHandler((req, res) => updateOne(req, res, "Deleted", "Deleted"));

const bulkUpdate = async (req, res, status, action) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) {
    res.status(400);
    throw new Error("Select at least one notification");
  }
  const employee = await getEmployee(req.user);
  const existing = await prisma.notification.findMany({ where: { id: { in: ids }, ...visibleWhere(employee, req.user) }, select: { id: true } });
  const allowedIds = existing.map((item) => item.id);
  const data = normalizeNotificationStatus(status);
  await prisma.notification.updateMany({ where: { id: { in: allowedIds } }, data });
  if (employee) await prisma.notificationRecipient.updateMany({ where: recipientWhere(employee.id, allowedIds), data: normalizeRecipientStatus(status) });
  await prisma.notificationHistory.createMany({ data: allowedIds.map((id) => ({ notificationId: id, action, actor: req.user.name, notes: "Bulk action" })) });
  res.json({ success: true, data: { count: allowedIds.length }, message: action });
};

export const bulkRead = asyncHandler((req, res) => bulkUpdate(req, res, "Read", "Bulk Marked as Read"));
export const bulkArchive = asyncHandler((req, res) => bulkUpdate(req, res, "Archived", "Bulk Archived"));
export const bulkDelete = asyncHandler((req, res) => bulkUpdate(req, res, "Deleted", "Bulk Deleted"));

export const markAllRead = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  if (!employee) {
    res.status(404);
    throw new Error("Employee not found");
  }
  const existing = await prisma.notification.findMany({
    where: { ...visibleWhere(employee, req.user), deletedAt: null, status: "Unread" },
    select: { id: true },
  });
  const ids = existing.map((item) => item.id);
  if (!ids.length) return res.json({ success: true, data: { count: 0 }, message: "All notifications are already read" });
  await prisma.notification.updateMany({ where: { id: { in: ids } }, data: normalizeNotificationStatus("Read") });
  await prisma.notificationRecipient.updateMany({ where: recipientWhere(employee.id, ids), data: normalizeRecipientStatus("Read") });
  await prisma.notificationHistory.createMany({ data: ids.map((id) => ({ notificationId: id, action: "Marked All as Read", actor: req.user.name, notes: "Header notification dropdown" })) });
  res.json({ success: true, data: { count: ids.length }, message: "All notifications marked as read" });
});

export const getPreferences = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  if (!employee) {
    res.status(404);
    throw new Error("Employee not found");
  }
  for (const category of preferenceCategories) {
    await prisma.notificationPreference.upsert({
      where: { employeeId_category: { employeeId: employee.id, category } },
      update: {},
      create: { employeeId: employee.id, category },
    });
  }
  const rows = await prisma.notificationPreference.findMany({ where: { employeeId: employee.id }, orderBy: { category: "asc" } });
  res.json({ success: true, data: rows });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const employee = await getEmployee(req.user);
  if (!employee) {
    res.status(404);
    throw new Error("Employee not found");
  }
  const preferences = Array.isArray(req.body.preferences) ? req.body.preferences : [];
  const rows = [];
  for (const item of preferences) {
    if (!item.category) continue;
    rows.push(await prisma.notificationPreference.upsert({
      where: { employeeId_category: { employeeId: employee.id, category: item.category } },
      update: {
        emailNotifications: Boolean(item.emailNotifications),
        inAppNotifications: Boolean(item.inAppNotifications),
        smsNotifications: Boolean(item.smsNotifications),
        pushNotifications: Boolean(item.pushNotifications),
      },
      create: {
        employeeId: employee.id,
        category: item.category,
        emailNotifications: Boolean(item.emailNotifications),
        inAppNotifications: Boolean(item.inAppNotifications),
        smsNotifications: Boolean(item.smsNotifications),
        pushNotifications: Boolean(item.pushNotifications),
      },
    }));
  }
  res.json({ success: true, data: rows, message: "Notification preferences saved" });
});
