import { CalendarClock, FileCheck2, FileText, ListChecks, Megaphone, UserRoundCheck } from "lucide-react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";

const RecruitmentDashboard = () => (
  <SelfServiceTileGrid
    title="Recruitment Dashboard"
    tiles={[
      { title: "Job Post", icon: Megaphone, details: ["Open positions", "Hiring teams"], accent: "text-[#2f8fc7]", to: "/recruitment/job-post" },
      { title: "Candidate List", icon: ListChecks, details: ["Applicant profiles", "Pipeline records"], accent: "text-[#2f5597]", to: "/recruitment/candidate-list" },
      { title: "Interview Schedule", icon: CalendarClock, details: ["Rounds & slots", "Interviewer mapping"], accent: "text-[#caa642]", to: "/recruitment/interview-schedule" },
      { title: "Interview Status", icon: UserRoundCheck, details: ["Shortlisted: 0", "Pending: 0"], accent: "text-[#63b995]", to: "/recruitment/interview-status" },
      { title: "Offer Letter", icon: FileText, details: ["Prepare offer", "Monitor letters"], accent: "text-[#c7352d]", to: "/recruitment/offer-letter" },
      { title: "Hiring Report", icon: FileCheck2, details: ["Jobs & offers", "Hiring progress"], accent: "text-[#8d8d8d]", to: "/recruitment/hiring-report" }
    ]}
  />
);

export default RecruitmentDashboard;
