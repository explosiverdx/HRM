import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import Login from "./pages/auth/Login";
import Dashboard from "./pages/dashboard/Dashboard";
import HRDashboard from "./pages/dashboard/HRDashboard";
import Employees from "./pages/core/Employees";
import AddEmployee from "./pages/core/AddEmployee";
import MyProfile from "./pages/core/MyProfile";
import CompanyDirectory from "./pages/core/CompanyDirectory";
import EmployeeNotifications from "./pages/core/EmployeeNotifications";
import Departments from "./pages/core/Departments";
import Attendance from "./pages/attendance/Attendance";
import CheckInCheckOut from "./pages/attendance/CheckInCheckOut";
import BreakManagement from "./pages/attendance/BreakManagement";
import GPSVerified from "./pages/attendance/GPSVerified";
import OfficeRadius from "./pages/attendance/OfficeRadius";
import RouteHistory from "./pages/attendance/RouteHistory";
import DailyAttendance from "./pages/attendance/DailyAttendance";
import MonthlyAttendance from "./pages/attendance/MonthlyAttendance";
import LateHalfDay from "./pages/attendance/LateHalfDay";
import PresentAbsentReport from "./pages/attendance/PresentAbsentReport";
import AttendanceGraph from "./pages/attendance/AttendanceGraph";
import LiveTracking from "./pages/attendance/LiveTracking";
import MyAttendance from "./pages/attendance/MyAttendance";
import ApplyLeave from "./pages/leave/ApplyLeave";
import LeaveStatus from "./pages/leave/LeaveStatus";
import Leaves from "./pages/leave/Leaves";
import ManageAbsences from "./pages/leave/ManageAbsences";
import Payroll from "./pages/payroll/Payroll";
import GenerateSalary from "./pages/payroll/GenerateSalary";
import SalaryStructure from "./pages/payroll/SalaryStructure";
import PayrollDeductions from "./pages/payroll/PayrollDeductions";
import BonusIncentive from "./pages/payroll/BonusIncentive";
import PayslipDownload from "./pages/payroll/PayslipDownload";
import PayrollReport from "./pages/payroll/PayrollReport";
import SalarySlip from "./pages/payroll/SalarySlip";
import RecruitmentDashboard from "./pages/recruitment/RecruitmentDashboard";
import JobPost from "./pages/recruitment/JobPost";
import CandidateList from "./pages/recruitment/CandidateList";
import InterviewSchedule from "./pages/recruitment/InterviewSchedule";
import InterviewStatus from "./pages/recruitment/InterviewStatus";
import OfferLetter from "./pages/recruitment/OfferLetter";
import HiringReport from "./pages/recruitment/HiringReport";
import PerformanceDashboard from "./pages/performance/PerformanceDashboard";
import EmployeePerformance from "./pages/performance/EmployeePerformance";
import KPITracking from "./pages/performance/KPITracking";
import ManagerFeedback from "./pages/performance/ManagerFeedback";
import ReviewRating from "./pages/performance/ReviewRating";
import AppraisalReport from "./pages/performance/AppraisalReport";
import ReportsDashboard from "./pages/reports/ReportsDashboard";
import EmployeeReport from "./pages/reports/EmployeeReport";
import AttendanceReport from "./pages/reports/AttendanceReport";
import LeaveReport from "./pages/reports/LeaveReport";
import DepartmentWiseReport from "./pages/reports/DepartmentWiseReport";
import ExportCenter from "./pages/reports/ExportCenter";
import EmployeeReportsDashboard from "./pages/reports/EmployeeReportsDashboard";
import SettingsDashboard from "./pages/settings/SettingsDashboard";
import RolePermission from "./pages/settings/RolePermission";
import CompanyProfile from "./pages/settings/CompanyProfile";
import BranchSettings from "./pages/settings/BranchSettings";
import NotificationSettings from "./pages/settings/NotificationSettings";
import AuditLogs from "./pages/settings/AuditLogs";
import ConfigureHomepage from "./pages/settings/ConfigureHomepage";
import ApprovalsDashboard from "./pages/ess/ApprovalsDashboard";
import LifeEventsDashboard from "./pages/ess/LifeEventsDashboard";
import HelpDeskHome from "./pages/ess/HelpDeskHome";
import HelpCenter from "./pages/ess/HelpCenter";
import Inbox from "./pages/ess/Inbox";
import Chat from "./pages/ess/Chat";
import Timesheet from "./pages/ess/Timesheet";
import TimeRequests from "./pages/ess/TimeRequests";
import HRInformation from "./pages/ess/HRInformation";
import BenefitsLibrary from "./pages/ess/BenefitsLibrary";
import SF50Document from "./pages/ess/SF50Document";
import MyServiceCard from "./pages/ess/MyServiceCard";
import { useAuth } from "./context/AuthContext";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const GuestRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/" replace /> : children;
};

const RoleRoute = ({ roles, children }) => {
  const { user } = useAuth();
  return roles.includes(user?.role) ? children : <Navigate to="/" replace />;
};

const App = () => (
  <Routes>
    <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
    <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
      <Route index element={<Dashboard />} />
      <Route path="hr-dashboard" element={<HRDashboard />} />
      <Route path="hr-dashboard/approvals" element={<ApprovalsDashboard />} />
      <Route path="hr-dashboard/employee-reports" element={<EmployeeReportsDashboard />} />
      <Route path="hr-dashboard/life-events" element={<LifeEventsDashboard />} />
      <Route path="hr-dashboard/manage-absences" element={<ManageAbsences />} />
      <Route path="hr-dashboard/my-service-card" element={<MyServiceCard />} />
      <Route path="help-desk" element={<HelpDeskHome />} />
      <Route path="help" element={<HelpCenter />} />
      <Route path="hr-information" element={<HRInformation />} />
      <Route path="inbox" element={<Inbox />} />
      <Route path="chat" element={<Chat />} />
      <Route path="employees" element={<Employees />} />
      <Route path="employees/add" element={<AddEmployee />} />
      <Route path="employees/apply-leave" element={<ApplyLeave />} />
      <Route path="employees/leave-status" element={<LeaveStatus />} />
      <Route path="employees/my-attendance" element={<MyAttendance />} />
      <Route path="employees/my-profile" element={<MyProfile />} />
      <Route path="employees/notifications" element={<EmployeeNotifications />} />
      <Route path="employees/salary-slip" element={<SalarySlip />} />
      <Route path="departments" element={<Departments />} />
      <Route path="attendance" element={<Attendance />} />
      <Route path="attendance/attendance-graph" element={<AttendanceGraph />} />
      <Route path="attendance/break" element={<BreakManagement />} />
      <Route path="attendance/check-in-check-out" element={<CheckInCheckOut />} />
      <Route path="attendance/daily-attendance" element={<DailyAttendance />} />
      <Route path="attendance/gps-verified" element={<GPSVerified />} />
      <Route path="attendance/late-half-day" element={<LateHalfDay />} />
      <Route path="attendance/monthly-attendance" element={<MonthlyAttendance />} />
      <Route path="attendance/office-radius" element={<OfficeRadius />} />
      <Route path="attendance/present-absent-report" element={<PresentAbsentReport />} />
      <Route path="attendance/route-history" element={<RouteHistory />} />
      <Route path="live-tracking" element={<RoleRoute roles={["admin", "hr"]}><LiveTracking /></RoleRoute>} />
      <Route path="timesheet" element={<Timesheet />} />
      <Route path="time-requests" element={<TimeRequests />} />
      <Route path="sf-50" element={<SF50Document />} />
      <Route path="company-directory" element={<CompanyDirectory />} />
      <Route path="benefits-library" element={<BenefitsLibrary />} />
      <Route path="leaves" element={<Leaves />} />
      <Route path="payroll" element={<Payroll />} />
      <Route path="payroll/bonus-incentive" element={<BonusIncentive />} />
      <Route path="payroll/deductions" element={<PayrollDeductions />} />
      <Route path="payroll/generate-salary" element={<GenerateSalary />} />
      <Route path="payroll/payslip-download" element={<PayslipDownload />} />
      <Route path="payroll/payroll-report" element={<PayrollReport />} />
      <Route path="payroll/salary-structure" element={<SalaryStructure />} />
      <Route path="recruitment" element={<RecruitmentDashboard />} />
      <Route path="recruitment/candidate-list" element={<CandidateList />} />
      <Route path="recruitment/interview-schedule" element={<InterviewSchedule />} />
      <Route path="recruitment/interview-status" element={<InterviewStatus />} />
      <Route path="recruitment/offer-letter" element={<OfferLetter />} />
      <Route path="recruitment/hiring-report" element={<HiringReport />} />
      <Route path="recruitment/job-post" element={<JobPost />} />
      <Route path="performance" element={<PerformanceDashboard />} />
      <Route path="performance/employee-performance" element={<EmployeePerformance />} />
      <Route path="performance/kpi-tracking" element={<KPITracking />} />
      <Route path="performance/manager-feedback" element={<ManagerFeedback />} />
      <Route path="performance/review-rating" element={<ReviewRating />} />
      <Route path="performance/appraisal-report" element={<AppraisalReport />} />
      <Route path="reports" element={<ReportsDashboard />} />
      <Route path="reports/attendance-report" element={<AttendanceReport />} />
      <Route path="reports/employee-report" element={<EmployeeReport />} />
      <Route path="reports/leave-report" element={<LeaveReport />} />
      <Route path="reports/department-wise-report" element={<DepartmentWiseReport />} />
      <Route path="reports/export-center" element={<ExportCenter />} />
      <Route path="settings" element={<SettingsDashboard />} />
      <Route path="settings/audit-logs" element={<AuditLogs />} />
      <Route path="settings/branch-settings" element={<BranchSettings />} />
      <Route path="settings/company-profile" element={<CompanyProfile />} />
      <Route path="settings/configure-homepage" element={<ConfigureHomepage />} />
      <Route path="settings/notification-settings" element={<NotificationSettings />} />
      <Route path="settings/role-permission" element={<RolePermission />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
