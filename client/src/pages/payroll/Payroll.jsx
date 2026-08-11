import { BadgeDollarSign, Download, FileBarChart, Gift, MinusCircle, WalletCards } from "lucide-react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";

const Payroll = () => (
  <SelfServiceTileGrid
    title="Payroll Dashboard"
    tiles={[
      { title: "Salary Structure", icon: WalletCards, details: ["Basic salary", "Allowances & net pay"], accent: "text-[#2f8fc7]", to: "/payroll/salary-structure" },
      { title: "Generate Salary", icon: BadgeDollarSign, details: ["Monthly processing", "Salary records"], accent: "text-[#63b995]", to: "/payroll/generate-salary" },
      { title: "Deductions", icon: MinusCircle, details: ["Tax, leave, advance", "Other deductions"], accent: "text-[#c7352d]", to: "/payroll/deductions" },
      { title: "Bonus / Incentive", icon: Gift, details: ["Bonus & arrears", "Performance payouts"], accent: "text-[#caa642]", to: "/payroll/bonus-incentive" },
      { title: "Payslip Download", icon: Download, details: ["Generated payslips", "Employee records"], accent: "text-[#2f5597]", to: "/payroll/payslip-download" },
      { title: "Payroll Report", icon: FileBarChart, details: ["Pending payouts", "Paid salary history"], accent: "text-[#8d8d8d]", to: "/payroll/payroll-report" }
    ]}
  />
);

export default Payroll;
