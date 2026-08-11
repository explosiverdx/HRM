import { ClipboardCheck, FileBarChart2, MessageSquareText, Star, Target } from "lucide-react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";

const PerformanceDashboard = () => (
  <SelfServiceTileGrid
    title="Performance Dashboard"
    tiles={[
      { title: "Employee Performance", icon: ClipboardCheck, details: ["Progress & goals", "Achievements"], accent: "text-[#2f8fc7]", to: "/performance/employee-performance" },
      { title: "KPI Tracking", icon: Target, details: ["Goal completion", "Productivity"], accent: "text-[#2f5597]", to: "/performance/kpi-tracking" },
      { title: "Manager Feedback", icon: MessageSquareText, details: ["Manager notes", "Improvement inputs"], accent: "text-[#63b995]", to: "/performance/manager-feedback" },
      { title: "Review / Rating", icon: Star, details: ["Average rating", "Review cycles"], accent: "text-[#caa642]", to: "/performance/review-rating" },
      { title: "Appraisal Report", icon: FileBarChart2, details: ["No report generated", "View report"], accent: "text-[#8d8d8d]", to: "/performance/appraisal-report" }
    ]}
  />
);

export default PerformanceDashboard;
