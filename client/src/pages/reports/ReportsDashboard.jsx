import { Building2, CalendarCheck, Download, FileSpreadsheet, ReceiptText, Users } from "lucide-react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";

const ReportsDashboard = () => (
  <SelfServiceTileGrid
    title="Reports Dashboard"
    tiles={[
      { title: "Employee Report", icon: Users, details: ["Status & profile", "Department report"], accent: "text-[#2f8fc7]", to: "/reports/employee-report" },
      { title: "Attendance Report", icon: CalendarCheck, details: ["Daily & monthly", "Late / half-day"], accent: "text-[#2f5597]", to: "/reports/attendance-report" },
      { title: "Leave Report", icon: FileSpreadsheet, details: ["Approved / rejected", "Leave balance"], accent: "text-[#caa642]", to: "/reports/leave-report" },
      { title: "Payroll Report", icon: ReceiptText, details: ["Paid & pending", "Deductions & bonus"], accent: "text-[#c7352d]", to: "/payroll/payroll-report" },
      { title: "Department Wise Report", icon: Building2, details: ["Employees by department", "Payroll by department"], accent: "text-[#63b995]", to: "/reports/department-wise-report" },
      { title: "Export Excel/PDF", icon: Download, details: ["Export Excel", "Export PDF"], accent: "text-[#8d8d8d]", to: "/reports/export-center" }
    ]}
  />
);

export default ReportsDashboard;
