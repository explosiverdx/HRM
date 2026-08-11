import { BellRing, Building, GitBranch, History, ShieldCheck } from "lucide-react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";

const SettingsDashboard = () => (
  <SelfServiceTileGrid
    title="Settings Dashboard"
    tiles={[
      { title: "Role & Permission", icon: ShieldCheck, details: ["Admin, HR, employee", "Access controls"], accent: "text-[#2f8fc7]", to: "/settings/role-permission" },
      { title: "Company Profile", icon: Building, details: ["Company details", "Logo & contact"], accent: "text-[#2f5597]", to: "/settings/company-profile" },
      { title: "Branch Settings", icon: GitBranch, details: ["Branch locations", "Work sites"], accent: "text-[#63b995]", to: "/settings/branch-settings" },
      { title: "Notification Settings", icon: BellRing, details: ["Leave alerts", "Payroll alerts"], accent: "text-[#caa642]", to: "/settings/notification-settings" },
      { title: "Audit Logs", icon: History, details: ["Login history", "Admin actions"], accent: "text-[#8d8d8d]", to: "/settings/audit-logs" }
    ]}
  />
);

export default SettingsDashboard;
