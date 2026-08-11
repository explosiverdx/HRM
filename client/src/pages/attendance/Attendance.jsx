import { BarChart3, CalendarDays, Clock3, LocateFixed, LogIn, MapPinned, Moon, Route, ShieldCheck, UserCheck } from "lucide-react";
import SelfServiceTileGrid from "../../components/SelfServiceTileGrid";

const Attendance = () => (
  <SelfServiceTileGrid
    title="Attendance Dashboard"
    tiles={[
      { title: "Check-in / Check-out", icon: LogIn, details: ["09:30 - 18:00", "GPS check-in enabled"], accent: "text-[#2f8fc7]", to: "/attendance/check-in-check-out" },
      { title: "Break", icon: Clock3, details: ["Start / end break", "Location stamped"], accent: "text-[#2f8fc7]", to: "/attendance/break" },
      { title: "GPS Verified", icon: ShieldCheck, details: ["Permission based", "Attendance validation"], accent: "text-[#63b995]", to: "/attendance/gps-verified" },
      { title: "Office Radius", icon: LocateFixed, details: ["Inside / outside office", "Geofence status"], accent: "text-[#caa642]", to: "/attendance/office-radius" },
      { title: "Live Tracking", icon: MapPinned, details: ["Active while logged in", "Admin / HR visibility"], accent: "text-[#2f5597]", to: "/live-tracking" },
      { title: "Route History", icon: Route, details: ["Today's route", "Distance travelled"], accent: "text-[#8d8d8d]", to: "/attendance/route-history" },
      { title: "Daily Attendance", icon: Clock3, details: ["Today's records", "Status updates"], accent: "text-[#caa642]", to: "/attendance/daily-attendance" },
      { title: "Monthly Attendance", icon: CalendarDays, details: ["Month overview", "Presence summary"], accent: "text-[#2f5597]", to: "/attendance/monthly-attendance" },
      { title: "Late / Half Day", icon: Moon, details: ["Late arrivals", "Half-day entries"], accent: "text-[#8d8d8d]", to: "/attendance/late-half-day" },
      { title: "Present / Absent Report", icon: UserCheck, details: ["Present: 0", "Absent: 0"], accent: "text-[#63b995]", to: "/attendance/present-absent-report" },
      { title: "Attendance Graph", icon: BarChart3, details: ["Weekly trend", "Monthly report"], accent: "text-[#2f8fc7]", to: "/attendance/attendance-graph" }
    ]}
  />
);

export default Attendance;
