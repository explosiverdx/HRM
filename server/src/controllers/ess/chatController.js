import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const categories = ["HR Chat", "Manager Chat", "Payroll Chat", "Recruitment Chat", "Team Chat", "Support Chat", "System Chat"];

const seedConversations = [
  {
    id: 1,
    title: "HR Desk",
    category: "HR Chat",
    status: "Active",
    online: true,
    archivedAt: null,
    deletedAt: null,
    participants: [
      { id: 1, name: "HR Desk", email: "hr@hrms.com", role: "HR", online: true },
      { id: 2, name: "You", email: "user@hrms.com", role: "Employee", online: true },
    ],
    messages: [
      { id: 1, senderName: "HR Desk", senderEmail: "hr@hrms.com", message: "Please share your updated emergency contact by today.", direction: "incoming", status: "Unread", createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(), attachments: [], readReceipts: [] },
      { id: 2, senderName: "You", senderEmail: "user@hrms.com", message: "Sure, I will update it in my profile.", direction: "outgoing", status: "Read", createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(), attachments: [{ id: 1, fileName: "profile-update-placeholder.pdf", fileType: "placeholder", fileUrl: "" }], readReceipts: [{ id: 1, readerName: "HR Desk", status: "Read" }] },
    ],
    history: [{ id: 1, action: "Created", actor: "System", notes: "Seed chat", createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString() }],
  },
  {
    id: 2,
    title: "Payroll Team",
    category: "Payroll Chat",
    status: "Active",
    online: false,
    archivedAt: null,
    deletedAt: null,
    participants: [{ id: 3, name: "Payroll Team", email: "payroll@hrms.com", role: "Payroll", online: false }],
    messages: [
      { id: 3, senderName: "Payroll Team", senderEmail: "payroll@hrms.com", message: "Payroll cutoff is 5 PM. Pending attendance corrections should be submitted.", direction: "incoming", status: "Unread", createdAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(), attachments: [], readReceipts: [] },
    ],
    history: [{ id: 2, action: "Created", actor: "System", notes: "Seed chat", createdAt: new Date(Date.now() - 1000 * 60 * 56).toISOString() }],
  },
  {
    id: 3,
    title: "Recruitment Panel",
    category: "Recruitment Chat",
    status: "Active",
    online: true,
    archivedAt: null,
    deletedAt: null,
    participants: [{ id: 4, name: "Recruitment Panel", email: "recruitment@hrms.com", role: "Recruitment", online: true }],
    messages: [
      { id: 4, senderName: "You", senderEmail: "user@hrms.com", message: "I have reviewed the frontend candidate notes.", direction: "outgoing", status: "Read", createdAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(), attachments: [], readReceipts: [{ id: 2, readerName: "Recruitment Panel", status: "Read" }] },
    ],
    history: [{ id: 3, action: "Created", actor: "System", notes: "Seed chat", createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString() }],
  },
];

let memoryConversations = seedConversations.map((item) => ({ ...item, messages: [...item.messages], participants: [...item.participants], history: [...item.history] }));

const hasChatStore = () => Boolean(prisma.chatConversation && prisma.chatMessage && prisma.chatParticipant && prisma.chatAttachment && prisma.chatReadReceipt && prisma.chatHistory);
const actorName = (user) => user?.name || user?.email || "HRMS User";
const actorEmail = (user) => user?.email || "";
const activeRows = () => memoryConversations.filter((item) => !item.deletedAt);
const lastMessage = (row) => [...(row.messages || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
const unreadCount = (row) => (row.messages || []).filter((item) => item.direction === "incoming" && item.status !== "Read").length;
const autoReplyText = (conversation, text) => {
  const title = conversation?.title || "HRMS Chat";
  if (/thank|thanks|ok|okay|done/i.test(text)) return "Noted, thank you. We will update you here if anything else is needed.";
  if (/leave|attendance|payroll|salary|recruit/i.test(text)) return "Thanks for the update. The concerned team will review this and respond shortly.";
  return `${title} received your message. We will get back to you shortly.`;
};

const serializeConversation = (row) => {
  const last = lastMessage(row);
  return {
    ...row,
    lastMessage: last?.message || "",
    lastMessageAt: last?.createdAt || row.updatedAt || row.createdAt,
    unreadCount: unreadCount(row),
    online: Boolean(row.online || row.participants?.some((item) => item.online)),
  };
};

const seedChatStore = async () => {
  const count = await prisma.chatConversation.count();
  if (count > 0) return;
  for (const item of seedConversations) {
    const row = await prisma.chatConversation.create({
      data: {
        title: item.title,
        category: item.category,
        status: item.status,
        online: item.online,
        participants: { create: item.participants.map(({ name, email, role, online }) => ({ name, email, role, online })) },
        history: { create: { action: "Created", actor: "System", notes: "Seed chat" } },
      },
    });
    for (const message of item.messages) {
      await prisma.chatMessage.create({
        data: {
          conversationId: row.id,
          senderName: message.senderName,
          senderEmail: message.senderEmail,
          message: message.message,
          direction: message.direction,
          status: message.status,
          createdAt: new Date(message.createdAt),
          attachments: { create: message.attachments.map(({ fileName, fileType, fileUrl }) => ({ fileName, fileType, fileUrl })) },
          readReceipts: { create: message.readReceipts.map(({ readerName, status }) => ({ readerName, status, readAt: new Date() })) },
        },
      });
    }
  }
};

const prismaInclude = {
  participants: true,
  messages: { include: { attachments: true, readReceipts: true }, orderBy: { createdAt: "asc" } },
  history: { orderBy: { createdAt: "desc" } },
};

export const getConversations = asyncHandler(async (req, res) => {
  const search = String(req.query.search || "").trim().toLowerCase();
  const category = String(req.query.category || "").trim();

  if (hasChatStore()) {
    try {
      await seedChatStore();
      const rows = await prisma.chatConversation.findMany({
        where: {
          deletedAt: null,
          ...(category ? { category } : {}),
          ...(search ? { OR: [{ title: { contains: search, mode: "insensitive" } }, { category: { contains: search, mode: "insensitive" } }, { messages: { some: { message: { contains: search, mode: "insensitive" } } } }] } : {}),
        },
        include: prismaInclude,
        orderBy: { updatedAt: "desc" },
      });
      return res.json({ success: true, data: { rows: rows.map(serializeConversation), categories } });
    } catch {
      // Memory fallback keeps chat usable until the Prisma migration is applied.
    }
  }

  let rows = activeRows();
  if (category) rows = rows.filter((item) => item.category === category);
  if (search) rows = rows.filter((item) => [item.title, item.category, lastMessage(item)?.message].some((value) => String(value || "").toLowerCase().includes(search)));
  rows = rows.sort((a, b) => new Date(lastMessage(b)?.createdAt || 0) - new Date(lastMessage(a)?.createdAt || 0));
  res.json({ success: true, data: { rows: rows.map(serializeConversation), categories } });
});

export const getConversation = asyncHandler(async (req, res) => {
  if (hasChatStore()) {
    try {
      const row = await prisma.chatConversation.findFirst({ where: { id: Number(req.params.id), deletedAt: null }, include: prismaInclude });
      if (row) return res.json({ success: true, data: serializeConversation(row) });
    } catch {
      // Use memory fallback.
    }
  }
  const row = activeRows().find((item) => item.id === Number(req.params.id));
  if (!row) {
    res.status(404);
    throw new Error("Chat conversation not found");
  }
  res.json({ success: true, data: serializeConversation(row) });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const message = String(req.body.message || "").trim();
  if (!message) {
    res.status(400);
    throw new Error("Message is required");
  }
  const conversationId = Number(req.body.conversationId || 0);
  const recipient = String(req.body.recipient || "").trim() || "HR Desk";
  const category = categories.includes(req.body.category) ? req.body.category : "Team Chat";

  if (hasChatStore()) {
    try {
      const conversation = conversationId
        ? await prisma.chatConversation.findFirst({ where: { id: conversationId, deletedAt: null } })
        : await prisma.chatConversation.create({
            data: {
              title: recipient,
              category,
              participants: { create: [{ name: recipient, email: "", role: category.replace(" Chat", ""), online: false }, { name: actorName(req.user), email: actorEmail(req.user), role: req.user?.role || "Employee", online: true }] },
              history: { create: { action: "Created", actor: actorName(req.user), notes: "New chat conversation" } },
            },
          });
      if (!conversation) {
        res.status(404);
        throw new Error("Chat conversation not found");
      }
      await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderName: actorName(req.user),
          senderEmail: actorEmail(req.user),
          message,
          direction: "outgoing",
          status: "Sent",
          attachments: req.body.attachmentName ? { create: { fileName: String(req.body.attachmentName), fileType: "placeholder", fileUrl: "" } } : undefined,
        },
      });
      await prisma.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderName: conversation.title,
          senderEmail: "",
          message: autoReplyText(conversation, message),
          direction: "incoming",
          status: "Unread",
        },
      });
      await prisma.chatHistory.create({ data: { conversationId: conversation.id, action: "Message Sent", actor: actorName(req.user), notes: message } });
      const row = await prisma.chatConversation.findUnique({ where: { id: conversation.id }, include: prismaInclude });
      return res.status(201).json({ success: true, data: serializeConversation(row), message: "Message sent" });
    } catch {
      // Use memory fallback.
    }
  }

  let row = conversationId ? activeRows().find((item) => item.id === conversationId) : null;
  if (!row) {
    row = { id: Date.now(), title: recipient, category, status: "Active", online: false, archivedAt: null, deletedAt: null, participants: [{ id: Date.now() + 1, name: recipient, email: "", role: category.replace(" Chat", ""), online: false }], messages: [], history: [] };
    memoryConversations.unshift(row);
  }
  row.messages.push({ id: Date.now(), senderName: actorName(req.user), senderEmail: actorEmail(req.user), message, direction: "outgoing", status: "Sent", createdAt: new Date().toISOString(), attachments: req.body.attachmentName ? [{ id: Date.now() + 2, fileName: String(req.body.attachmentName), fileType: "placeholder", fileUrl: "" }] : [], readReceipts: [] });
  row.messages.push({ id: Date.now() + 4, senderName: row.title, senderEmail: "", message: autoReplyText(row, message), direction: "incoming", status: "Unread", createdAt: new Date(Date.now() + 1000).toISOString(), attachments: [], readReceipts: [] });
  row.history.unshift({ id: Date.now() + 3, action: "Message Sent", actor: actorName(req.user), notes: message, createdAt: new Date().toISOString() });
  res.status(201).json({ success: true, data: serializeConversation(row), message: "Message sent" });
});

const updateConversation = async (req, res, action) => {
  if (hasChatStore()) {
    try {
      const row = await prisma.chatConversation.findFirst({ where: { id: Number(req.params.id), deletedAt: null } });
      if (row) {
        if (action === "Read") await prisma.chatMessage.updateMany({ where: { conversationId: row.id, direction: "incoming" }, data: { status: "Read" } });
        const updated = await prisma.chatConversation.update({ where: { id: row.id }, data: action === "Archived" ? { archivedAt: new Date(), status: "Archived" } : action === "Deleted" ? { deletedAt: new Date(), status: "Deleted" } : {}, include: prismaInclude });
        await prisma.chatHistory.create({ data: { conversationId: row.id, action, actor: actorName(req.user), notes: "Chat action" } });
        return res.json({ success: true, data: serializeConversation(updated), message: `Chat ${action.toLowerCase()}` });
      }
    } catch {
      // Use memory fallback.
    }
  }
  const row = activeRows().find((item) => item.id === Number(req.params.id));
  if (!row) {
    res.status(404);
    throw new Error("Chat conversation not found");
  }
  if (action === "Read") row.messages.forEach((item) => { if (item.direction === "incoming") item.status = "Read"; });
  if (action === "Archived") row.archivedAt = new Date().toISOString();
  if (action === "Deleted") row.deletedAt = new Date().toISOString();
  row.status = action === "Read" ? row.status : action;
  row.history.unshift({ id: Date.now(), action, actor: actorName(req.user), notes: "Chat action", createdAt: new Date().toISOString() });
  res.json({ success: true, data: serializeConversation(row), message: `Chat ${action.toLowerCase()}` });
};

export const markConversationRead = asyncHandler((req, res) => updateConversation(req, res, "Read"));
export const archiveConversation = asyncHandler((req, res) => updateConversation(req, res, "Archived"));
export const deleteConversation = asyncHandler((req, res) => updateConversation(req, res, "Deleted"));
