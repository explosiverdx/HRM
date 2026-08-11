import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const categories = [
  "IT Support",
  "HR Support",
  "Payroll",
  "Attendance",
  "Leave",
  "Recruitment",
  "Finance",
  "Administration",
  "Asset Request",
  "Laptop/Desktop",
  "Printer",
  "Internet",
  "Email",
  "Software Access",
  "Mobile App",
  "Live Tracking",
  "Security",
  "Others"
];

const statuses = ["Open", "Assigned", "In Progress", "Pending User", "Pending HR", "Pending IT", "Resolved", "Closed", "Rejected"];
const priorities = ["Low", "Medium", "High", "Critical"];

const seedHelpDeskData = async () => {
  const [categoryCount, agentCount, articleCount, faqCount, announcementCount] = await Promise.all([
    prisma.ticketCategory.count(),
    prisma.supportAgent.count(),
    prisma.knowledgeBase.count(),
    prisma.fAQ.count(),
    prisma.announcement.count()
  ]);

  if (!categoryCount) {
    await prisma.ticketCategory.createMany({ data: categories.map((name) => ({ name })), skipDuplicates: true });
    await prisma.ticketStatus.createMany({ data: statuses.map((name) => ({ name })), skipDuplicates: true });
    await prisma.ticketPriority.createMany({ data: priorities.map((name) => ({ name })), skipDuplicates: true });
  }

  if (!agentCount) {
    await prisma.supportAgent.createMany({
      data: [
        { name: "Nisha Verma", role: "HR Help Desk Lead", team: "HR Team", email: "hr.support@alishbatech.com", phone: "+91 98765 43001", extension: "2101", availability: "Online" },
        { name: "Rahul Singh", role: "IT Support Engineer", team: "IT Team", email: "it.support@alishbatech.com", phone: "+91 98765 43002", extension: "2204", availability: "Online" },
        { name: "Meera Joshi", role: "Payroll Specialist", team: "Payroll Team", email: "payroll.support@alishbatech.com", phone: "+91 98765 43003", extension: "2302", availability: "Busy" },
        { name: "Amit Rao", role: "Admin Coordinator", team: "Admin Team", email: "admin.support@alishbatech.com", phone: "+91 98765 43004", extension: "2406", availability: "Online" },
        { name: "Sara Khan", role: "Recruitment Partner", team: "Recruitment Team", email: "recruitment@alishbatech.com", phone: "+91 98765 43005", extension: "2503", availability: "Away" },
        { name: "Dev Patel", role: "Finance Analyst", team: "Finance Team", email: "finance.support@alishbatech.com", phone: "+91 98765 43006", extension: "2608", availability: "Online" }
      ]
    });
  }

  if (!articleCount) {
    await prisma.knowledgeBase.createMany({
      data: [
        { title: "How to reset your HRMS password", category: "HR Policies", content: "Use the profile security section or contact IT support." },
        { title: "Payroll cut-off and payslip guide", category: "Payroll", content: "Payroll closes on the 25th of every month." },
        { title: "Laptop setup checklist", category: "Laptop Setup", content: "Install VPN, email, HRMS portal, and endpoint security." },
        { title: "Leave balance and approval workflow", category: "Leave", content: "Apply leave from Employee Self Service and track approval status." }
      ]
    });
  }

  if (!faqCount) {
    await prisma.fAQ.createMany({
      data: [
        { question: "How do I raise a help desk ticket?", answer: "Open Help Desk Home, fill the Raise New Ticket form, and submit it.", category: "General" },
        { question: "How do I check ticket status?", answer: "Use My Recent Tickets and filter by status or ticket ID.", category: "General" },
        { question: "Who handles payroll tickets?", answer: "Payroll tickets are routed to the Payroll Team automatically.", category: "Payroll" }
      ]
    });
  }

  if (!announcementCount) {
    await prisma.announcement.createMany({
      data: [
        { title: "Scheduled HRMS maintenance", message: "HRMS will be under maintenance this Saturday from 10 PM to 11 PM.", type: "Maintenance" },
        { title: "Updated help desk SLA policy", message: "Critical tickets now receive first response within 30 minutes.", type: "Policy" },
        { title: "Holiday support coverage", message: "Limited support will be available on public holidays.", type: "Holiday" }
      ]
    });
  }
};

const ticketInclude = {
  comments: { orderBy: { createdAt: "asc" } },
  attachments: { orderBy: { createdAt: "desc" } },
  history: { orderBy: { createdAt: "desc" } },
  ratings: { orderBy: { createdAt: "desc" } }
};

const nextTicketNumber = async () => {
  const count = await prisma.helpDeskTicket.count();
  return `HD-${String(count + 1).padStart(5, "0")}`;
};

export const getDashboard = asyncHandler(async (req, res) => {
  await seedHelpDeskData();

  const [tickets, agents, articles, announcements, notifications] = await Promise.all([
    prisma.helpDeskTicket.findMany({ orderBy: { updatedAt: "desc" }, take: 8 }),
    prisma.supportAgent.findMany({ orderBy: { team: "asc" } }),
    prisma.knowledgeBase.findMany({ orderBy: { updatedAt: "desc" }, take: 8 }),
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 6 })
  ]);

  const stats = {
    totalTickets: tickets.length,
    openTickets: tickets.filter((ticket) => ticket.status === "Open").length,
    inProgress: tickets.filter((ticket) => ticket.status === "In Progress").length,
    resolved: tickets.filter((ticket) => ticket.status === "Resolved").length,
    closed: tickets.filter((ticket) => ticket.status === "Closed").length,
    highPriority: tickets.filter((ticket) => ["High", "Critical"].includes(ticket.priority)).length,
    slaBreached: tickets.filter((ticket) => ticket.sla === "Breached").length,
    averageResolutionTime: "4h 20m"
  };

  res.json({ success: true, data: { stats, tickets, agents, articles, announcements, notifications } });
});

export const getTickets = asyncHandler(async (req, res) => {
  const where = {};
  if (req.query.status) where.status = req.query.status;
  if (req.query.priority) where.priority = req.query.priority;
  if (req.query.category) where.category = req.query.category;

  const tickets = await prisma.helpDeskTicket.findMany({
    where,
    include: ticketInclude,
    orderBy: { updatedAt: req.query.sort === "oldest" ? "asc" : "desc" }
  });

  res.json({ success: true, data: tickets });
});

export const getTicket = asyncHandler(async (req, res) => {
  const ticket = await prisma.helpDeskTicket.findUnique({
    where: { id: Number(req.params.id) },
    include: ticketInclude
  });

  if (!ticket) {
    res.status(404);
    throw new Error("Ticket not found");
  }

  res.json({ success: true, data: ticket });
});

export const createTicket = asyncHandler(async (req, res) => {
  const required = ["employeeName", "employeeCode", "department", "officeLocation", "category", "priority", "subject", "description"];
  const missing = required.find((field) => !req.body[field]);

  if (missing) {
    res.status(400);
    throw new Error(`${missing} is required`);
  }

  const ticket = await prisma.helpDeskTicket.create({
    data: {
      ticketNumber: await nextTicketNumber(),
      employeeName: req.body.employeeName,
      employeeCode: req.body.employeeCode,
      department: req.body.department,
      officeLocation: req.body.officeLocation,
      category: req.body.category,
      priority: req.body.priority,
      subject: req.body.subject,
      description: req.body.description,
      assignedTo: req.body.assignedTo || "Help Desk Team",
      status: req.body.status || "Open",
      sla: req.body.sla || "On Track",
      history: {
        create: {
          action: "Ticket Created",
          actor: req.user?.name || "Employee",
          notes: "Ticket was submitted from Help Desk Home."
        }
      }
    },
    include: ticketInclude
  });

  res.status(201).json({ success: true, data: ticket });
});

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await prisma.helpDeskTicket.update({
    where: { id: Number(req.params.id) },
    data: {
      category: req.body.category,
      priority: req.body.priority,
      subject: req.body.subject,
      description: req.body.description,
      assignedTo: req.body.assignedTo,
      status: req.body.status,
      sla: req.body.sla
    },
    include: ticketInclude
  });

  res.json({ success: true, data: ticket });
});

export const deleteTicket = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.ticketComment.deleteMany({ where: { ticketId: id } });
  await prisma.ticketAttachment.deleteMany({ where: { ticketId: id } });
  await prisma.ticketHistory.deleteMany({ where: { ticketId: id } });
  await prisma.ticketRating.deleteMany({ where: { ticketId: id } });
  await prisma.helpDeskTicket.delete({ where: { id } });
  res.json({ success: true, message: "Ticket deleted" });
});

export const createComment = asyncHandler(async (req, res) => {
  if (!req.body.ticketId || !req.body.message) {
    res.status(400);
    throw new Error("Ticket and comment are required");
  }

  const comment = await prisma.ticketComment.create({
    data: {
      ticketId: Number(req.body.ticketId),
      author: req.body.author || req.user?.name || "Employee",
      message: req.body.message,
      isInternal: Boolean(req.body.isInternal)
    }
  });

  res.status(201).json({ success: true, data: comment });
});

export const createAttachment = asyncHandler(async (req, res) => {
  if (!req.body.ticketId || !req.body.fileName) {
    res.status(400);
    throw new Error("Ticket and file name are required");
  }

  const attachment = await prisma.ticketAttachment.create({
    data: {
      ticketId: Number(req.body.ticketId),
      fileName: req.body.fileName,
      fileUrl: req.body.fileUrl || "#",
      fileType: req.body.fileType || "attachment"
    }
  });

  res.status(201).json({ success: true, data: attachment });
});

export const getKnowledgeBase = asyncHandler(async (req, res) => {
  await seedHelpDeskData();
  const articles = await prisma.knowledgeBase.findMany({ orderBy: { updatedAt: "desc" } });
  const faqs = await prisma.fAQ.findMany({ orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: { articles, faqs } });
});

export const getAnnouncements = asyncHandler(async (req, res) => {
  await seedHelpDeskData();
  const announcements = await prisma.announcement.findMany({ orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: announcements });
});
