import {
  BriefcaseBusiness,
  CalendarCheck,
  Clock3,
  DoorOpen,
  FileClock,
  FileText,
  HelpCircle,
  MoreVertical,
  Network,
  ShieldCheck,
  UserRoundCheck,
  Users
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const tiles = [
  {
    title: "Employee Timesheet",
    icon: Clock3,
    details: ["01/12/2025 - 01/25/2025", "Saved"],
    accent: "text-[#caa642]",
    badge: null
  },
  {
    title: "View My HR Information",
    icon: UserRoundCheck,
    accent: "text-[#2f8fc7]"
  },
  {
    title: "Employee Time Requests",
    icon: CalendarCheck,
    details: ["Request Base Schedule", "Absence Requests", "Additional Time Requests"],
    accent: "text-[#2f8fc7]"
  },
  {
    title: "Print SF-50",
    icon: FileText,
    accent: "text-[#8d8d8d]"
  },
  {
    title: "Company Directory",
    icon: Network,
    accent: "text-[#8d8d8d]"
  },
  {
    title: "Benefits Library",
    icon: DoorOpen,
    accent: "text-[#8d8d8d]"
  },
  {
    title: "Help Desk Home",
    icon: HelpCircle,
    accent: "text-[#f28e2b]"
  },
  {
    title: "Approvals",
    icon: ShieldCheck,
    accent: "text-[#63b995]",
    badge: 1
  },
  {
    title: "Life Events",
    icon: Users,
    accent: "text-[#9ecae1]"
  },
  {
    title: "Manage Absences",
    icon: BriefcaseBusiness,
    accent: "text-[#8d8d8d]"
  },
  {
    title: "Employee Reports",
    icon: FileClock,
    accent: "text-[#8d8d8d]"
  },
  {
    title: "My Service Card",
    icon: UserRoundCheck,
    accent: "text-[#2f8fc7]"
  }
  // {
  //   title: "Approvals",
  //   icon: ShieldCheck,
  //   accent: "text-[#63b995]",
  //   badge: 1
  // }
];

const HRDashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#fbfaf7] px-4 py-5">
    <div className="mb-8 flex items-center justify-between bg-[#f2fbf4] px-4 py-3">
      <h2 className="text-lg font-bold text-[#161616]">Employee Self Service</h2>
      <div className="flex items-center gap-3 text-sm font-semibold text-[#393939]">
        <span>1 of 3</span>
        <span>›</span>
        <MoreVertical size={16} />
      </div>
    </div>

      <div className="mx-auto grid max-w-[1180px] gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {tiles.map(({ title, icon: Icon, details = [], accent, badge }, index) => {
        const Card = index === 0 || index === 1 || index === 2 || index === 3 || index === 4 || index === 5 || index === 6 || index === 7 || index === 8 || index === 9 || index === 10 || index === 11 ? "button" : "div";
        const cardRoutes = {
          0: "/timesheet",
          1: "/hr-information",
          2: "/time-requests",
          3: "/sf-50",
          4: "/company-directory",
          5: "/benefits-library",
          6: "/help-desk",
          7: "/hr-dashboard/approvals",
          8: "/hr-dashboard/life-events",
          9: "/hr-dashboard/manage-absences",
          10: "/hr-dashboard/employee-reports",
          11: "/hr-dashboard/my-service-card"
          // 12: "/hr-dashboard/approvals"
        };

        return (
          <Card
            key={`${title}-${index}`}
            onClick={cardRoutes[index] ? () => navigate(cardRoutes[index]) : undefined}
            className="relative flex h-[136px] flex-col items-center justify-start bg-[#f2fbf4] px-4 py-4 text-center transition hover:bg-[#eef8f1]"
          >
            <p className="mb-3 text-sm font-bold text-[#161616]">{title}</p>
            <div className="grid h-14 w-14 place-items-center">
              <Icon size={48} strokeWidth={1.35} className={accent} />
            </div>
            {details.length > 0 && (
              <div className="mt-2 space-y-0.5 text-[11px] font-semibold leading-tight text-[#161616]">
                {details.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            )}
            {badge && <span className="absolute bottom-3 right-3 text-sm font-bold text-[#d71920]">{badge}</span>}
          </Card>
        );
      })}
    </div>
    </div>
  );
};

export default HRDashboard;
