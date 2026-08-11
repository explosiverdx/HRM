import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

let memoryConversations = [
  {
    id: 1,
    title: "Welcome chat",
    pinned: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [
      {
        id: 1,
        role: "assistant",
        content: "Hi, I am your AI HR Assistant. Ask me about employees, leave, attendance, payroll, recruitment, reports, settings, or HR help.",
        createdAt: new Date().toISOString(),
      },
    ],
  },
];

const hasAIStore = () => Boolean(prisma.aIConversation && prisma.aIMessage && prisma.aIPromptHistory && prisma.aIFavoritePrompt);
const actorName = (user) => user?.name || user?.email || "System User";
const normalizeMessage = (message) => ({
  id: message.id,
  role: message.role,
  content: message.content,
  createdAt: message.createdAt instanceof Date ? message.createdAt.toISOString() : message.createdAt,
});
const normalizeConversation = (conversation) => ({
  ...conversation,
  createdAt: conversation.createdAt instanceof Date ? conversation.createdAt.toISOString() : conversation.createdAt,
  updatedAt: conversation.updatedAt instanceof Date ? conversation.updatedAt.toISOString() : conversation.updatedAt,
  messages: (conversation.messages || []).map(normalizeMessage),
});

const getCounts = async () => {
  const safeCount = async (delegate) => {
    try {
      return delegate ? await delegate.count() : 0;
    } catch {
      return 0;
    }
  };

  const [employees, attendance, payroll, candidates, reports] = await Promise.all([
    safeCount(prisma.employee),
    safeCount(prisma.attendance),
    safeCount(prisma.payrollRun),
    safeCount(prisma.candidate),
    safeCount(prisma.reportTemplate),
  ]);
  return { employees, attendance, payroll, candidates, reports };
};

const routeMap = {
  "open employee page": "/employees",
  "open recruitment": "/recruitment",
  "open payroll": "/payroll",
  "open reports": "/reports",
  "open administration": "/settings",
  "open settings": "/settings",
};

const answer = (title, lines, to) => ({
  content: `### ${title}\n${lines.join("\n")}`,
  ...(to ? { action: { type: "navigate", to } } : {}),
});

const buildReply = async (prompt) => {
  const text = String(prompt || "").toLowerCase();
  const normalizedText = text.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const counts = await getCounts();
  const hasAny = (...words) => words.some((word) => normalizedText.includes(word));
  const hasAll = (...words) => words.every((word) => normalizedText.includes(word));
  const wantsCreate = hasAny("create", "add", "new", "make", "register", "save");
  const wantsView = hasAny("show", "see", "view", "open", "check", "list", "where", "how");
  const wantsReport = hasAny("report", "summary", "analytics", "download", "export");
  const matchedRoute = Object.entries(routeMap).find(([command]) => normalizedText.includes(command));
  if (matchedRoute) {
    return {
      content: `Opening **${matchedRoute[0].replace("open ", "")}**.\n\nUse the navigation action below to continue.`,
      action: { type: "navigate", to: matchedRoute[1] },
    };
  }

  if (hasAny("employee", "employees", "staff")) {
    if (wantsCreate) return answer("Add Employee", [
      "To create an employee:",
      "- Click **+ Employee** in the header or open **Employees > Add**.",
      "- Fill first name, last name, employee ID, email, phone, department, designation, manager, role, and status.",
      "- Click **Save Employee**.",
      "",
      "I am opening the Add Employee page for you.",
    ], "/employees/add");
    if (wantsView) return { content: `### Employees\nThere are **${counts.employees} employees** available in the HRMS employee directory.\n\nOpen Employees to view employee records, add a new employee, check departments, and manage employee details.`, action: { type: "navigate", to: "/employees" } };
  }
  if (hasAny("attendance today", "show attendance", "today attendance", "attendance summary", "see attendance", "view attendance", "attendance report", "check attendance", "present absent")) return { content: `### Attendance Today\nI found **${counts.attendance} attendance records** in the system.\n\nOpen Attendance to check daily attendance, check-in/check-out, GPS verification, breaks, and reports.`, action: { type: "navigate", to: "/attendance" } };
  if (hasAll("leave", "how") || hasAll("leave", "apply") || hasAny("get leave", "take leave", "leave kaise", "apply leave")) return {
    content: "### Apply Leave\nTo apply for leave in HRMS:\n\n- Click **+ Leave** in the header or open **/employees/apply-leave**.\n- Select leave type, start date, end date, half-day option if needed, and reason.\n- Add emergency contact and attachment if required.\n- Click **Submit Leave Request**.\n\nFor sick leave above 2 days, attach a medical certificate.",
    action: { type: "navigate", to: "/employees/apply-leave" },
  };
  if (hasAny("employees on leave", "employee on leave", "who is on leave", "on leave today")) return { content: "### Employees On Leave\nLeave information is available from the Leave module. Use Leave Status to track who is on leave and review requests.", action: { type: "navigate", to: "/employees/leave-status" } };
  if (hasAny("pending leave", "leave pending", "leave approval", "approve leave", "leave requests")) return { content: "### Pending Leave Requests\nPending leave requests can be reviewed from Leave Status and approval dashboards. Managers and HR can approve or reject requests there.", action: { type: "navigate", to: "/employees/leave-status" } };
  if (hasAny("leave", "holiday", "time off")) return answer("Leave", [
    "You can manage leave from the Leave module.",
    "- Apply leave from **+ Leave** or **/employees/apply-leave**.",
    "- Check status from **Leave Status**.",
    "- HR/Manager can review pending leave requests from approval dashboards.",
  ], wantsCreate || hasAny("apply", "request") ? "/employees/apply-leave" : "/employees/leave-status");
  if (hasAny("payroll", "payrol", "salary", "payslip", "pay slip", "generate salary", "salary slip")) return {
    content: `### Payroll\nThere are **${counts.payroll} payroll runs** found.\n\nTo see payroll in HRMS:\n\n- Open **Payroll** from the top navigation.\n- Use **Generate Salary** for payroll processing.\n- Use **Payslip Download** to view or download salary slips.\n- Use **Payroll Report** for payroll summaries.\n\nI am opening the payroll area for you.`,
    action: { type: "navigate", to: hasAny("generate", "run", "process") ? "/payroll/generate-salary" : "/payroll" },
  };
  if (hasAny("candidate", "candidates", "applicant", "applicants")) {
    if (wantsCreate) return answer("Create Candidate", [
      "To create a candidate:",
      "- Click **+ Candidate** in the header or open **Recruitment > Candidate List**.",
      "- Fill candidate name, email, phone, applied job, department, designation, experience, skills, source, and status.",
      "- Upload resume if available.",
      "- Click **Save Candidate**.",
      "",
      `There are currently **${counts.candidates} candidates** in recruitment records.`,
    ], "/recruitment/candidate-list");
    return { content: `### Candidates\nThere are **${counts.candidates} candidates** available in recruitment records.\n\nOpen Candidate List to add candidates, review status, and update interview progress.`, action: { type: "navigate", to: "/recruitment/candidate-list" } };
  }
  if (hasAny("recruitment", "hiring", "job post", "job opening")) return answer("Recruitment", [
    "Recruitment helps manage job posts, candidate lists, interview schedules, offer letters, and hiring reports.",
    "- Use **Candidate List** to add or review candidates.",
    "- Use **Interview Schedule** to manage interviews.",
    "- Use **Offer Letter** for selected candidates.",
  ], "/recruitment");
  if (hasAny("interview schedule", "schedule interview", "interviews today", "upcoming interview")) return { content: "### Interview Schedule\nInterview schedules are managed under Recruitment. Open Interview Schedule to view planned interviews and panel assignments.", action: { type: "navigate", to: "/recruitment/interview-schedule" } };
  if (hasAny("pending offers", "offer pending", "offer letter", "offers")) return { content: "### Pending Offers\nPending offers can be checked from Recruitment > Offer Letter. Filter by status to see offer sent, accepted, or pending records.", action: { type: "navigate", to: "/recruitment/offer-letter" } };
  if (hasAny("performance report", "employee performance", "kpi", "review rating", "appraisal")) return { content: "### Performance\nOpen Performance to review employee performance, KPI tracking, manager feedback, review ratings, and appraisal reports.", action: { type: "navigate", to: "/performance" } };
  if (hasAny("department report", "department wise", "department summary", "departments")) return { content: "### Department Report\nOpen Reports > Department Wise Report to compare department headcount, attendance, leave, and performance metrics.", action: { type: "navigate", to: "/reports/department-wise-report" } };
  if (hasAny("report", "reports", "analytics", "export")) return answer("Reports", [
    `Reports area has **${counts.reports} report templates/records** available.`,
    "- Open Reports & Analytics for employee, attendance, leave, department-wise, and export reports.",
    "- Use Export Center when you need downloadable data.",
  ], wantsReport ? "/reports" : "/reports");
  if (hasAny("setting", "settings", "administration", "admin", "configure")) return answer("Administration", [
    "Administration contains settings, roles, permissions, company profile, branch settings, notification settings, audit logs, and homepage configuration.",
    "Open Settings to manage HRMS administration options.",
  ], "/settings");
  if (hasAny("help", "support", "ticket", "raise ticket", "hr help")) return { content: "### HR Help\nOpen Help Center to search HRMS help articles, read FAQs, raise support tickets, and contact HR/Admin support.", action: { type: "navigate", to: "/help" } };
  if (hasAny("notification", "notifications", "alerts")) return { content: "### Notifications\nOpen Notifications to view HRMS alerts, unread notifications, approvals, and system messages.", action: { type: "navigate", to: "/employees/notifications" } };
  if (hasAny("inbox", "message", "messages")) return { content: "### Inbox\nOpen Inbox to view HR messages, manager messages, payroll messages, leave updates, attendance updates, and system messages.", action: { type: "navigate", to: "/inbox" } };

  return {
    content: `I can help with HRMS navigation and quick summaries.\n\nTry commands like:\n\n- Show employees\n- Show attendance today\n- Pending leave requests\n- Generate payroll summary\n- Show candidates\n- Open payroll\n- Open settings`,
  };
};

const seedStore = async (user) => {
  const count = await prisma.aIConversation.count();
  if (count > 0) return;
  await prisma.aIConversation.create({
    data: {
      title: "Welcome chat",
      ownerEmail: user?.email || "",
      ownerName: actorName(user),
      pinned: true,
      messages: {
        create: {
          role: "assistant",
          content: "Hi, I am your AI HR Assistant. Ask me about employees, leave, attendance, payroll, recruitment, reports, settings, or HR help.",
        },
      },
    },
  });
};

export const getHistory = asyncHandler(async (req, res) => {
  if (hasAIStore()) {
    try {
      await seedStore(req.user);
      const rows = await prisma.aIConversation.findMany({
        where: { ownerEmail: req.user?.email || "" },
        include: { messages: { orderBy: { createdAt: "asc" } } },
        orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
      });
      return res.json({ success: true, data: rows.map(normalizeConversation) });
    } catch {
      // Fall back until migration/generation is applied.
    }
  }
  res.json({ success: true, data: memoryConversations.map(normalizeConversation) });
});

export const chat = asyncHandler(async (req, res) => {
  const prompt = String(req.body.message || "").trim();
  if (!prompt) {
    res.status(400);
    throw new Error("Message is required");
  }

  const reply = await buildReply(prompt);
  if (hasAIStore()) {
    try {
      await seedStore(req.user);
      let conversation = req.body.conversationId ? await prisma.aIConversation.findUnique({ where: { id: Number(req.body.conversationId) } }) : null;
      if (!conversation) {
        conversation = await prisma.aIConversation.create({
          data: {
            title: prompt.slice(0, 48),
            ownerEmail: req.user?.email || "",
            ownerName: actorName(req.user),
          },
        });
      }
      const [userMessage, aiMessage] = await Promise.all([
        prisma.aIMessage.create({ data: { conversationId: conversation.id, role: "user", content: prompt } }),
        prisma.aIMessage.create({ data: { conversationId: conversation.id, role: "assistant", content: reply.content } }),
        prisma.aIPromptHistory.create({ data: { prompt, response: reply.content, userEmail: req.user?.email || "", userName: actorName(req.user) } }),
      ]);
      await prisma.aIConversation.update({ where: { id: conversation.id }, data: { updatedAt: new Date() } });
      return res.json({ success: true, data: { conversationId: conversation.id, messages: [normalizeMessage(userMessage), normalizeMessage(aiMessage)], action: reply.action || null } });
    } catch {
      // Fall back until migration/generation is applied.
    }
  }

  let conversation = req.body.conversationId ? memoryConversations.find((item) => item.id === Number(req.body.conversationId)) : null;
  if (!conversation) {
    conversation = { id: Date.now(), title: prompt.slice(0, 48), pinned: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), messages: [] };
    memoryConversations.unshift(conversation);
  }
  const messages = [
    { id: Date.now(), role: "user", content: prompt, createdAt: new Date().toISOString() },
    { id: Date.now() + 1, role: "assistant", content: reply.content, createdAt: new Date().toISOString() },
  ];
  conversation.messages.push(...messages);
  conversation.updatedAt = new Date().toISOString();
  res.json({ success: true, data: { conversationId: conversation.id, messages, action: reply.action || null } });
});

export const deleteHistory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (hasAIStore()) {
    try {
      await prisma.aIMessage.deleteMany({ where: { conversationId: id } });
      await prisma.aIConversation.delete({ where: { id } });
      return res.json({ success: true, message: "Conversation deleted" });
    } catch {
      // Fall back until migration/generation is applied.
    }
  }
  memoryConversations = memoryConversations.filter((item) => item.id !== id);
  res.json({ success: true, message: "Conversation deleted" });
});

export const updateHistory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const data = {
    ...(typeof req.body.title === "string" && req.body.title.trim() ? { title: req.body.title.trim() } : {}),
    ...(typeof req.body.pinned === "boolean" ? { pinned: req.body.pinned } : {}),
  };

  if (hasAIStore()) {
    try {
      const row = await prisma.aIConversation.update({
        where: { id },
        data,
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
      return res.json({ success: true, data: normalizeConversation(row), message: "Conversation updated" });
    } catch {
      // Fall back until migration/generation is applied.
    }
  }

  const row = memoryConversations.find((item) => item.id === id);
  if (!row) {
    res.status(404);
    throw new Error("Conversation not found");
  }
  Object.assign(row, data, { updatedAt: new Date().toISOString() });
  res.json({ success: true, data: normalizeConversation(row), message: "Conversation updated" });
});
