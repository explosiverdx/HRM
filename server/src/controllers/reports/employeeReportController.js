import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const categories = [
  "Employee Master Report",
  "Attendance Report",
  "Leave Report",
  "Payroll Report",
  "Timesheet Report",
  "Performance Report",
  "Recruitment Report",
  "Department Report",
  "Designation Report",
  "Location Report",
  "Document Report",
  "Asset Report",
  "Training Report",
  "Exit / Resignation Report"
];

const includeReport = {
  exports: { orderBy: { createdAt: "desc" } },
  history: { orderBy: { createdAt: "desc" } },
  notifications: { orderBy: { createdAt: "desc" } }
};

const seedRows = [
  ["ER-0001", "EMP-1001", "Deepak Kumar", "deepak@hrms.com", "Engineering", "Senior Engineer", "Anita Manager", "Noida", "2025-01-12", "Full Time", "Active", "deepak@alishbatech.com", "+91 98765 10001"],
  ["ER-0002", "EMP-1002", "Priya Sharma", "priya@hrms.com", "Human Resources", "HR Executive", "HR Lead", "Delhi", "2025-03-04", "Full Time", "Active", "priya@alishbatech.com", "+91 98765 10002"],
  ["ER-0003", "EMP-1003", "Arjun Mehta", "arjun@hrms.com", "Payroll", "Payroll Analyst", "Finance Manager", "Gurugram", "2024-10-18", "Full Time", "Inactive", "arjun@alishbatech.com", "+91 98765 10003"],
  ["ER-0004", "EMP-1004", "Nisha Verma", "nisha@hrms.com", "Finance", "Finance Analyst", "Finance Manager", "Mumbai", "2026-06-01", "Contract", "Active", "nisha@alishbatech.com", "+91 98765 10004"],
  ["ER-0005", "EMP-1005", "Rahul Singh", "rahul@hrms.com", "IT", "IT Support Engineer", "IT Manager", "Noida", "2026-06-15", "Full Time", "Active", "rahul@alishbatech.com", "+91 98765 10005"]
];

const seedReports = async () => {
  const count = await prisma.employeeReport.count();
  if (count) return;

  await prisma.reportCategory.createMany({ data: categories.map((name) => ({ name, description: `${name} dashboard and export` })), skipDuplicates: true });

  for (const row of seedRows) {
    const [reportNumber, employeeCode, employeeName, employeeEmail, department, designation, manager, location, joiningDate, employmentType, status, email, phone] = row;
    await prisma.employeeReport.create({
      data: {
        reportNumber,
        employeeCode,
        employeeName,
        employeeEmail,
        department,
        designation,
        manager,
        location,
        joiningDate: new Date(joiningDate),
        employmentType,
        status,
        email,
        phone,
        attendanceSummary: "Average attendance 94%, 2 late arrivals, 0 missing punches.",
        leaveSummary: "Used 4 days, pending 1 day, remaining 12 days.",
        payrollSummary: "Payroll processed successfully for current cycle.",
        performanceSummary: "Meets expectations with strong delivery quality.",
        documents: "Aadhaar, PAN, offer letter, joining form",
        assets: "Laptop, ID card, access card",
        trainingDetails: "Security awareness, HRMS onboarding",
        historyNotes: "Employee report seeded for dashboard preview.",
        history: { create: { action: "Generated", actor: "System", notes: "Initial employee report generated." } },
        notifications: { create: { title: "Report Generated", message: `${reportNumber} is available.`, type: "Generated" } }
      }
    });
  }

  await prisma.reportSchedule.createMany({
    data: [
      { name: "Daily Report", frequency: "Daily", recipients: "hr@alishbatech.com" },
      { name: "Weekly Report", frequency: "Weekly", recipients: "hr-admin@alishbatech.com" },
      { name: "Monthly Report", frequency: "Monthly", recipients: "admin@alishbatech.com" },
      { name: "Custom Schedule", frequency: "Custom", recipients: "superadmin@alishbatech.com" }
    ]
  });
};

const scopedWhere = (user) => {
  const role = (user?.role || "employee").toLowerCase();
  if (["admin", "super admin", "superadmin", "hr", "payroll"].includes(role)) return {};
  if (role === "manager") return { manager: { contains: user?.name || "", mode: "insensitive" } };
  return { employeeEmail: user?.email || "" };
};

export const getEmployeeReportsDashboard = asyncHandler(async (req, res) => {
  await seedReports();
  const reports = await prisma.employeeReport.findMany({ where: scopedWhere(req.user), include: includeReport, orderBy: { updatedAt: "desc" } });
  const [categoriesData, schedules, notifications] = await Promise.all([
    prisma.reportCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.reportSchedule.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.reportNotification.findMany({ orderBy: { createdAt: "desc" }, take: 8 })
  ]);
  const joinerCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  res.json({
    success: true,
    data: {
      stats: {
        totalEmployees: reports.length,
        activeEmployees: reports.filter((item) => item.status === "Active").length,
        inactiveEmployees: reports.filter((item) => item.status !== "Active").length,
        newJoiners: reports.filter((item) => new Date(item.joiningDate) >= joinerCutoff).length,
        employeesOnLeave: 1,
        attritionRate: "3.8%",
        averageAttendance: "94%",
        pendingDocuments: 4
      },
      reports,
      categories: categoriesData,
      schedules,
      notifications
    }
  });
});

export const getEmployeeReports = asyncHandler(async (req, res) => {
  await seedReports();
  const reports = await prisma.employeeReport.findMany({ where: scopedWhere(req.user), include: includeReport, orderBy: { updatedAt: "desc" } });
  res.json({ success: true, data: reports });
});

export const getEmployeeReport = asyncHandler(async (req, res) => {
  const report = await prisma.employeeReport.findUnique({ where: { id: Number(req.params.id) }, include: includeReport });
  if (!report) {
    res.status(404);
    throw new Error("Employee report not found");
  }
  res.json({ success: true, data: report });
});

export const generateEmployeeReport = asyncHandler(async (req, res) => {
  await seedReports();
  const report = await prisma.reportHistory.create({
    data: {
      employeeReportId: Number(req.body.employeeReportId),
      action: "Generated",
      actor: req.user?.name || "System",
      notes: req.body.notes || "Report generated manually."
    }
  });
  res.status(201).json({ success: true, data: report });
});

export const exportEmployeeReport = asyncHandler(async (req, res) => {
  const exportType = req.body.exportType || "PDF";
  const reportExport = await prisma.reportExport.create({
    data: {
      employeeReportId: req.body.employeeReportId ? Number(req.body.employeeReportId) : null,
      exportType,
      fileName: `employee-report.${exportType.toLowerCase()}`,
      requestedBy: req.user?.name || "User"
    }
  });
  res.status(201).json({ success: true, data: reportExport });
});

export const getReportCategories = asyncHandler(async (req, res) => {
  await seedReports();
  const data = await prisma.reportCategory.findMany({ orderBy: { name: "asc" } });
  res.json({ success: true, data });
});

export const getReportSchedules = asyncHandler(async (req, res) => {
  await seedReports();
  const data = await prisma.reportSchedule.findMany({ orderBy: { createdAt: "asc" } });
  res.json({ success: true, data });
});
