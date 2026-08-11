import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const includeLifeEvent = {
  documents: { orderBy: { createdAt: "desc" } },
  comments: { orderBy: { createdAt: "asc" } },
  history: { orderBy: { createdAt: "desc" } },
  approvals: { orderBy: { createdAt: "asc" } },
  notifications: { orderBy: { createdAt: "desc" } }
};

const seedData = [
  ["LE-0001", "Deepak Kumar", "EMP-1001", "deepak@hrms.com", "Engineering", "Address Change", "2026-06-20", "Moved to a new residential address.", "Address proof", "HR Team", "Pending"],
  ["LE-0002", "Priya Sharma", "EMP-1002", "priya@hrms.com", "Human Resources", "Marriage", "2026-05-12", "Marital status update and nominee review.", "Marriage certificate", "Manager", "Approved"],
  ["LE-0003", "Arjun Mehta", "EMP-1003", "arjun@hrms.com", "Payroll", "Bank Details Change", "2026-06-08", "Salary account update request.", "Cancelled cheque", "Finance Team", "Rejected"],
  ["LE-0004", "Nisha Verma", "EMP-1004", "nisha@hrms.com", "Finance", "Certification Update", "2026-06-18", "Completed professional finance certification.", "Certificate copy", "HR Team", "Pending"],
  ["LE-0005", "Rahul Singh", "EMP-1005", "rahul@hrms.com", "IT", "Child Birth / Adoption", "2026-04-22", "Add child as dependent and update insurance.", "Birth certificate", "HR Team", "Returned"]
];

const workflowStages = ["Employee Submit", "Manager Review", "HR Verification", "Document Verification", "Approved / Rejected"];

const seedLifeEvents = async () => {
  const count = await prisma.lifeEvent.count();
  if (count) return;

  for (const item of seedData) {
    const [requestId, employeeName, employeeCode, employeeEmail, department, eventType, eventDate, description, requiredDocuments, currentApprover, status] = item;
    await prisma.lifeEvent.create({
      data: {
        requestId,
        employeeName,
        employeeCode,
        employeeEmail,
        department,
        eventType,
        eventDate: new Date(eventDate),
        description,
        requiredDocuments,
        currentApprover,
        status,
        documents: {
          create: [{ fileName: `${requestId.toLowerCase()}-document.pdf`, fileUrl: "#", fileType: "document", uploadedBy: employeeName }]
        },
        comments: {
          create: [{ author: currentApprover, message: "Life event request is under review." }]
        },
        history: {
          create: [
            { action: "Submitted", actor: employeeName, status: "Pending", notes: description },
            { action: "Assigned", actor: "System", status, notes: `Assigned to ${currentApprover}` }
          ]
        },
        approvals: {
          create: workflowStages.map((stage, index) => ({
            stage,
            approver: index === 0 ? employeeName : index === 1 ? "Manager" : "HR Team",
            status: index === 0 || status === "Approved" ? "Completed" : index === 1 ? status : "Pending"
          }))
        },
        notifications: {
          create: [{ title: "New Life Event Submitted", message: `${requestId} was submitted.`, type: "Submitted" }]
        }
      }
    });
  }

  await prisma.lifeEventNotification.createMany({
    data: [
      { title: "Document Required", message: "Address proof is required for LE-0001.", type: "Document Required" },
      { title: "Request Approved", message: "Marriage life event LE-0002 was approved.", type: "Approved" },
      { title: "Request Rejected", message: "Bank details change LE-0003 was rejected.", type: "Rejected" },
      { title: "Correction Needed", message: "Child birth/adoption request needs correction.", type: "Correction" }
    ]
  });
};

const scopedWhere = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  if (["admin", "super admin", "superadmin", "hr"].includes(role)) return {};
  if (role === "manager") return { currentApprover: { contains: "Manager", mode: "insensitive" } };
  return { employeeEmail: user?.email || "" };
};

const nextRequestId = async () => {
  const count = await prisma.lifeEvent.count();
  return `LE-${String(count + 1).padStart(4, "0")}`;
};

const changeStatus = async (req, res, status, action) => {
  const lifeEvent = await prisma.lifeEvent.update({
    where: { id: Number(req.params.id) },
    data: {
      status,
      history: { create: { action, actor: req.user?.name || "Approver", status, notes: req.body?.notes || "" } },
      notifications: { create: { title: `Request ${status}`, message: `${req.params.id} marked as ${status}.`, type: status } }
    },
    include: includeLifeEvent
  });

  res.json({ success: true, data: lifeEvent });
};

export const getLifeEventsDashboard = asyncHandler(async (req, res) => {
  await seedLifeEvents();
  const lifeEvents = await prisma.lifeEvent.findMany({ where: scopedWhere(req.user), include: includeLifeEvent, orderBy: { updatedAt: "desc" } });
  const notifications = await prisma.lifeEventNotification.findMany({ orderBy: { createdAt: "desc" }, take: 8 });
  const recentDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  res.json({
    success: true,
    data: {
      stats: {
        totalLifeEvents: lifeEvents.length,
        pendingRequests: lifeEvents.filter((event) => event.status === "Pending").length,
        approvedEvents: lifeEvents.filter((event) => event.status === "Approved").length,
        rejectedEvents: lifeEvents.filter((event) => event.status === "Rejected").length,
        documentsRequired: lifeEvents.filter((event) => event.requiredDocuments).length,
        recentlyUpdated: lifeEvents.filter((event) => new Date(event.updatedAt) >= recentDate).length
      },
      lifeEvents,
      notifications
    }
  });
});

export const getLifeEvents = asyncHandler(async (req, res) => {
  await seedLifeEvents();
  const lifeEvents = await prisma.lifeEvent.findMany({ where: scopedWhere(req.user), include: includeLifeEvent, orderBy: { updatedAt: "desc" } });
  res.json({ success: true, data: lifeEvents });
});

export const getLifeEvent = asyncHandler(async (req, res) => {
  const lifeEvent = await prisma.lifeEvent.findUnique({ where: { id: Number(req.params.id) }, include: includeLifeEvent });
  if (!lifeEvent) {
    res.status(404);
    throw new Error("Life event not found");
  }
  res.json({ success: true, data: lifeEvent });
});

export const createLifeEvent = asyncHandler(async (req, res) => {
  const required = ["employeeName", "employeeCode", "department", "eventType", "eventDate", "description"];
  const missing = required.find((field) => !req.body[field]);
  if (missing) {
    res.status(400);
    throw new Error(`${missing} is required`);
  }

  const lifeEvent = await prisma.lifeEvent.create({
    data: {
      requestId: await nextRequestId(),
      employeeName: req.body.employeeName,
      employeeCode: req.body.employeeCode,
      employeeEmail: req.body.employeeEmail || req.user?.email || "",
      department: req.body.department,
      eventType: req.body.eventType,
      eventDate: new Date(req.body.eventDate),
      description: req.body.description,
      requiredDocuments: req.body.requiredDocuments || "",
      currentApprover: req.body.currentApprover || "HR Team",
      status: req.body.status || "Pending",
      history: { create: { action: "Submitted", actor: req.user?.name || "Employee", status: "Pending", notes: "Life event request created." } }
    },
    include: includeLifeEvent
  });

  res.status(201).json({ success: true, data: lifeEvent });
});

export const updateLifeEvent = asyncHandler(async (req, res) => {
  const lifeEvent = await prisma.lifeEvent.update({
    where: { id: Number(req.params.id) },
    data: {
      eventType: req.body.eventType,
      eventDate: req.body.eventDate ? new Date(req.body.eventDate) : undefined,
      description: req.body.description,
      requiredDocuments: req.body.requiredDocuments,
      status: req.body.status,
      currentApprover: req.body.currentApprover
    },
    include: includeLifeEvent
  });
  res.json({ success: true, data: lifeEvent });
});

export const deleteLifeEvent = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await prisma.lifeEventDocument.deleteMany({ where: { lifeEventId: id } });
  await prisma.lifeEventComment.deleteMany({ where: { lifeEventId: id } });
  await prisma.lifeEventHistory.deleteMany({ where: { lifeEventId: id } });
  await prisma.lifeEventApproval.deleteMany({ where: { lifeEventId: id } });
  await prisma.lifeEventNotification.deleteMany({ where: { lifeEventId: id } });
  await prisma.lifeEvent.delete({ where: { id } });
  res.json({ success: true, message: "Life event deleted" });
});

export const approveLifeEvent = asyncHandler(async (req, res) => changeStatus(req, res, "Approved", "Approve"));
export const rejectLifeEvent = asyncHandler(async (req, res) => changeStatus(req, res, "Rejected", "Reject"));

export const uploadLifeEventDocument = asyncHandler(async (req, res) => {
  if (!req.body.fileName) {
    res.status(400);
    throw new Error("File name is required");
  }

  const document = await prisma.lifeEventDocument.create({
    data: {
      lifeEventId: Number(req.params.id),
      fileName: req.body.fileName,
      fileUrl: req.body.fileUrl || "#",
      fileType: req.body.fileType || "document",
      uploadedBy: req.user?.name || "Employee"
    }
  });

  res.status(201).json({ success: true, data: document });
});
