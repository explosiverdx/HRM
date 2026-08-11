import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const roleScopes = {
  employee: ["Own Requests"],
  manager: ["Leave", "Attendance", "Timesheet", "Employee Request"],
  hr: ["Leave", "Attendance", "Employee Request", "Document"],
  finance: ["Payroll", "Expense", "Travel"],
  admin: ["All"],
  "super admin": ["All"],
  superadmin: ["All"]
};

const includeApproval = {
  history: { orderBy: { createdAt: "desc" } },
  comments: { orderBy: { createdAt: "asc" } },
  attachments: { orderBy: { createdAt: "desc" } },
  workflow: { include: { stages: { orderBy: { order: "asc" } } } },
  notifications: { orderBy: { createdAt: "desc" } }
};

const seedRows = [
  ["APR-0001", "Deepak Kumar", "EMP-1001", "deepak@hrms.com", "Engineering", "Casual Leave", "Leave", "High", "Anita Manager", "Pending", "Two day casual leave request", "Family event", 2, 10],
  ["APR-0002", "Priya Sharma", "EMP-1002", "priya@hrms.com", "Human Resources", "Missing Punch", "Attendance", "Medium", "HR Lead", "Pending", "Forgot evening checkout punch", "Missed checkout", null, null],
  ["APR-0003", "Arjun Mehta", "EMP-1003", "arjun@hrms.com", "Payroll", "Weekly Timesheet", "Timesheet", "Low", "Project Manager", "Approved", "Timesheet approval for product sprint", "Submitted 42 hours", null, null],
  ["APR-0004", "Nisha Verma", "EMP-1004", "nisha@hrms.com", "Finance", "Travel Advance", "Travel", "Critical", "Finance Manager", "Escalated", "Travel advance for client visit", "Mumbai client travel", null, null],
  ["APR-0005", "Rahul Singh", "EMP-1005", "rahul@hrms.com", "IT", "Laptop", "Asset", "High", "Admin Team", "Pending", "Laptop replacement request", "Current device battery issue", null, null],
  ["APR-0006", "Meera Joshi", "EMP-1006", "meera@hrms.com", "Payroll", "Bonus", "Payroll", "Medium", "Finance Manager", "Rejected", "Quarterly bonus approval", "Insufficient performance evidence", null, null],
  ["APR-0007", "Sara Khan", "EMP-1007", "sara@hrms.com", "Recruitment", "Offer Letter", "Recruitment", "High", "Talent Head", "Pending", "Offer letter approval for selected candidate", "Senior engineer candidate", null, null],
  ["APR-0008", "Dev Patel", "EMP-1008", "dev@hrms.com", "Finance", "Expense Reimbursement", "Expense", "Medium", "Finance Lead", "Returned", "Meal and cab reimbursement", "Receipt mismatch", null, null],
  ["APR-0009", "Amit Rao", "EMP-1009", "amit@hrms.com", "Administration", "NOC", "Document", "Low", "HR Operations", "Pending", "NOC document request", "Embassy documentation", null, null],
  ["APR-0010", "Kavya Iyer", "EMP-1010", "kavya@hrms.com", "Learning", "Certification", "Training", "Medium", "L&D Manager", "Pending", "Cloud certification approval", "AWS certification budget", null, null]
];

const workflowStages = [
  ["Employee Submit", "Employee", 1],
  ["Manager Approval", "Manager", 2],
  ["HR Approval", "HR", 3],
  ["Finance Approval if required", "Finance", 4],
  ["Admin Approval", "Admin", 5],
  ["Completed", "System", 6]
];

const seedApprovals = async () => {
  const count = await prisma.approval.count();
  if (count) return;

  for (const row of seedRows) {
    const [requestId, employeeName, employeeCode, employeeEmail, department, requestType, category, priority, currentApprover, status, details, reason, days, leaveBalance] = row;
    await prisma.approval.create({
      data: {
        requestId,
        employeeName,
        employeeCode,
        employeeEmail,
        department,
        requestType,
        category,
        priority,
        currentApprover,
        manager: currentApprover,
        status,
        details,
        reason,
        days,
        leaveBalance,
        amount: category === "Expense" ? 4200 : category === "Travel" ? 18000 : null,
        project: category === "Timesheet" ? "HRMS Portal" : "",
        hours: category === "Timesheet" ? 42 : null,
        receipt: category === "Expense" ? "receipt-dev-patel.pdf" : "",
        history: {
          create: [
            { action: "Submitted", actor: employeeName, status: "Pending", notes: details },
            { action: "Assigned", actor: "System", status, notes: `Assigned to ${currentApprover}` }
          ]
        },
        comments: {
          create: [{ author: currentApprover, message: "Request is queued for review." }]
        },
        attachments: {
          create: [{ fileName: `${requestId.toLowerCase()}-attachment.pdf`, fileUrl: "#", fileType: "document" }]
        },
        workflow: {
          create: {
            name: `${category} Approval Workflow`,
            currentStage: status === "Approved" ? "Completed" : "Manager Approval",
            stages: {
              create: workflowStages.map(([name, approver, order]) => ({
                name,
                approver,
                order,
                status: order === 1 || status === "Approved" ? "Completed" : order === 2 ? status : "Pending",
                completedAt: order === 1 || status === "Approved" ? new Date() : null
              }))
            }
          }
        },
        notifications: {
          create: [{ title: "New Approval Assigned", message: `${requestId} is waiting for approval.`, type: "Assignment" }]
        }
      }
    });
  }

  await prisma.approvalNotification.createMany({
    data: [
      { title: "Reminder", message: "Three approvals are nearing SLA.", type: "Reminder" },
      { title: "SLA Warning", message: "Travel advance approval requires action today.", type: "SLA Warning" },
      { title: "Escalation", message: "Critical travel approval has been escalated.", type: "Escalation" },
      { title: "Completed Approval", message: "Timesheet approval APR-0003 completed.", type: "Completed" }
    ]
  });
};

const scopedWhere = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  const scope = roleScopes[role] || roleScopes.employee;
  if (scope.includes("All")) return {};
  if (role === "employee") return { employeeEmail: user.email };
  return { category: { in: scope } };
};

const nextRequestId = async () => {
  const count = await prisma.approval.count();
  return `APR-${String(count + 1).padStart(4, "0")}`;
};

const updateStatus = async (req, res, status, action) => {
  const approval = await prisma.approval.update({
    where: { id: Number(req.params.id) },
    data: {
      status,
      history: {
        create: {
          action,
          actor: req.user?.name || "Approver",
          status,
          notes: req.body?.notes || ""
        }
      },
      notifications: {
        create: {
          title: `${action} Completed`,
          message: `${req.params.id} has been marked as ${status}.`,
          type: action
        }
      }
    },
    include: includeApproval
  });

  res.json({ success: true, data: approval });
};

export const getApprovalsDashboard = asyncHandler(async (req, res) => {
  await seedApprovals();
  const where = scopedWhere(req.user);
  const approvals = await prisma.approval.findMany({ where, orderBy: { updatedAt: "desc" }, include: includeApproval });
  const notifications = await prisma.approvalNotification.findMany({ orderBy: { createdAt: "desc" }, take: 8 });
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  res.json({
    success: true,
    data: {
      stats: {
        pendingApprovals: approvals.filter((item) => item.status === "Pending").length,
        approvedToday: approvals.filter((item) => item.status === "Approved" && new Date(item.updatedAt) >= today).length,
        rejected: approvals.filter((item) => item.status === "Rejected").length,
        escalated: approvals.filter((item) => item.status === "Escalated").length,
        totalRequests: approvals.length,
        averageApprovalTime: "6h 15m"
      },
      approvals,
      notifications,
      permissions: roleScopes[(req.user?.role || "employee").toLowerCase()] || roleScopes.employee
    }
  });
});

export const getApprovals = asyncHandler(async (req, res) => {
  await seedApprovals();
  const where = scopedWhere(req.user);
  const approvals = await prisma.approval.findMany({ where, include: includeApproval, orderBy: { updatedAt: "desc" } });
  res.json({ success: true, data: approvals });
});

export const getApproval = asyncHandler(async (req, res) => {
  const approval = await prisma.approval.findUnique({ where: { id: Number(req.params.id) }, include: includeApproval });
  if (!approval) {
    res.status(404);
    throw new Error("Approval not found");
  }
  res.json({ success: true, data: approval });
});

export const createApproval = asyncHandler(async (req, res) => {
  const required = ["employeeName", "employeeCode", "department", "requestType", "category", "details"];
  const missing = required.find((field) => !req.body[field]);
  if (missing) {
    res.status(400);
    throw new Error(`${missing} is required`);
  }

  const approval = await prisma.approval.create({
    data: {
      requestId: await nextRequestId(),
      employeeName: req.body.employeeName,
      employeeCode: req.body.employeeCode,
      employeeEmail: req.body.employeeEmail || req.user?.email || "",
      department: req.body.department,
      requestType: req.body.requestType,
      category: req.body.category,
      priority: req.body.priority || "Medium",
      currentApprover: req.body.currentApprover || "Manager",
      manager: req.body.manager || "Manager",
      status: "Pending",
      details: req.body.details,
      reason: req.body.reason || "",
      amount: req.body.amount ? Number(req.body.amount) : null,
      history: { create: { action: "Submitted", actor: req.user?.name || "Employee", status: "Pending", notes: "Approval request created." } }
    },
    include: includeApproval
  });

  res.status(201).json({ success: true, data: approval });
});

export const updateApproval = asyncHandler(async (req, res) => {
  const approval = await prisma.approval.update({
    where: { id: Number(req.params.id) },
    data: {
      priority: req.body.priority,
      currentApprover: req.body.currentApprover,
      manager: req.body.manager,
      details: req.body.details,
      status: req.body.status
    },
    include: includeApproval
  });
  res.json({ success: true, data: approval });
});

export const approveApproval = asyncHandler(async (req, res) => updateStatus(req, res, "Approved", "Approve"));
export const rejectApproval = asyncHandler(async (req, res) => updateStatus(req, res, "Rejected", "Reject"));
export const returnApproval = asyncHandler(async (req, res) => updateStatus(req, res, "Returned", "Return for Correction"));
