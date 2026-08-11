import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const categories = ["HR Messages", "Manager Messages", "Payroll Messages", "Leave Updates", "Attendance Updates", "Recruitment Messages", "System Messages"];

const seedMessages = [
  {
    id: 1,
    messageId: "INB-1001",
    title: "Leave approval update",
    senderName: "HR Desk",
    senderRole: "HR",
    message: "Your casual leave request has been forwarded to your reporting manager for review.",
    messagePreview: "Your casual leave request has been forwarded...",
    module: "Leave",
    category: "Leave Updates",
    priority: "High",
    status: "Unread",
    relatedUrl: "/employees/leave-status",
    createdAt: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
    replies: [],
    history: [{ action: "Created", actor: "System", notes: "Seed inbox message" }],
  },
  {
    id: 2,
    messageId: "INB-1002",
    title: "Payroll processing reminder",
    senderName: "Payroll Team",
    senderRole: "Payroll",
    message: "Salary processing for this month is scheduled. Please verify attendance and deductions.",
    messagePreview: "Salary processing for this month is scheduled...",
    module: "Payroll",
    category: "Payroll Messages",
    priority: "Medium",
    status: "Unread",
    relatedUrl: "/payroll",
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    replies: [],
    history: [{ action: "Created", actor: "System", notes: "Seed inbox message" }],
  },
  {
    id: 3,
    messageId: "INB-1003",
    title: "Interview panel assigned",
    senderName: "Recruitment Team",
    senderRole: "Recruiter",
    message: "You have been assigned to review a shortlisted candidate for the Frontend Engineer role.",
    messagePreview: "You have been assigned to review a shortlisted candidate...",
    module: "Recruitment",
    category: "Recruitment Messages",
    priority: "Low",
    status: "Read",
    relatedUrl: "/recruitment/interview-schedule",
    createdAt: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
    replies: [],
    history: [{ action: "Created", actor: "System", notes: "Seed inbox message" }],
  },
  {
    id: 4,
    messageId: "INB-1004",
    title: "Attendance correction required",
    senderName: "Manager Office",
    senderRole: "Manager",
    message: "Please review yesterday's check-out entry and submit a correction if needed.",
    messagePreview: "Please review yesterday's check-out entry...",
    module: "Attendance",
    category: "Attendance Updates",
    priority: "High",
    status: "Unread",
    relatedUrl: "/attendance",
    createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    replies: [],
    history: [{ action: "Created", actor: "System", notes: "Seed inbox message" }],
  },
  {
    id: 5,
    messageId: "INB-1005",
    title: "HR policy acknowledgement",
    senderName: "HR Desk",
    senderRole: "HR",
    message: "The updated workplace policy is available. Please acknowledge it from your profile.",
    messagePreview: "The updated workplace policy is available...",
    module: "HR",
    category: "HR Messages",
    priority: "Medium",
    status: "Unread",
    relatedUrl: "/employees/my-profile",
    createdAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    replies: [],
    history: [{ action: "Created", actor: "System", notes: "Seed inbox message" }],
  },
];

let memoryMessages = [...seedMessages];

const hasInboxStore = () => Boolean(prisma.inboxMessage && prisma.inboxReply && prisma.inboxHistory);
const actorName = (user) => user?.name || user?.email || "System User";
const normalize = (row) => ({
  ...row,
  messagePreview: row.messagePreview || String(row.message || "").slice(0, 90),
  createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
});

const seedInboxStore = async () => {
  const count = await prisma.inboxMessage.count();
  if (count > 0) return;
  for (const item of seedMessages) {
    const row = await prisma.inboxMessage.create({
      data: {
        messageId: item.messageId,
        title: item.title,
        senderName: item.senderName,
        senderRole: item.senderRole,
        message: item.message,
        messagePreview: item.messagePreview,
        module: item.module,
        category: item.category,
        priority: item.priority,
        status: item.status,
        relatedUrl: item.relatedUrl,
        createdAt: new Date(item.createdAt),
      },
    });
    await prisma.inboxHistory.create({ data: { inboxMessageId: row.id, action: "Created", actor: "System", notes: "Seed inbox message" } });
  }
};

const getMemoryRows = (query = {}) => {
  const search = String(query.search || "").trim().toLowerCase();
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const sortOrder = query.sortOrder === "asc" ? "asc" : "desc";
  let rows = memoryMessages.filter((item) => item.status !== "Deleted");
  if (query.category) rows = rows.filter((item) => item.category === query.category);
  if (query.priority) rows = rows.filter((item) => item.priority === query.priority);
  if (query.status) rows = rows.filter((item) => item.status === query.status);
  if (search) {
    rows = rows.filter((item) =>
      [item.title, item.senderName, item.message, item.module, item.category, item.messageId].some((value) => String(value || "").toLowerCase().includes(search))
    );
  }
  rows = rows.sort((a, b) => sortOrder === "asc" ? new Date(a.createdAt) - new Date(b.createdAt) : new Date(b.createdAt) - new Date(a.createdAt));
  const total = rows.length;
  return { rows: rows.slice((page - 1) * limit, page * limit).map(normalize), total, page, pages: Math.ceil(total / limit) || 1 };
};

const getStats = (rows) => ({
  total: rows.filter((item) => item.status !== "Deleted").length,
  unread: rows.filter((item) => item.status === "Unread").length,
  read: rows.filter((item) => item.status === "Read").length,
  archived: rows.filter((item) => item.status === "Archived").length,
  highPriority: rows.filter((item) => ["High", "Critical"].includes(item.priority)).length,
  today: rows.filter((item) => String(item.createdAt).slice(0, 10) === new Date().toISOString().slice(0, 10)).length,
});

const updateMemory = (id, status, user, notes = "") => {
  const row = memoryMessages.find((item) => item.id === Number(id));
  if (!row) return null;
  row.status = status;
  if (status === "Archived") row.archivedAt = new Date().toISOString();
  if (status === "Deleted") row.deletedAt = new Date().toISOString();
  row.history = [{ action: status, actor: actorName(user), notes, createdAt: new Date().toISOString() }, ...(row.history || [])];
  return normalize(row);
};

export const getMyInbox = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const search = String(req.query.search || "").trim();
  const sortOrder = req.query.sortOrder === "asc" ? "asc" : "desc";

  if (hasInboxStore()) {
    try {
      await seedInboxStore();
      const where = {
        deletedAt: null,
        ...(req.query.category ? { category: req.query.category } : {}),
        ...(req.query.priority ? { priority: req.query.priority } : {}),
        ...(req.query.status ? { status: req.query.status } : {}),
        ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { message: { contains: search, mode: "insensitive" } }, { senderName: { contains: search, mode: "insensitive" } }] } : {}),
      };
      const [rows, total, summary] = await Promise.all([
        prisma.inboxMessage.findMany({ where, include: { replies: true, history: { orderBy: { createdAt: "desc" } } }, orderBy: { createdAt: sortOrder }, skip: (page - 1) * limit, take: limit }),
        prisma.inboxMessage.count({ where }),
        prisma.inboxMessage.findMany({ where: { deletedAt: null }, select: { status: true, priority: true, createdAt: true } }),
      ]);
      return res.json({ success: true, data: { rows: rows.map(normalize), total, page, pages: Math.ceil(total / limit) || 1, stats: getStats(summary), categories } });
    } catch {
      // Fall through to seed data until the manual Prisma migration is applied.
    }
  }

  const data = getMemoryRows(req.query);
  res.json({ success: true, data: { ...data, stats: getStats(memoryMessages), categories } });
});

export const getUnreadCount = asyncHandler(async (_req, res) => {
  if (hasInboxStore()) {
    try {
      const count = await prisma.inboxMessage.count({ where: { deletedAt: null, status: "Unread" } });
      return res.json({ success: true, data: { count } });
    } catch {
      // Use seed data until migrated.
    }
  }
  res.json({ success: true, data: { count: memoryMessages.filter((item) => item.status === "Unread").length } });
});

export const getInboxMessage = asyncHandler(async (req, res) => {
  if (hasInboxStore()) {
    try {
      const row = await prisma.inboxMessage.findFirst({
        where: { id: Number(req.params.id), deletedAt: null },
        include: { replies: true, history: { orderBy: { createdAt: "desc" } }, recipients: true },
      });
      if (row) return res.json({ success: true, data: normalize(row) });
    } catch {
      // Use seed data until migrated.
    }
  }
  const row = memoryMessages.find((item) => item.id === Number(req.params.id) && item.status !== "Deleted");
  if (!row) {
    res.status(404);
    throw new Error("Inbox message not found");
  }
  res.json({ success: true, data: normalize(row) });
});

const updateStatus = async (req, res, status) => {
  if (hasInboxStore()) {
    try {
      const existing = await prisma.inboxMessage.findFirst({ where: { id: Number(req.params.id), deletedAt: null } });
      if (existing) {
        const row = await prisma.inboxMessage.update({
          where: { id: existing.id },
          data: {
            status,
            ...(status === "Archived" ? { archivedAt: new Date() } : {}),
            ...(status === "Deleted" ? { deletedAt: new Date() } : {}),
          },
          include: { replies: true, history: true },
        });
        await prisma.inboxHistory.create({ data: { inboxMessageId: existing.id, action: status, actor: actorName(req.user), notes: "Inbox action" } });
        return res.json({ success: true, data: normalize(row), message: `Message ${status.toLowerCase()}` });
      }
    } catch {
      // Use seed data until migrated.
    }
  }
  const row = updateMemory(req.params.id, status, req.user, "Inbox action");
  if (!row) {
    res.status(404);
    throw new Error("Inbox message not found");
  }
  res.json({ success: true, data: row, message: `Message ${status.toLowerCase()}` });
};

export const markAsRead = asyncHandler((req, res) => updateStatus(req, res, "Read"));
export const archiveMessage = asyncHandler((req, res) => updateStatus(req, res, "Archived"));
export const deleteMessage = asyncHandler((req, res) => updateStatus(req, res, "Deleted"));

export const markAllRead = asyncHandler(async (req, res) => {
  if (hasInboxStore()) {
    try {
      const rows = await prisma.inboxMessage.findMany({ where: { deletedAt: null, status: "Unread" }, select: { id: true } });
      const ids = rows.map((item) => item.id);
      if (ids.length) {
        await prisma.inboxMessage.updateMany({ where: { id: { in: ids } }, data: { status: "Read" } });
        await prisma.inboxHistory.createMany({ data: ids.map((id) => ({ inboxMessageId: id, action: "Marked All as Read", actor: actorName(req.user), notes: "Header inbox dropdown" })) });
      }
      return res.json({ success: true, data: { count: ids.length }, message: "All inbox messages marked as read" });
    } catch {
      // Use seed data until migrated.
    }
  }
  const unread = memoryMessages.filter((item) => item.status === "Unread");
  unread.forEach((item) => updateMemory(item.id, "Read", req.user, "Marked all as read"));
  res.json({ success: true, data: { count: unread.length }, message: "All inbox messages marked as read" });
});

export const replyMessage = asyncHandler(async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (!message) {
    res.status(400);
    throw new Error("Reply message is required");
  }

  if (hasInboxStore()) {
    try {
      const existing = await prisma.inboxMessage.findFirst({ where: { id: Number(req.params.id), deletedAt: null } });
      if (existing) {
        const reply = await prisma.inboxReply.create({ data: { inboxMessageId: existing.id, author: actorName(req.user), message } });
        await prisma.inboxHistory.create({ data: { inboxMessageId: existing.id, action: "Reply", actor: actorName(req.user), notes: message } });
        return res.json({ success: true, data: reply, message: "Reply sent" });
      }
    } catch {
      // Use seed data until migrated.
    }
  }

  const row = memoryMessages.find((item) => item.id === Number(req.params.id) && item.status !== "Deleted");
  if (!row) {
    res.status(404);
    throw new Error("Inbox message not found");
  }
  const reply = { id: Date.now(), author: actorName(req.user), message, createdAt: new Date().toISOString() };
  row.replies = [reply, ...(row.replies || [])];
  row.history = [{ action: "Reply", actor: actorName(req.user), notes: message, createdAt: new Date().toISOString() }, ...(row.history || [])];
  res.json({ success: true, data: reply, message: "Reply sent" });
});
