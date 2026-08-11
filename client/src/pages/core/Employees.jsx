import { Bell, CalendarCheck, FileText, IdCard, UserCircle, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";
import api from "../../services/api";

const Employees = () => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api.get("/notifications/my/unread-count")
      .then((response) => setUnreadCount(response.data.data.count || 0))
      .catch(() => setUnreadCount(0));
  }, []);

  return (
    <SelfServiceTileGrid
      title="Employee Dashboard"
      tiles={[
        { title: "My Profile", icon: UserCircle, details: ["Personal details", "Department & designation"], accent: "text-[#2f8fc7]", to: "/employees/my-profile" },
        { title: "My Attendance", icon: CalendarCheck, details: ["Daily records", "Monthly summary"], accent: "text-[#2f5597]", to: "/employees/my-attendance" },
        { title: "Apply Leave", icon: FileText, details: ["Casual, sick, earned", "Unpaid leave"], accent: "text-[#caa642]", to: "/employees/apply-leave" },
        { title: "Leave Status", icon: IdCard, details: ["Pending approvals", "Leave balance"], accent: "text-[#63b995]", to: "/employees/leave-status" },
        { title: "Salary Slip", icon: WalletCards, details: ["Salary details", "Deductions & bonus"], accent: "text-[#2f8fc7]", to: "/employees/salary-slip" },
        { title: "Notifications", icon: Bell, details: [unreadCount ? `${unreadCount} unread notifications` : "No new notifications"], accent: "text-[#8d8d8d]", badge: unreadCount || undefined, to: "/employees/notifications" }
      ]}
    />
  );
};

export default Employees;
