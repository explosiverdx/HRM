import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const articleSeeds = [
  { title: "Getting Started with HRMS", category: "Getting Started", content: "Use the header and module navigation to access employee, attendance, leave, payroll, recruitment, performance, and reports workflows." },
  { title: "HRMS User Guide", category: "User Guide", content: "The HRMS user guide covers profile updates, employee self-service, approvals, notifications, reports, and support tickets." },
  { title: "Attendance Help", category: "Attendance", content: "Use Attendance to view daily attendance, check-in/check-out, GPS verification, breaks, and attendance reports." },
  { title: "Leave Help", category: "Leave", content: "Apply leave, track approvals, check leave status, and review leave balances from the Leave module." },
  { title: "Payroll Help", category: "Payroll", content: "Payroll includes salary generation, payslips, deductions, bonus incentives, salary structure, and payroll reports." },
  { title: "Recruitment Help", category: "Recruitment", content: "Recruitment helps manage job posts, candidate lists, interview schedules, interview status, offers, and hiring reports." },
  { title: "Performance Help", category: "Performance", content: "Performance includes employee performance, KPI tracking, manager feedback, review ratings, and appraisal reports." },
  { title: "Reports Help", category: "Reports", content: "Reports provide attendance, employee, leave, department-wise, and export center reporting tools." },
];

const faqSeeds = [
  { question: "How do I raise a support ticket?", answer: "Open Help Center, fill the support ticket form, and submit it to HR/Admin support.", category: "Support" },
  { question: "Where can I find payroll help?", answer: "Use Payroll Help from the Help dropdown or open the Payroll category in Help Center.", category: "Payroll" },
  { question: "How do I track a ticket?", answer: "Recent tickets are shown in Help Center under My Recent Tickets.", category: "Support" },
  { question: "Who should I contact for urgent HRMS access issues?", answer: "Use Contact Support or raise a Critical priority ticket.", category: "System" },
];

const supportAgents = [
  { name: "HR Admin Desk", role: "HR/Admin Support", team: "HR Team", email: "hr.support@alishbatech.com", phone: "+91 98765 43001", extension: "2101", availability: "Online" },
  { name: "Payroll Support", role: "Payroll Specialist", team: "Payroll Team", email: "payroll.support@alishbatech.com", phone: "+91 98765 43003", extension: "2302", availability: "Online" },
];

const seedHelpCenter = async () => {
  const [articleCount, faqCount, agentCount] = await Promise.all([
    prisma.knowledgeBase.count(),
    prisma.fAQ.count(),
    prisma.supportAgent.count(),
  ]);
  if (!articleCount) await prisma.knowledgeBase.createMany({ data: articleSeeds, skipDuplicates: true });
  if (!faqCount) await prisma.fAQ.createMany({ data: faqSeeds, skipDuplicates: true });
  if (!agentCount) await prisma.supportAgent.createMany({ data: supportAgents, skipDuplicates: true });
};

const ticketInclude = {
  comments: { orderBy: { createdAt: "asc" } },
  attachments: { orderBy: { createdAt: "desc" } },
  history: { orderBy: { createdAt: "desc" } },
  ratings: { orderBy: { createdAt: "desc" } },
};

const nextTicketNumber = async () => {
  const count = await prisma.helpDeskTicket.count();
  return `HD-${String(count + 1).padStart(5, "0")}`;
};

export const getArticles = asyncHandler(async (req, res) => {
  await seedHelpCenter();
  const search = String(req.query.search || "").trim();
  const where = search ? {
    OR: [
      { title: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
      { content: { contains: search, mode: "insensitive" } },
    ],
  } : {};
  const rows = await prisma.knowledgeBase.findMany({ where, orderBy: { updatedAt: "desc" } });
  res.json({ success: true, data: rows });
});

export const getArticle = asyncHandler(async (req, res) => {
  await seedHelpCenter();
  const row = await prisma.knowledgeBase.findUnique({ where: { id: Number(req.params.id) } });
  if (!row) {
    res.status(404);
    throw new Error("Help article not found");
  }
  await prisma.knowledgeBase.update({ where: { id: row.id }, data: { views: { increment: 1 } } });
  res.json({ success: true, data: row });
});

export const getFaqs = asyncHandler(async (req, res) => {
  await seedHelpCenter();
  const search = String(req.query.search || "").trim();
  const where = search ? {
    OR: [
      { question: { contains: search, mode: "insensitive" } },
      { answer: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ],
  } : {};
  const rows = await prisma.fAQ.findMany({ where, orderBy: { createdAt: "desc" } });
  res.json({ success: true, data: rows });
});

export const createTicket = asyncHandler(async (req, res) => {
  const required = ["employeeName", "employeeCode", "department", "category", "subject", "description", "priority"];
  const missing = required.find((field) => !String(req.body[field] || "").trim());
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
      officeLocation: req.body.officeLocation || req.body.workLocation || "Head Office",
      category: req.body.category,
      priority: req.body.priority,
      subject: req.body.subject,
      description: req.body.description,
      assignedTo: req.body.assignedTo || "HR/Admin Support",
      status: "Open",
      sla: ["High", "Critical"].includes(req.body.priority) ? "Priority Queue" : "On Track",
      history: {
        create: {
          action: "Ticket Created",
          actor: req.user?.name || req.body.employeeName,
          notes: "Ticket submitted from Help Center.",
        },
      },
      ...(req.body.attachment ? {
        attachments: {
          create: {
            fileName: req.body.attachment,
            fileUrl: "#",
            fileType: "attachment",
          },
        },
      } : {}),
    },
    include: ticketInclude,
  });

  res.status(201).json({ success: true, data: ticket, message: "Support ticket submitted" });
});

export const getMyTickets = asyncHandler(async (req, res) => {
  await seedHelpCenter();
  const email = req.user?.email || "";
  const name = req.user?.name || "";
  const rows = await prisma.helpDeskTicket.findMany({
    where: name ? { employeeName: { contains: name, mode: "insensitive" } } : {},
    include: ticketInclude,
    orderBy: { updatedAt: "desc" },
    take: Number(req.query.limit || 20),
  });
  res.json({ success: true, data: rows, meta: { user: email } });
});

export const getTicket = asyncHandler(async (req, res) => {
  const row = await prisma.helpDeskTicket.findUnique({ where: { id: Number(req.params.id) }, include: ticketInclude });
  if (!row) {
    res.status(404);
    throw new Error("Support ticket not found");
  }
  res.json({ success: true, data: row });
});
