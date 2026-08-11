#!/usr/bin/env node
/**
 * One-time project reorganizer: moves server/client files into domain folders
 * and rewrites relative imports.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const serverSrc = path.join(root, "server/src");
const clientSrc = path.join(root, "client/src");

const serverControllerMap = {
  auth: ["authController.js"],
  core: ["employeeController.js", "employeeProfileController.js"],
  attendance: ["attendanceController.js", "locationController.js"],
  leave: ["leaveController.js", "absenceController.js"],
  payroll: [
    "generateSalaryController.js",
    "payrollDeductionController.js",
    "bonusIncentiveController.js",
    "payslipDownloadController.js",
    "payrollReportController.js",
    "salaryStructureController.js",
    "salarySlipController.js",
  ],
  recruitment: [
    "candidateListController.js",
    "interviewScheduleController.js",
    "interviewStatusController.js",
    "offerLetterController.js",
    "hiringReportController.js",
    "jobPostController.js",
  ],
  performance: [
    "employeePerformanceController.js",
    "kpiTrackingController.js",
    "managerFeedbackController.js",
    "reviewRatingController.js",
    "appraisalReportController.js",
  ],
  reports: [
    "reportsEmployeeReportController.js",
    "reportsAttendanceReportController.js",
    "reportsLeaveReportController.js",
    "reportsDepartmentWiseReportController.js",
    "exportCenterController.js",
    "employeeReportController.js",
  ],
  settings: [
    "themeController.js",
    "auditLogsController.js",
    "branchSettingsController.js",
    "notificationSettingsController.js",
    "companyProfileController.js",
    "rolePermissionController.js",
    "homepageConfigController.js",
  ],
  ess: [
    "helpController.js",
    "helpDeskController.js",
    "inboxController.js",
    "chatController.js",
    "aiController.js",
    "notificationController.js",
    "approvalController.js",
    "lifeEventController.js",
    "serviceCardController.js",
    "timesheetController.js",
  ],
};

const serverRouteMap = {
  auth: ["authRoutes.js"],
  core: ["userRoutes.js", "departmentRoutes.js", "employeeRoutes.js", "employeeReportRoutes.js"],
  attendance: ["attendanceRoutes.js", "locationRoutes.js"],
  leave: ["leaveRoutes.js", "absenceRoutes.js"],
  payroll: ["payrollRoutes.js", "salarySlipRoutes.js"],
  recruitment: ["recruitmentRoutes.js"],
  performance: ["performanceRoutes.js"],
  reports: ["reportsRoutes.js"],
  settings: ["settingsRoutes.js", "homepageConfigRoutes.js"],
  ess: [
    "helpRoutes.js",
    "helpDeskRoutes.js",
    "inboxRoutes.js",
    "chatRoutes.js",
    "aiRoutes.js",
    "notificationRoutes.js",
    "approvalRoutes.js",
    "lifeEventRoutes.js",
    "serviceCardRoutes.js",
    "timesheetRoutes.js",
  ],
};

const clientPageMap = {
  auth: ["Login.jsx"],
  dashboard: ["Dashboard.jsx", "HRDashboard.jsx"],
  core: [
    "Employees.jsx",
    "AddEmployee.jsx",
    "MyProfile.jsx",
    "CompanyDirectory.jsx",
    "EmployeeNotifications.jsx",
    "Departments.jsx",
  ],
  attendance: [
    "Attendance.jsx",
    "CheckInCheckOut.jsx",
    "BreakManagement.jsx",
    "GPSVerified.jsx",
    "OfficeRadius.jsx",
    "RouteHistory.jsx",
    "DailyAttendance.jsx",
    "MonthlyAttendance.jsx",
    "LateHalfDay.jsx",
    "PresentAbsentReport.jsx",
    "AttendanceGraph.jsx",
    "LiveTracking.jsx",
    "MyAttendance.jsx",
  ],
  leave: ["ApplyLeave.jsx", "LeaveStatus.jsx", "Leaves.jsx", "ManageAbsences.jsx"],
  payroll: [
    "Payroll.jsx",
    "GenerateSalary.jsx",
    "SalaryStructure.jsx",
    "PayrollDeductions.jsx",
    "BonusIncentive.jsx",
    "PayslipDownload.jsx",
    "PayrollReport.jsx",
    "SalarySlip.jsx",
  ],
  recruitment: [
    "RecruitmentDashboard.jsx",
    "JobPost.jsx",
    "CandidateList.jsx",
    "InterviewSchedule.jsx",
    "InterviewStatus.jsx",
    "OfferLetter.jsx",
    "HiringReport.jsx",
  ],
  performance: [
    "PerformanceDashboard.jsx",
    "EmployeePerformance.jsx",
    "KPITracking.jsx",
    "ManagerFeedback.jsx",
    "ReviewRating.jsx",
    "AppraisalReport.jsx",
  ],
  reports: [
    "ReportsDashboard.jsx",
    "EmployeeReport.jsx",
    "AttendanceReport.jsx",
    "LeaveReport.jsx",
    "DepartmentWiseReport.jsx",
    "ExportCenter.jsx",
    "EmployeeReportsDashboard.jsx",
  ],
  settings: [
    "SettingsDashboard.jsx",
    "RolePermission.jsx",
    "CompanyProfile.jsx",
    "BranchSettings.jsx",
    "NotificationSettings.jsx",
    "AuditLogs.jsx",
    "ConfigureHomepage.jsx",
  ],
  ess: [
    "ApprovalsDashboard.jsx",
    "LifeEventsDashboard.jsx",
    "HelpDeskHome.jsx",
    "HelpCenter.jsx",
    "Inbox.jsx",
    "Chat.jsx",
    "Timesheet.jsx",
    "TimeRequests.jsx",
    "HRInformation.jsx",
    "BenefitsLibrary.jsx",
    "SF50Document.jsx",
    "MyServiceCard.jsx",
  ],
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function moveFile(from, to) {
  if (!fs.existsSync(from)) {
    if (fs.existsSync(to)) return;
    console.warn(`Skipping missing file: ${from}`);
    return;
  }
  ensureDir(path.dirname(to));
  if (fs.existsSync(to)) fs.unlinkSync(to);
  fs.renameSync(from, to);
}

function patchFile(filePath, replacers) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, "utf8");
  for (const [from, to] of replacers) {
    content = content.split(from).join(to);
  }
  fs.writeFileSync(filePath, content);
}

function walk(dir, callback) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, callback);
    else callback(full);
  }
}

function reorganizeServerControllers() {
  const base = path.join(serverSrc, "controllers");
  for (const [domain, files] of Object.entries(serverControllerMap)) {
    for (const file of files) {
      moveFile(path.join(base, file), path.join(base, domain, file));
    }
  }

  // Remove legacy flat mongoose controllers if still present
  for (const legacy of ["userController.js", "departmentController.js", "payrollController.js"]) {
    const legacyPath = path.join(base, legacy);
    if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);
  }

  walk(base, (file) => {
    if (!file.endsWith(".js")) return;
    patchFile(file, [
      ['from "../config/', 'from "../../config/'],
      ['from "../utils/', 'from "../../utils/'],
      ['from "../middleware/', 'from "../../middleware/'],
    ]);
  });
}

function reorganizeServerRoutes() {
  const base = path.join(serverSrc, "routes");
  for (const [domain, files] of Object.entries(serverRouteMap)) {
    for (const file of files) {
      moveFile(path.join(base, file), path.join(base, domain, file));
    }
  }

  walk(base, (file) => {
    if (!file.endsWith(".js")) return;
    const rel = path.relative(base, file);
    const depth = rel.split(path.sep).length - 1;
    if (depth === 0) return;

    patchFile(file, [
      ['from "../controllers/', 'from "../../controllers/'],
      ['from "../middleware/', 'from "../../middleware/'],
    ]);

    // Fix controller imports to include domain folders
    let content = fs.readFileSync(file, "utf8");
    const controllerImport = /from "\.\.\/\.\.\/controllers\/([A-Za-z]+Controller)\.js"/g;
    content = content.replace(controllerImport, (match, controllerName) => {
      for (const [domain, files] of Object.entries(serverControllerMap)) {
        if (files.includes(`${controllerName}.js`)) {
          return `from "../../controllers/${domain}/${controllerName}.js"`;
        }
      }
      if (controllerName === "userController" || controllerName === "departmentController") {
        return `from "../../controllers/core/${controllerName}.js"`;
      }
      if (controllerName === "payrollController") {
        return `from "../../controllers/payroll/${controllerName}.js"`;
      }
      if (controllerName === "authController") {
        return `from "../../controllers/auth/${controllerName}.js"`;
      }
      return match;
    });
    fs.writeFileSync(file, content);
  });
}

function reorganizeClientPages() {
  const base = path.join(clientSrc, "pages");
  for (const [domain, files] of Object.entries(clientPageMap)) {
    for (const file of files) {
      moveFile(path.join(base, file), path.join(base, domain, file));
    }
  }

  walk(base, (file) => {
    if (!file.endsWith(".jsx")) return;
    const rel = path.relative(base, file);
    if (!rel.includes(path.sep)) return;
    patchFile(file, [
      ['from "../components/', 'from "../../components/'],
      ['from "../context/', 'from "../../context/'],
      ['from "../services/', 'from "../../services/'],
      ['from "../hooks/', 'from "../../hooks/'],
      ['from "../layouts/', 'from "../../layouts/'],
    ]);
  });
}

function writeRoutesIndex() {
  const content = `import absenceRoutes from "./leave/absenceRoutes.js";
import aiRoutes from "./ess/aiRoutes.js";
import approvalRoutes from "./ess/approvalRoutes.js";
import attendanceRoutes from "./attendance/attendanceRoutes.js";
import authRoutes from "./auth/authRoutes.js";
import chatRoutes from "./ess/chatRoutes.js";
import departmentRoutes from "./core/departmentRoutes.js";
import employeeReportRoutes from "./core/employeeReportRoutes.js";
import employeeRoutes from "./core/employeeRoutes.js";
import helpDeskRoutes from "./ess/helpDeskRoutes.js";
import helpRoutes from "./ess/helpRoutes.js";
import homepageConfigRoutes from "./settings/homepageConfigRoutes.js";
import inboxRoutes from "./ess/inboxRoutes.js";
import leaveRoutes from "./leave/leaveRoutes.js";
import lifeEventRoutes from "./ess/lifeEventRoutes.js";
import locationRoutes from "./attendance/locationRoutes.js";
import notificationRoutes from "./ess/notificationRoutes.js";
import payrollRoutes from "./payroll/payrollRoutes.js";
import performanceRoutes from "./performance/performanceRoutes.js";
import recruitmentRoutes from "./recruitment/recruitmentRoutes.js";
import reportsRoutes from "./reports/reportsRoutes.js";
import salarySlipRoutes from "./payroll/salarySlipRoutes.js";
import serviceCardRoutes from "./ess/serviceCardRoutes.js";
import settingsRoutes from "./settings/settingsRoutes.js";
import timesheetRoutes from "./ess/timesheetRoutes.js";
import userRoutes from "./core/userRoutes.js";

export default function registerRoutes(app) {
  app.use("/api/auth", authRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/chat", chatRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/employees", employeeRoutes);
  app.use("/api/employee-reports", employeeReportRoutes);
  app.use("/api/help", helpRoutes);
  app.use("/api/help-desk", helpDeskRoutes);
  app.use("/api/inbox", inboxRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api", homepageConfigRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/reports", reportsRoutes);
  app.use("/api/performance", performanceRoutes);
  app.use("/api/recruitment", recruitmentRoutes);
  app.use("/api/payroll", payrollRoutes);
  app.use("/api/salary-slip", salarySlipRoutes);
  app.use("/api/attendance", attendanceRoutes);
  app.use("/api/leaves", leaveRoutes);
  app.use("/api/leave", leaveRoutes);
  app.use("/api/absences", absenceRoutes);
  app.use("/api/approvals", approvalRoutes);
  app.use("/api/life-events", lifeEventRoutes);
  app.use("/api/location", locationRoutes);
  app.use("/api/service-card", serviceCardRoutes);
  app.use("/api/timesheets", timesheetRoutes);
  app.use("/api/departments", departmentRoutes);
}
`;
  fs.writeFileSync(path.join(serverSrc, "routes/index.js"), content);
}

function writeAppJs() {
  const content = `import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import morgan from "morgan";
import path from "path";

import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import registerRoutes from "./routes/index.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || /^https?:\\/\\/localhost(:\\d+)?$/.test(origin)) {
        callback(null, true);
        return;
      }
      callback(null, process.env.CLIENT_URL || "http://localhost:5173");
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(morgan("dev"));
app.use("/uploads", express.static(path.resolve("uploads")));

app.get("/", (req, res) => res.json({ success: true, message: "HRMS API is running" }));
registerRoutes(app);
app.use(notFound);
app.use(errorHandler);

export default app;
`;
  fs.writeFileSync(path.join(serverSrc, "app.js"), content);
}

function writeServerJs() {
  const content = `import app from "./app.js";

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(\`Server running on port \${port}\`);
});
`;
  fs.writeFileSync(path.join(serverSrc, "server.js"), content);
}

function patchPayrollRoutes() {
  const file = path.join(serverSrc, "routes/payroll/payrollRoutes.js");
  patchFile(file, [
    ['body("employee").isMongoId().withMessage("Valid employee is required")',
     'body("employeeId").optional().isInt().withMessage("Valid employee ID is required"), body("employee").optional().isInt()'],
    ['from "../controllers/payrollController.js"', 'from "../../controllers/payroll/payrollController.js"'],
  ]);
}

function patchSeed() {
  patchFile(path.join(serverSrc, "seed/adminSeed.js"), [
    ['from "../config/prisma.js"', 'from "../config/prisma.js"'],
  ]);
}


function generateAppImports() {
  const imports = [];
  for (const [domain, files] of Object.entries(clientPageMap)) {
    for (const file of files) {
      const name = file.replace(".jsx", "");
      imports.push(`import ${name} from "./pages/${domain}/${file.replace(".jsx", "")}";`);
    }
  }
  return imports.join("\n");
}

function patchAppJsx() {
  const appPath = path.join(clientSrc, "App.jsx");
  let content = fs.readFileSync(appPath, "utf8");
  const importBlock = generateAppImports();
  content = content.replace(/import AddEmployee[\s\S]*?import Timesheet from "\.\/pages\/Timesheet";\n/, `${importBlock}\n`);
  fs.writeFileSync(appPath, content);
}

reorganizeServerControllers();
reorganizeServerRoutes();
patchPayrollRoutes();
reorganizeClientPages();
writeRoutesIndex();
writeAppJs();
writeServerJs();
patchSeed();
patchAppJsx();

console.log("Project reorganized successfully.");
