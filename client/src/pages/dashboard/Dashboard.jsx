import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  Bell,
  Bot,
  BriefcaseBusiness,
  Cake,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Circle,
  ClipboardCheck,
  Clock3,
  Columns3,
  Database,
  Download,
  EyeOff,
  FileBarChart,
  FileCheck2,
  FileText,
  Filter,
  GripVertical,
  HardDrive,
  HeartPulse,
  IdCard,
  Landmark,
  Maximize2,
  Minimize2,
  Newspaper,
  Pin,
  PinOff,
  Search,
  Server,
  Settings2,
  ShieldCheck,
  TableProperties,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Wifi
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis
} from "recharts";
import api from "../../services/api";

const primary = "#0F62FE";
const blue = "#2860a8";
const green = "#198038";
const yellow = "#f1c21b";
const orange = "#ff832b";
const red = "#da1e28";
const gray = "#8d8d8d";

const dashboardLinks = [
  { label: "HR", icon: IdCard },
  { label: "Team Dashboard", icon: Users },
  { label: "Payroll", icon: Landmark },
  { label: "Reports", icon: FileBarChart },
  { label: "Recruitment", icon: BriefcaseBusiness },
  { label: "Learning", icon: Award },
  { label: "Performance", icon: Activity },
  { label: "Self Service", icon: UserCheck },
  { label: "Documents", icon: FileCheck2 }
];

const workforceTrend = [
  { month: "Jan", employees: 1180, hires: 48, attrition: 18, attendance: 91 },
  { month: "Feb", employees: 1230, hires: 62, attrition: 23, attendance: 92 },
  { month: "Mar", employees: 1290, hires: 58, attrition: 21, attendance: 93 },
  { month: "Apr", employees: 1360, hires: 70, attrition: 24, attendance: 94 },
  { month: "May", employees: 1418, hires: 55, attrition: 19, attendance: 94.5 },
  { month: "Jun", employees: 1470, hires: 68, attrition: 22, attendance: 94.8 }
];

const departmentRows = [
  { name: "Engineering", employees: 354, active: 328, attrition: "7.2%", attendance: "96.1%", manager: "R. Wilson" },
  { name: "Sales", employees: 248, active: 229, attrition: "9.1%", attendance: "92.4%", manager: "Cara Stevens" },
  { name: "Human Resources", employees: 92, active: 87, attrition: "5.4%", attendance: "97.3%", manager: "Sarah Smith" },
  { name: "Finance", employees: 118, active: 111, attrition: "6.0%", attendance: "95.6%", manager: "M. Johnson" },
  { name: "Support", employees: 214, active: 198, attrition: "8.6%", attendance: "91.8%", manager: "A. Khan" }
];

const hiringPipeline = [
  { stage: "Requisition", value: 36, fill: primary },
  { stage: "Posting", value: 31, fill: "#4589ff" },
  { stage: "Applications", value: 128, fill: "#33b1ff" },
  { stage: "Screening", value: 76, fill: "#1192e8" },
  { stage: "Interview", value: 42, fill: "#0072c3" },
  { stage: "Offer", value: 16, fill: "#00539a" },
  { stage: "Onboarding", value: 9, fill: "#003a6d" }
];

const diversity = [
  { name: "Female", value: 588, color: "#9ecae1" },
  { name: "Male", value: 882, color: blue }
];

const heatmapRows = [
  ["Engineering", 96, 94, 91, 95, 93],
  ["Sales", 92, 89, 94, 91, 88],
  ["HR", 98, 97, 96, 95, 98],
  ["Finance", 95, 96, 94, 93, 95],
  ["Support", 90, 92, 88, 91, 89]
];

const treeData = [
  { name: "Engineering", size: 354, fill: "#0f62fe" },
  { name: "Sales", size: 248, fill: "#24a148" },
  { name: "Support", size: 214, fill: "#8a3ffc" },
  { name: "Finance", size: 118, fill: "#ff832b" },
  { name: "HR", size: 92, fill: "#1192e8" }
];

const approvals = [
  { title: "Leave Requests", count: 18, overdue: 3, owner: "HR Ops" },
  { title: "Expense Claims", count: 9, overdue: 1, owner: "Finance" },
  { title: "Joining Approval", count: 7, overdue: 0, owner: "Talent" },
  { title: "Promotion", count: 4, overdue: 1, owner: "Leadership" },
  { title: "Transfer", count: 5, overdue: 0, owner: "People Ops" },
  { title: "Termination", count: 2, overdue: 1, owner: "Compliance" },
  { title: "Policy Change", count: 6, overdue: 0, owner: "Admin" }
];

const aiInsights = [
  { title: "Attrition Risk", value: "18 employees", detail: "Sales and Support show elevated resignation risk.", tone: orange },
  { title: "Hiring Forecast", value: "+12%", detail: "Engineering demand predicted to increase next month.", tone: primary },
  { title: "Attendance Risk", value: "5 teams", detail: "Late clock-in clusters detected after night shifts.", tone: yellow },
  { title: "Payroll Exceptions", value: "7 cases", detail: "Review variable pay and overtime mismatches.", tone: red },
  { title: "Learning Suggestions", value: "42 plans", detail: "Advanced compliance and analytics training recommended.", tone: green },
  { title: "Promotion Candidates", value: "11 people", detail: "High-performance employees ready for review.", tone: primary }
];

const employeeSpotlight = [
  { label: "Birthday", person: "Ayesha Khan", detail: "Engineering", icon: Cake },
  { label: "Work Anniversary", person: "R. Wilson", detail: "7 years", icon: Award },
  { label: "Top Performer", person: "Sarah Smith", detail: "HR Operations", icon: TrendingUp },
  { label: "New Joiner", person: "Nora Patel", detail: "Product Design", icon: UserPlus },
  { label: "Employee of Month", person: "M. Johnson", detail: "Finance", icon: ShieldCheck }
];

const timeline = [
  { time: "09:30", title: "Payroll Approved", detail: "June payroll batch moved to bank file generation." },
  { time: "10:15", title: "New Employee Joined", detail: "Nora Patel completed onboarding workflow." },
  { time: "11:20", title: "Leave Approved", detail: "Ayesha Khan leave request approved by manager." },
  { time: "12:05", title: "Policy Updated", detail: "Hybrid work policy acknowledged by 86% workforce." }
];

const tableColumns = [
  { key: "name", label: "Department" },
  { key: "employees", label: "Employees" },
  { key: "active", label: "Active" },
  { key: "attendance", label: "Attendance" },
  { key: "attrition", label: "Attrition" },
  { key: "manager", label: "Manager" }
];

const systemHealth = [
  { label: "Storage", value: "72%", status: "Stable", icon: HardDrive },
  { label: "Server Status", value: "Online", status: "Healthy", icon: Server },
  { label: "API Health", value: "99.9%", status: "Operational", icon: Wifi },
  { label: "MongoDB", value: "Connected", status: "Primary", icon: Database },
  { label: "Node Server", value: "Running", status: "v20", icon: Activity },
  { label: "Version", value: "2.4.1", status: "Enterprise", icon: FileText },
  { label: "Build", value: "2026.06", status: "Stable", icon: Settings2 },
  { label: "Users Online", value: "384", status: "Live", icon: Users }
];

const utilityWidgets = [
  { title: "Company News", icon: Newspaper, items: ["Town hall at 4 PM", "Q3 goals published", "New wellness benefit"] },
  { title: "Quick Links", icon: ChevronRight, items: ["Policy library", "Org directory", "Payroll calendar"] },
  { title: "Pending Tasks", icon: ClipboardCheck, items: ["3 offer letters", "6 policy acknowledgements", "9 claim reviews"] },
  { title: "Upcoming Meetings", icon: CalendarCheck, items: ["Leadership sync", "Hiring calibration", "Compliance review"] },
  { title: "Policy Updates", icon: ShieldCheck, items: ["Hybrid work", "Travel claims", "Security training"] },
  { title: "Recent Documents", icon: FileText, items: ["Payroll audit.pdf", "Hiring plan.xlsx", "Leave policy.docx"] },
  { title: "Learning Progress", icon: Award, items: ["78% compliance complete", "42 courses assigned", "11 overdue learners"] }
];

const widgetSeed = [
  "workforce-health",
  "ai-assistant",
  "approvals",
  "org-chart",
  "employee-spotlight",
  "timeline",
  "utility"
];

const statusColor = {
  green,
  yellow,
  orange,
  red
};

const Dashboard = () => {
  const [stats, setStats] = useState({ totalEmployees: 0, totalDepartments: 0, presentToday: 0, leaveRequests: 0, payrollPending: 0 });
  const [widgetOrder, setWidgetOrder] = useState(widgetSeed);
  const [hiddenWidgets, setHiddenWidgets] = useState([]);
  const [largeWidgets, setLargeWidgets] = useState(["approvals"]);
  const [pinnedWidgets, setPinnedWidgets] = useState(["workforce-health"]);
  const [tableSearch, setTableSearch] = useState("");
  const [visibleColumns, setVisibleColumns] = useState(tableColumns.map((column) => column.key));
  const [selectedRows, setSelectedRows] = useState(["Engineering"]);

  useEffect(() => {
    api.get("/employees/stats/dashboard").then(({ data }) => setStats(data.data)).catch(() => {});
  }, []);

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const currentTime = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit"
  });

  const kpis = [
    { label: "Employees", value: stats.totalEmployees || "1,470", trend: "+4%", updated: "Last Month", action: "View Details", icon: Users, tooltip: "Total employees across active departments." },
    { label: "Active Employees", value: "1,233", trend: "+2.6%", updated: "Today", action: "Open Workforce", icon: UserCheck, tooltip: "Employees currently active and available." },
    { label: "Attendance", value: "94.8%", trend: "+1.1%", updated: "Live", action: "Review Time", icon: Clock3, tooltip: "Attendance percentage from time management." },
    { label: "Open Positions", value: "36", trend: "+8", updated: "This Week", action: "View Jobs", icon: BriefcaseBusiness, tooltip: "Open requisitions across recruitment." },
    { label: "Pending Approvals", value: "12", trend: "-3", updated: "15 min ago", action: "Approve Now", icon: ShieldCheck, tooltip: "Approvals pending across HR workflows." },
    { label: "Payroll", value: "$10.4M", trend: "+5.2%", updated: "Today", action: "Run Payroll", icon: Wallet, tooltip: "Projected payroll cost for current cycle." }
  ];

  const todayMetrics = [
    { label: "Employees", value: "1,470", icon: Users },
    { label: "Attendance", value: "94.8%", icon: Clock3 },
    { label: "Open Positions", value: "36", icon: BriefcaseBusiness },
    { label: "Pending Approvals", value: "12", icon: ShieldCheck },
    { label: "Payroll Processing", value: "Today", icon: Wallet }
  ];

  const tableRows = useMemo(() => (
    departmentRows.filter((row) => row.name.toLowerCase().includes(tableSearch.toLowerCase()) || row.manager.toLowerCase().includes(tableSearch.toLowerCase()))
  ), [tableSearch]);

  const toggleHiddenWidget = (id) => {
    setHiddenWidgets((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const moveWidget = (id, direction) => {
    setWidgetOrder((current) => {
      const index = current.indexOf(id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const toggleLargeWidget = (id) => {
    setLargeWidgets((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const togglePinnedWidget = (id) => {
    setPinnedWidgets((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const toggleColumn = (key) => {
    setVisibleColumns((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]);
  };

  const toggleRow = (name) => {
    setSelectedRows((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  };

  const WidgetFrame = ({ id, title, children }) => {
    const isLarge = largeWidgets.includes(id);
    const isPinned = pinnedWidgets.includes(id);

    return (
      <section className={`carbon-panel rounded-lg ${isLarge ? "xl:col-span-2" : ""} ${isPinned ? "border-l-4 border-l-[#0f62fe]" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <GripVertical size={17} className="shrink-0 text-[#8d8d8d]" />
            <h3 className="carbon-title truncate">{title}</h3>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button title="Move widget up" className="grid h-8 w-8 place-items-center rounded border border-[#e0e0e0] text-[#525252]" onClick={() => moveWidget(id, -1)}><ArrowUp size={14} /></button>
            <button title="Move widget down" className="grid h-8 w-8 place-items-center rounded border border-[#e0e0e0] text-[#525252]" onClick={() => moveWidget(id, 1)}><ArrowDown size={14} /></button>
            <button title="Resize widget" className="grid h-8 w-8 place-items-center rounded border border-[#e0e0e0] text-[#525252]" onClick={() => toggleLargeWidget(id)}>{isLarge ? <Minimize2 size={14} /> : <Maximize2 size={14} />}</button>
            <button title="Pin widget" className="grid h-8 w-8 place-items-center rounded border border-[#e0e0e0] text-[#525252]" onClick={() => togglePinnedWidget(id)}>{isPinned ? <PinOff size={14} /> : <Pin size={14} />}</button>
            <button title="Hide widget" className="grid h-8 w-8 place-items-center rounded border border-[#e0e0e0] text-[#525252]" onClick={() => toggleHiddenWidget(id)}><EyeOff size={14} /></button>
          </div>
        </div>
        <div className="mt-4">{children}</div>
      </section>
    );
  };

  const widgetContent = {
    "workforce-health": (
      <WidgetFrame id="workforce-health" title="Workforce Health">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Attendance", tone: "green", value: "Healthy" },
            { label: "Attrition", tone: "yellow", value: "Monitor" },
            { label: "Hiring", tone: "green", value: "On Track" },
            { label: "Payroll", tone: "green", value: "Ready" },
            { label: "Compliance", tone: "orange", value: "Action" }
          ].map((item) => (
            <div key={item.label} className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
              <div className="flex items-center gap-2">
                <Circle size={11} fill={statusColor[item.tone]} className="text-transparent" />
                <p className="text-sm font-bold text-[#161616]">{item.label}</p>
              </div>
              <p className="mt-2 text-xs font-semibold text-[#525252]">{item.value}</p>
            </div>
          ))}
        </div>
      </WidgetFrame>
    ),
    "ai-assistant": (
      <WidgetFrame id="ai-assistant" title="Ask HR AI">
        <div className="grid gap-3 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="rounded-lg border border-[#e0e0e0] bg-[#f4f4f4] p-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded bg-[#0f62fe] text-white"><Bot size={21} /></span>
              <div>
                <p className="text-sm font-bold text-[#161616]">Enterprise HR AI</p>
                <p className="text-xs font-semibold text-[#525252]">Policy, people, payroll, analytics</p>
              </div>
            </div>
            <label className="mt-4 flex h-10 items-center gap-2 rounded border border-[#e0e0e0] bg-white px-3">
              <Search size={16} className="text-[#525252]" />
              <input className="w-full bg-transparent text-sm outline-none placeholder:text-[#8d8d8d]" placeholder="Ask HR AI..." />
            </label>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {["Search policies", "Find employee", "Create report", "Generate payroll", "Summarize attendance"].map((item) => (
              <button key={item} className="flex items-center justify-between rounded border border-[#e0e0e0] bg-white px-3 py-2 text-left text-sm font-bold text-[#0f62fe]">
                {item}
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </div>
      </WidgetFrame>
    ),
    approvals: (
      <WidgetFrame id="approvals" title="Approval Center">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {approvals.map((item) => (
            <div key={item.title} className="rounded border border-[#e0e0e0] bg-white p-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-[#161616]">{item.title}</p>
                  <p className="mt-1 text-xs font-semibold text-[#525252]">{item.owner}</p>
                </div>
                <span className="rounded bg-[#edf5ff] px-2 py-1 text-xs font-bold text-[#0f62fe]">{item.count}</span>
              </div>
              <p className={`mt-4 text-xs font-bold ${item.overdue ? "text-[#da1e28]" : "text-[#198038]"}`}>
                {item.overdue ? `${item.overdue} overdue` : "On time"}
              </p>
            </div>
          ))}
        </div>
      </WidgetFrame>
    ),
    "org-chart": (
      <WidgetFrame id="org-chart" title="Organization Chart Preview">
        <div className="grid gap-2 text-center text-sm font-bold text-[#161616]">
          {["CEO", "HR", "Managers", "Employees"].map((node, index) => (
            <div key={node} className="flex flex-col items-center">
              <div className="w-full max-w-[220px] rounded border border-[#e0e0e0] bg-[#f4f4f4] px-4 py-2">{node}</div>
              {index < 3 && <ChevronRight size={18} className="my-1 rotate-90 text-[#0f62fe]" />}
            </div>
          ))}
        </div>
      </WidgetFrame>
    ),
    "employee-spotlight": (
      <WidgetFrame id="employee-spotlight" title="Employee Spotlight">
        <div className="grid gap-3">
          {employeeSpotlight.map(({ label, person, detail, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3 rounded border border-[#e0e0e0] bg-white p-3">
              <Icon size={18} className="text-[#0f62fe]" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">{label}</p>
                <p className="truncate text-sm font-bold text-[#161616]">{person}</p>
                <p className="text-xs font-semibold text-[#525252]">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </WidgetFrame>
    ),
    timeline: (
      <WidgetFrame id="timeline" title="Activity Timeline">
        <div className="space-y-0">
          {timeline.map((item, index) => (
            <div key={item.time} className="grid grid-cols-[58px_18px_1fr] gap-3">
              <p className="pt-1 text-xs font-bold text-[#525252]">{item.time}</p>
              <div className="flex flex-col items-center">
                <span className="mt-1 h-3 w-3 rounded-full bg-[#0f62fe]" />
                {index < timeline.length - 1 && <span className="h-full min-h-12 w-px bg-[#e0e0e0]" />}
              </div>
              <div className="pb-4">
                <p className="text-sm font-bold text-[#161616]">{item.title}</p>
                <p className="text-xs font-semibold leading-5 text-[#525252]">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </WidgetFrame>
    ),
    utility: (
      <WidgetFrame id="utility" title="Enterprise Workspace">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {utilityWidgets.map(({ title, icon: Icon, items }) => (
            <div key={title} className="rounded border border-[#e0e0e0] bg-white p-3">
              <div className="flex items-center gap-2">
                <Icon size={17} className="text-[#0f62fe]" />
                <p className="text-sm font-bold text-[#161616]">{title}</p>
              </div>
              <div className="mt-3 space-y-1">
                {items.map((item) => <p key={item} className="text-xs font-semibold text-[#525252]">{item}</p>)}
              </div>
            </div>
          ))}
        </div>
      </WidgetFrame>
    )
  };

  return (
    <div className="space-y-5 pb-20 text-[#161616]">
      <section className="rounded-lg border border-[#e0e0e0] bg-white p-4 sm:p-5 lg:p-6">
        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#525252]">{currentDate}</span>
              <span className="rounded border border-[#c6f6d5] bg-[#f0fff4] px-3 py-1 text-xs font-bold text-[#0e6027]">Last Sync: {currentTime}</span>
              <span className="rounded border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-1 text-xs font-bold text-[#393939]">99.9% Uptime</span>
              <span className="rounded border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-1 text-xs font-bold text-[#393939]">JWT Secured</span>
              <span className="rounded border border-[#e0e0e0] bg-[#f4f4f4] px-3 py-1 text-xs font-bold text-[#393939]">Role Based Access</span>
            </div>
            <p className="mt-5 text-sm font-semibold text-[#525252]">Good Morning, System Admin 👋</p>
            <h2 className="mt-2 text-2xl font-bold leading-tight text-[#161616] sm:text-[28px]">AlishbaTech Enterprise HRMS</h2>
            <p className="mt-2 max-w-3xl text-sm font-medium leading-6 text-[#525252]">
              Today's workforce operations overview across people, time, payroll, hiring, and compliance.
            </p>
          </div>

          <div className="rounded-lg border border-[#e0e0e0] bg-[#f4f4f4] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-[#525252]">Today Overview</p>
                <p className="text-sm font-semibold text-[#161616]">Live operational snapshot</p>
              </div>
              <span className="rounded border border-[#e0e0e0] bg-white px-2.5 py-1 text-xs font-bold text-[#0f62fe]">Enterprise</span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {todayMetrics.map(({ label, value, icon: Icon }) => (
                <div key={label} className="min-h-[74px] rounded border border-[#e0e0e0] bg-white p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold leading-6 text-[#161616]">{value}</p>
                      <p className="mt-1 text-xs font-semibold text-[#525252]">{label}</p>
                    </div>
                    <Icon size={18} className="shrink-0 text-[#0f62fe]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Add Employee", icon: UserPlus },
            { label: "Approve Leave", icon: CalendarCheck },
            { label: "Run Payroll", icon: Wallet },
            { label: "Generate Report", icon: FileBarChart }
          ].map(({ label, icon: Icon }) => (
            <button key={label} type="button" className="flex h-10 items-center justify-center gap-2 rounded border border-[#0f62fe] bg-white px-3 text-sm font-bold text-[#0f62fe] hover:bg-[#edf5ff]">
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-6">
        {kpis.map(({ label, value, trend, updated, action, icon: Icon, tooltip }) => (
          <article key={label} title={tooltip} className="carbon-tile rounded-lg">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-bold text-[#525252]">{label}</p>
              <Icon size={19} className="text-[#0f62fe]" />
            </div>
            <p className="mt-3 text-2xl font-bold text-[#161616]">{value}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className={`text-xs font-bold ${trend.startsWith("-") ? "text-[#da1e28]" : "text-[#198038]"}`}>▲ {trend}</span>
              <span className="text-xs font-semibold text-[#525252]">{updated}</span>
            </div>
            <button className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#0f62fe]">
              {action} <ChevronRight size={14} />
            </button>
          </article>
        ))}
      </section>

      <section className="rounded-lg border border-[#e0e0e0] bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="carbon-title">Widget Command Center</h3>
            <p className="mt-1 text-xs font-semibold text-[#525252]">Move, resize, hide, and pin dashboard widgets.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {widgetSeed.map((id) => (
              <button key={id} onClick={() => toggleHiddenWidget(id)} className={`rounded border px-3 py-1.5 text-xs font-bold ${hiddenWidgets.includes(id) ? "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" : "border-[#e0e0e0] text-[#525252]"}`}>
                {hiddenWidgets.includes(id) ? "Show" : "Hide"} {id.replaceAll("-", " ")}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        {widgetOrder.filter((id) => !hiddenWidgets.includes(id)).map((id) => <div key={id} className={largeWidgets.includes(id) ? "xl:col-span-2" : ""}>{widgetContent[id]}</div>)}
      </div>

      <section className="grid gap-5 xl:grid-cols-[1fr_1.1fr_1fr]">
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Dashboards</h3>
          <div className="mt-5 grid grid-cols-3 gap-x-4 gap-y-5">
            {dashboardLinks.map(({ label, icon: Icon }) => (
              <button key={label} className="flex min-h-20 flex-col items-center justify-center gap-2 rounded border border-[#e0e0e0] bg-[#f4f4f4] text-center text-xs font-bold text-[#0f62fe]">
                <Icon size={24} strokeWidth={1.8} />
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Insights</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {aiInsights.map((item) => (
              <div key={item.title} className="rounded border border-[#e0e0e0] bg-white p-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.tone }} />
                  <p className="text-sm font-bold text-[#161616]">{item.title}</p>
                </div>
                <p className="mt-2 text-lg font-bold text-[#0f62fe]">{item.value}</p>
                <p className="mt-1 text-xs font-semibold leading-5 text-[#525252]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Employee Self-Service</h3>
          <div className="mt-4 grid gap-2 text-sm">
            {["Apply Leave", "Download Payslip", "Update Profile", "Expense Claims", "Holiday Calendar"].map((item) => (
              <button key={item} className="flex items-center justify-between rounded border border-[#e0e0e0] bg-[#f4f4f4] px-4 py-3 text-left font-bold text-[#0f62fe]">
                {item}
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Multi-line Workforce Trends</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={workforceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d0d0d0" />
                <XAxis dataKey="month" stroke="#525252" />
                <YAxis stroke="#525252" />
                <Tooltip />
                <Line type="monotone" dataKey="employees" stroke={primary} strokeWidth={3} dot={false} />
                <Line type="monotone" dataKey="hires" stroke={green} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="attrition" stroke={orange} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Gender Diversity</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={diversity} dataKey="value" nameKey="name" innerRadius={62} outerRadius={95}>
                  {diversity.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Hiring Funnel</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <FunnelChart>
                <Tooltip />
                <Funnel dataKey="value" data={hiringPipeline} isAnimationActive>
                  <LabelList position="right" fill="#161616" stroke="none" dataKey="stage" />
                </Funnel>
              </FunnelChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Department Comparison</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d0d0d0" />
                <XAxis dataKey="name" stroke="#525252" />
                <YAxis stroke="#525252" />
                <Tooltip />
                <Bar dataKey="employees" stackId="a" fill={primary} />
                <Bar dataKey="active" stackId="a" fill="#78a9ff" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Attendance Heatmap</h3>
          <div className="mt-4 overflow-x-auto">
            <div className="grid min-w-[520px] grid-cols-[120px_repeat(5,1fr)] gap-1 text-xs font-bold">
              <span className="p-2 text-[#525252]">Department</span>
              {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => <span key={day} className="p-2 text-center text-[#525252]">{day}</span>)}
              {heatmapRows.map(([name, ...values]) => (
                <div key={name} className="contents">
                  <span className="p-2 text-[#161616]">{name}</span>
                  {values.map((value, index) => (
                    <span key={`${name}-${index}`} className="rounded p-2 text-center text-white" style={{ background: value > 95 ? green : value > 91 ? primary : orange }}>{value}%</span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Tree Map</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap data={treeData} dataKey="size" nameKey="name" stroke="#fff" fill={primary} />
            </ResponsiveContainer>
          </div>
        </div>
        <div className="carbon-panel rounded-lg xl:col-span-2">
          <h3 className="carbon-title">Attrition Forecast</h3>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={workforceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d0d0d0" />
                <XAxis dataKey="month" stroke="#525252" />
                <YAxis stroke="#525252" />
                <Tooltip />
                <Area type="monotone" dataKey="attrition" stroke={red} fill="#ffd7d9" />
                <Area type="monotone" dataKey="attendance" stroke={green} fill="#defbe6" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="carbon-panel rounded-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="carbon-title">Department Analytics</h3>
            <p className="mt-1 text-xs font-semibold text-[#525252]">Sticky header, search, filter, export, pagination, column controls, resize handles, and row selection.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="flex h-9 items-center gap-2 rounded border border-[#e0e0e0] bg-white px-3">
              <Search size={15} className="text-[#525252]" />
              <input value={tableSearch} onChange={(event) => setTableSearch(event.target.value)} className="w-36 bg-transparent text-sm outline-none" placeholder="Search" />
            </label>
            <button className="flex h-9 items-center gap-2 rounded border border-[#e0e0e0] px-3 text-xs font-bold text-[#525252]"><Filter size={14} />Filter</button>
            <button className="flex h-9 items-center gap-2 rounded border border-[#e0e0e0] px-3 text-xs font-bold text-[#525252]"><Download size={14} />Export</button>
            <button className="flex h-9 items-center gap-2 rounded border border-[#e0e0e0] px-3 text-xs font-bold text-[#525252]"><Columns3 size={14} />Columns</button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {tableColumns.map((column) => (
            <button key={column.key} onClick={() => toggleColumn(column.key)} className={`rounded border px-2.5 py-1 text-xs font-bold ${visibleColumns.includes(column.key) ? "border-[#0f62fe] bg-[#edf5ff] text-[#0f62fe]" : "border-[#e0e0e0] text-[#525252]"}`}>
              {column.label}
            </button>
          ))}
        </div>
        <div className="mt-4 max-h-[360px] overflow-auto rounded border border-[#e0e0e0]">
          <table className="w-full min-w-[820px] table-fixed text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#f4f4f4] text-xs uppercase text-[#525252]">
              <tr>
                <th className="w-12 px-4 py-3"><TableProperties size={15} /></th>
                {tableColumns.filter((column) => visibleColumns.includes(column.key)).map((column) => (
                  <th key={column.key} className="resize-x overflow-auto border-l border-[#e0e0e0] px-4 py-3">{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0e0e0]">
              {tableRows.map((row) => (
                <tr key={row.name} className={selectedRows.includes(row.name) ? "bg-[#edf5ff]" : "bg-white"}>
                  <td className="px-4 py-3">
                    <input type="checkbox" checked={selectedRows.includes(row.name)} onChange={() => toggleRow(row.name)} />
                  </td>
                  {tableColumns.filter((column) => visibleColumns.includes(column.key)).map((column) => (
                    <td key={column.key} className="border-l border-[#e0e0e0] px-4 py-3 font-semibold text-[#393939]">{row[column.key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#525252]">
          <span>{selectedRows.length} selected</span>
          <div className="flex items-center gap-2">
            <button className="rounded border border-[#e0e0e0] px-3 py-1.5">Previous</button>
            <span className="rounded bg-[#0f62fe] px-3 py-1.5 text-white">1</span>
            <button className="rounded border border-[#e0e0e0] px-3 py-1.5">Next</button>
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-3">
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Recruitment Workflow</h3>
          <div className="mt-5 space-y-2">
            {["Job Requisition", "Job Posting", "Applications", "Resume Screening", "Interview", "Technical Round", "HR Round", "Offer Letter", "Background Verification", "Joining", "Onboarding"].map((step, index) => (
              <div key={step} className="flex items-center gap-3 text-sm font-semibold text-[#393939]">
                <span className="grid h-6 w-6 place-items-center rounded bg-[#0f62fe] text-xs font-bold text-white">{index + 1}</span>
                {step}
              </div>
            ))}
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Performance Overview</h3>
          <div className="mt-5 grid gap-3">
            {["OKRs", "Quarterly Review", "360 Feedback", "Promotion Suggestions"].map((item) => (
              <div key={item} className="flex items-center justify-between rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
                <span className="font-bold text-[#161616]">{item}</span>
                <span className="text-sm font-bold text-[#0f62fe]">View</span>
              </div>
            ))}
          </div>
        </div>
        <div className="carbon-panel rounded-lg">
          <h3 className="carbon-title">Employee Status</h3>
          <div className="mt-4 space-y-3">
            {[
              { name: "R. Wilson", department: "Engineering", status: "Active", performance: "Exceeds" },
              { name: "Sarah Smith", department: "HR", status: "Active", performance: "Meets" },
              { name: "M. Johnson", department: "Finance", status: "On Leave", performance: "Meets" },
              { name: "Cara Stevens", department: "Sales", status: "Active", performance: "Review" }
            ].map((row) => (
              <div key={row.name} className="rounded border border-[#e0e0e0] p-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[#161616]">{row.name}</p>
                  <span className="text-xs font-bold text-[#0f62fe]">{row.status}</span>
                </div>
                <p className="text-xs font-semibold text-[#525252]">{row.department} - {row.performance}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="rounded-lg border border-[#e0e0e0] bg-white p-4">
        <h3 className="carbon-title">System Health</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
          {systemHealth.map(({ label, value, status, icon: Icon }) => (
            <div key={label} className="rounded border border-[#e0e0e0] bg-[#f4f4f4] p-3">
              <Icon size={17} className="text-[#0f62fe]" />
              <p className="mt-3 text-xs font-bold text-[#525252]">{label}</p>
              <p className="mt-1 text-sm font-bold text-[#161616]">{value}</p>
              <p className="mt-1 text-[11px] font-semibold text-[#198038]">{status}</p>
            </div>
          ))}
        </div>
      </footer>

    </div>
  );
};

export default Dashboard;
