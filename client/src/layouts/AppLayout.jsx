import {
  Archive,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileBarChart,
  Gauge,
  GitBranch,
  Headphones,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  PanelLeft,
  PanelTop,
  Plus,
  Reply,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Ticket,
  TrendingUp,
  Trash2,
  Type,
  UserCircle2,
  UserRoundCheck,
  Users,
  Wallet,
  Wand2,
  X
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import AIAssistantDrawer from "../components/AIAssistantDrawer";
import AlishbaLogoMark from "../components/AlishbaLogoMark";
import ChatPanel from "../components/ChatPanel";
import { useAuth } from "../context/AuthContext";
import { useLiveLocationTracking } from "../hooks/useLiveLocationTracking";
import api from "../services/api";

const sections = [
  {
    title: "MAIN",
    links: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard },
      { to: "/hr-dashboard", label: "HR Dashboard", icon: BarChart3 }
    ]
  },
  {
    title: "WORKFORCE",
    links: [
      { to: "/employees", label: "Employees", icon: Users, badge: 12 },
      { to: "/departments", label: "Departments", icon: Building2 },
      { to: "/hr-dashboard", label: "Organization Chart", icon: GitBranch },
      { to: "/employees", label: "Employee Directory", icon: UserRoundCheck }
    ]
  },
  {
    title: "TIME MANAGEMENT",
    links: [
      { to: "/attendance", label: "Attendance", icon: Clock3 },
      { to: "/live-tracking", label: "Live Tracking", icon: MapPin },
      { to: "/attendance", label: "Shift Management", icon: Gauge },
      { to: "/leaves", label: "Leave Management", icon: CalendarCheck, badge: 3 },
      { to: "/leaves", label: "Holiday Calendar", icon: CalendarCheck }
    ]
  },
  {
    title: "PAYROLL",
    links: [
      { to: "/payroll", label: "Payroll", icon: Wallet },
      { to: "/payroll", label: "Salary Structure", icon: FileBarChart },
      { to: "/payroll", label: "Payslips", icon: FileBarChart },
      { to: "/payroll", label: "Reimbursements", icon: Wallet }
    ]
  },
  {
    title: "RECRUITMENT",
    links: [
      { to: "/recruitment", label: "Job Openings", icon: BriefcaseBusiness, badge: 5 },
      { to: "/recruitment", label: "Candidates", icon: Users },
      { to: "/recruitment", label: "Interviews", icon: CalendarCheck },
      { to: "/recruitment", label: "Onboarding", icon: UserRoundCheck }
    ]
  },
  {
    title: "PERFORMANCE",
    links: [
      { to: "/performance", label: "Goals & OKRs", icon: TrendingUp },
      { to: "/performance", label: "Performance Reviews", icon: BarChart3 },
      { to: "/performance", label: "Feedback", icon: Mail }
    ]
  },
  {
    title: "REPORTS",
    links: [
      { to: "/reports", label: "Reports", icon: FileBarChart },
      { to: "/reports", label: "Analytics", icon: BarChart3 },
      { to: "/reports", label: "Audit Logs", icon: ShieldCheck }
    ]
  },
  {
    title: "ADMINISTRATION",
    links: [
      { to: "/settings", label: "Roles & Permissions", icon: ShieldCheck },
      { to: "/settings", label: "Settings", icon: Settings }
    ]
  }
];

const defaultCustomizer = {
  mode: "light",
  sidebarType: "default",
  layoutStyle: "solid",
  glassBackground: "blue",
  sidebarColor: "dark",
  primaryColor: "blue",
  radius: 4,
  font: "Inter",
  shadow: "light",
  animations: "enable",
  density: "comfortable"
};

const customizerCards = {
  mode: [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon }
  ],
  sidebarType: [
    { value: "default", label: "Default", icon: PanelLeft },
    { value: "minimal", label: "Minimal", icon: SlidersHorizontal },
    { value: "horizontal", label: "Horizontal", icon: PanelTop }
  ],
  layoutStyle: [{ value: "solid", label: "Solid", icon: Layers }],
  sidebarColor: [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon }
  ],
  shadow: [
    { value: "light", label: "Light", icon: Sparkles },
    { value: "medium", label: "Medium", icon: Sparkles },
    { value: "strong", label: "Strong", icon: Sparkles }
  ],
  animations: [
    { value: "enable", label: "Enable", icon: Sparkles },
    { value: "disable", label: "Disable", icon: Sparkles }
  ],
  density: [
    { value: "compact", label: "Compact", icon: Gauge },
    { value: "comfortable", label: "Comfortable", icon: Gauge },
    { value: "spacious", label: "Spacious", icon: Gauge }
  ]
};

const gradientDots = [
  { value: "blue", className: "from-blue-300 to-blue-500" },
  { value: "purple", className: "from-violet-300 to-purple-500" },
  { value: "orange", className: "from-orange-200 to-orange-400" },
  { value: "green", className: "from-emerald-200 to-emerald-500" },
  { value: "pink", className: "from-pink-200 to-rose-400" },
  { value: "cyan", className: "from-cyan-200 to-cyan-500" },
  { value: "yellow", className: "from-yellow-200 to-lime-400" }
];

const primaryDots = [
  { value: "blue", color: "#2563EB" },
  { value: "indigo", color: "#4F46E5" },
  { value: "purple", color: "#9333EA" },
  { value: "green", color: "#16A34A" },
  { value: "emerald", color: "#059669" },
  { value: "orange", color: "#F97316" },
  { value: "red", color: "#EF4444" },
  { value: "pink", color: "#EC4899" },
  { value: "teal", color: "#0D9488" },
  { value: "cyan", color: "#06B6D4" },
  { value: "gray", color: "#6B7280" }
];

const fontOptions = ["Inter", "Plus Jakarta Sans", "Poppins", "Manrope", "Roboto"];

const defaultThemePreference = {
  mode: "light",
  accentColor: "blue",
  layoutMode: "comfortable",
  layoutWidth: "full",
  fontSize: "medium"
};

const themeStorageKey = "hrms-theme-preference";

const themeAccentOptions = [
  { value: "blue", label: "Blue", color: "#0f62fe" },
  { value: "green", label: "Green", color: "#16a34a" },
  { value: "purple", label: "Purple", color: "#9333ea" },
  { value: "orange", label: "Orange", color: "#f97316" },
  { value: "red", label: "Red", color: "#ef4444" },
  { value: "teal", label: "Teal", color: "#0d9488" },
  { value: "cyan", label: "Cyan", color: "#06b6d4" }
];

const themeFontSizes = {
  small: "14px",
  medium: "15px",
  large: "16px"
};

const getSystemThemeMode = () => {
  if (typeof window === "undefined") return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
};

const normalizeThemePreference = (preference = {}) => ({
  ...defaultThemePreference,
  mode: ["light", "dark", "system"].includes(preference.mode) ? preference.mode : defaultThemePreference.mode,
  accentColor: themeAccentOptions.some((item) => item.value === preference.accentColor) ? preference.accentColor : defaultThemePreference.accentColor,
  layoutMode: ["compact", "comfortable"].includes(preference.layoutMode) ? preference.layoutMode : defaultThemePreference.layoutMode,
  layoutWidth: ["full", "boxed"].includes(preference.layoutWidth) ? preference.layoutWidth : defaultThemePreference.layoutWidth,
  fontSize: ["small", "medium", "large"].includes(preference.fontSize) ? preference.fontSize : defaultThemePreference.fontSize
});

const AppLayout = () => {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [headerNotifications, setHeaderNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationToast, setNotificationToast] = useState(null);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [inboxError, setInboxError] = useState("");
  const [headerInbox, setHeaderInbox] = useState([]);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(0);
  const [inboxToast, setInboxToast] = useState(null);
  const [inboxReply, setInboxReply] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpSearch, setHelpSearch] = useState("");
  const [helpArticles, setHelpArticles] = useState([]);
  const [helpLoading, setHelpLoading] = useState(false);
  const [helpError, setHelpError] = useState("");
  const [helpToast, setHelpToast] = useState(null);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [themeOpen, setThemeOpen] = useState(false);
  const [themeLoading, setThemeLoading] = useState(false);
  const [themeError, setThemeError] = useState("");
  const [themeToast, setThemeToast] = useState(null);
  const [savedThemePreference, setSavedThemePreference] = useState(() => {
    try {
      const saved = localStorage.getItem(themeStorageKey);
      return saved ? normalizeThemePreference(JSON.parse(saved)) : defaultThemePreference;
    } catch {
      return defaultThemePreference;
    }
  });
  const [themeDraft, setThemeDraft] = useState(() => {
    try {
      const saved = localStorage.getItem(themeStorageKey);
      return saved ? normalizeThemePreference(JSON.parse(saved)) : defaultThemePreference;
    } catch {
      return defaultThemePreference;
    }
  });
  const [customizer, setCustomizer] = useState(() => {
    try {
      const saved = localStorage.getItem("alishbatech-template-customizer");
      return saved ? { ...defaultCustomizer, ...JSON.parse(saved) } : defaultCustomizer;
    } catch {
      return defaultCustomizer;
    }
  });
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const permissionWarning = useLiveLocationTracking(user);

  const isAuthError = (err) => /invalid|expired|token|unauthorized/i.test(err?.message || "");

  const handleHeaderAuthError = (err) => {
    if (!isAuthError(err)) return false;
    setNotificationOpen(false);
    setInboxOpen(false);
    setHelpOpen(false);
    setThemeOpen(false);
    setChatOpen(false);
    setHeaderNotifications([]);
    setHeaderInbox([]);
    setUnreadCount(0);
    setInboxUnreadCount(0);
    setChatUnreadCount(0);
    logout();
    navigate("/login");
    return true;
  };

  useEffect(() => {
    localStorage.setItem("alishbatech-template-customizer", JSON.stringify(customizer));
  }, [customizer]);

  useEffect(() => {
    applyThemePreference(savedThemePreference);
  }, []);

  const notifyHeader = (message, type = "success") => {
    setNotificationToast({ message, type });
    window.setTimeout(() => setNotificationToast(null), 2200);
  };

  const notifyInbox = (message, type = "success") => {
    setInboxToast({ message, type });
    window.setTimeout(() => setInboxToast(null), 2200);
  };

  const notifyHelp = (message, type = "success") => {
    setHelpToast({ message, type });
    window.setTimeout(() => setHelpToast(null), 2200);
  };

  const notifyTheme = (message, type = "success") => {
    setThemeToast({ message, type });
    window.setTimeout(() => setThemeToast(null), 2200);
  };

  const loadHeaderNotifications = async () => {
    setNotificationLoading(true);
    setNotificationError("");
    try {
      const [listRes, countRes] = await Promise.all([
        api.get("/notifications/my?limit=5"),
        api.get("/notifications/my/unread-count"),
      ]);
      setHeaderNotifications(listRes.data.data.rows || []);
      setUnreadCount(countRes.data.data.count || 0);
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      setNotificationError(err.message);
    } finally {
      setNotificationLoading(false);
    }
  };

  const loadHeaderInbox = async () => {
    setInboxLoading(true);
    setInboxError("");
    try {
      const [listRes, countRes] = await Promise.all([
        api.get("/inbox/my?limit=5"),
        api.get("/inbox/my/unread-count"),
      ]);
      setHeaderInbox(listRes.data.data.rows || []);
      setInboxUnreadCount(countRes.data.data.count || 0);
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      setInboxError(err.message);
    } finally {
      setInboxLoading(false);
    }
  };

  const loadHeaderChat = async () => {
    try {
      const res = await api.get("/chat/conversations");
      const rows = res.data.data.rows || [];
      setChatUnreadCount(rows.reduce((sum, item) => sum + Number(item.unreadCount || 0), 0));
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      setChatUnreadCount(0);
    }
  };

  const loadHeaderHelp = async (search = "") => {
    setHelpLoading(true);
    setHelpError("");
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : "";
      const res = await api.get(`/help/articles${query}`);
      setHelpArticles((res.data.data || []).slice(0, 6));
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      setHelpError(err.message);
    } finally {
      setHelpLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadHeaderNotifications();
      loadHeaderInbox();
      loadHeaderChat();
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const updateCustomizer = (key, value) => {
    setCustomizer((current) => ({ ...current, [key]: value }));
  };

  const applyThemePreference = (preference) => {
    const next = normalizeThemePreference(preference);
    const mode = next.mode === "system" ? getSystemThemeMode() : next.mode;
    setCustomizer((current) => ({
      ...current,
      mode,
      primaryColor: next.accentColor,
      density: next.layoutMode,
    }));
    setSavedThemePreference(next);
    setThemeDraft(next);
    localStorage.setItem(themeStorageKey, JSON.stringify(next));
  };

  const loadThemePreference = async () => {
    setThemeLoading(true);
    setThemeError("");
    try {
      const res = await api.get("/settings/theme");
      let localPreference = null;
      try {
        const stored = localStorage.getItem(themeStorageKey);
        localPreference = stored ? normalizeThemePreference(JSON.parse(stored)) : null;
      } catch {
        localPreference = null;
      }
      const serverPreference = normalizeThemePreference(res.data.data || defaultThemePreference);
      const serverIsDefault = JSON.stringify(serverPreference) === JSON.stringify(defaultThemePreference);
      applyThemePreference(localPreference && serverIsDefault ? localPreference : serverPreference);
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      setThemeError(err.message);
    } finally {
      setThemeLoading(false);
    }
  };

  const openTheme = () => {
    setNotificationOpen(false);
    setInboxOpen(false);
    setHelpOpen(false);
    setChatOpen(false);
    setInboxReply(null);
    setThemeOpen((value) => {
      const next = !value;
      if (next) loadThemePreference();
      return next;
    });
  };

  const updateThemeDraft = (key, value) => {
    setThemeDraft((current) => normalizeThemePreference({ ...current, [key]: value }));
  };

  const applyThemeDraft = () => {
    applyThemePreference(themeDraft);
    notifyTheme("Theme applied");
  };

  const saveThemePreference = async () => {
    setThemeLoading(true);
    setThemeError("");
    try {
      const preference = normalizeThemePreference(themeDraft);
      applyThemePreference(preference);
      const res = await api.put("/settings/theme", preference);
      applyThemePreference(res.data.data || preference);
      notifyTheme("Theme preference saved");
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      setThemeError(err.message);
      notifyTheme(err.message, "error");
    } finally {
      setThemeLoading(false);
    }
  };

  const resetThemePreference = async () => {
    setThemeLoading(true);
    setThemeError("");
    try {
      applyThemePreference(defaultThemePreference);
      const res = await api.post("/settings/theme/reset");
      applyThemePreference(res.data.data || defaultThemePreference);
      notifyTheme("Theme reset to default");
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      applyThemePreference(defaultThemePreference);
      setThemeError(err.message);
      notifyTheme(err.message, "error");
    } finally {
      setThemeLoading(false);
    }
  };

  const cancelThemePanel = () => {
    setThemeDraft(savedThemePreference);
    setThemeOpen(false);
    setThemeError("");
  };

  const openNotifications = () => {
    setInboxOpen(false);
    setHelpOpen(false);
    setThemeOpen(false);
    setChatOpen(false);
    setNotificationOpen((value) => {
      const next = !value;
      if (next) loadHeaderNotifications();
      return next;
    });
  };

  const markNotificationRead = async (id) => {
    try {
      await api.post(`/notifications/${id}/read`);
      notifyHeader("Notification marked as read");
      loadHeaderNotifications();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyHeader(err.message, "error");
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.post("/notifications/mark-all-read");
      notifyHeader("All notifications marked as read");
      loadHeaderNotifications();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyHeader(err.message, "error");
    }
  };

  const deleteHeaderNotification = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      notifyHeader("Notification deleted");
      loadHeaderNotifications();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyHeader(err.message, "error");
    }
  };

  const viewHeaderNotification = async (item) => {
    try {
      if (item.status !== "Read") {
        setUnreadCount((count) => Math.max(0, count - 1));
        setHeaderNotifications((rows) => rows.map((row) => row.id === item.id ? { ...row, status: "Read" } : row));
        await api.post(`/notifications/${item.id}/read`);
      }
      setNotificationOpen(false);
      if (item.relatedUrl) navigate(item.relatedUrl);
      else navigate("/employees/notifications");
      loadHeaderNotifications();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyHeader(err.message, "error");
      loadHeaderNotifications();
    }
  };

  const viewAllNotifications = () => {
    setNotificationOpen(false);
    navigate("/employees/notifications");
  };

  const openInbox = () => {
    setNotificationOpen(false);
    setHelpOpen(false);
    setThemeOpen(false);
    setChatOpen(false);
    setInboxOpen((value) => {
      const next = !value;
      if (next) loadHeaderInbox();
      return next;
    });
  };

  const markInboxRead = async (id) => {
    try {
      await api.post(`/inbox/${id}/read`);
      notifyInbox("Message marked as read");
      loadHeaderInbox();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyInbox(err.message, "error");
    }
  };

  const markAllInboxRead = async () => {
    try {
      await api.post("/inbox/mark-all-read");
      notifyInbox("All inbox messages marked as read");
      loadHeaderInbox();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyInbox(err.message, "error");
    }
  };

  const archiveInboxMessage = async (id) => {
    try {
      await api.post(`/inbox/${id}/archive`);
      notifyInbox("Message archived");
      loadHeaderInbox();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyInbox(err.message, "error");
    }
  };

  const deleteInboxMessage = async (id) => {
    try {
      await api.delete(`/inbox/${id}`);
      notifyInbox("Message deleted");
      loadHeaderInbox();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyInbox(err.message, "error");
    }
  };

  const sendInboxReply = async () => {
    const message = String(inboxReply?.message || "").trim();
    if (!message) {
      notifyInbox("Reply message is required", "error");
      return;
    }
    try {
      await api.post(`/inbox/${inboxReply.id}/reply`, { message });
      setInboxReply(null);
      notifyInbox("Reply sent");
      loadHeaderInbox();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyInbox(err.message, "error");
    }
  };

  const viewInboxMessage = async (item) => {
    try {
      if (item.status !== "Read") {
        setInboxUnreadCount((count) => Math.max(0, count - 1));
        setHeaderInbox((rows) => rows.map((row) => row.id === item.id ? { ...row, status: "Read" } : row));
        await api.post(`/inbox/${item.id}/read`);
      }
      setInboxOpen(false);
      if (item.relatedUrl) navigate(item.relatedUrl);
      else navigate("/inbox");
      loadHeaderInbox();
    } catch (err) {
      if (handleHeaderAuthError(err)) return;
      notifyInbox(err.message, "error");
      loadHeaderInbox();
    }
  };

  const viewAllInbox = () => {
    setInboxOpen(false);
    navigate("/inbox");
  };

  const openHelp = () => {
    setNotificationOpen(false);
    setInboxOpen(false);
    setThemeOpen(false);
    setChatOpen(false);
    setInboxReply(null);
    setHelpOpen((value) => {
      const next = !value;
      if (next) loadHeaderHelp(helpSearch);
      return next;
    });
  };

  const searchHelpArticles = () => {
    loadHeaderHelp(helpSearch);
  };

  const openHelpArticle = (item) => {
    setHelpOpen(false);
    navigate(`/help?article=${item.id}`);
  };

  const raiseSupportTicket = () => {
    setHelpOpen(false);
    navigate("/help");
  };

  const contactHrAdmin = () => {
    notifyHelp("HR/Admin support: hr.support@alishbatech.com, Ext 2101");
  };

  const viewHelpCenter = () => {
    setHelpOpen(false);
    navigate("/help");
  };

  const openChat = () => {
    setNotificationOpen(false);
    setInboxOpen(false);
    setHelpOpen(false);
    setThemeOpen(false);
    setInboxReply(null);
    setChatOpen(true);
  };

  useEffect(() => {
    if (!helpOpen && !themeOpen && !chatOpen) return undefined;
    const handleHeaderEscape = (event) => {
      if (event.key === "Escape") {
        setHelpOpen(false);
        setThemeOpen(false);
        setChatOpen(false);
      }
    };
    window.addEventListener("keydown", handleHeaderEscape);
    return () => window.removeEventListener("keydown", handleHeaderEscape);
  }, [helpOpen, themeOpen, chatOpen]);

  const openAIAssistant = () => {
    setNotificationOpen(false);
    setInboxOpen(false);
    setHelpOpen(false);
    setThemeOpen(false);
    setChatOpen(false);
    setInboxReply(null);
    setAiAssistantOpen(true);
  };

  const OptionCard = ({ item, setting, wide = false }) => {
    const Icon = item.icon;
    const active = customizer[setting] === item.value;

    return (
      <button
        type="button"
        onClick={() => updateCustomizer(setting, item.value)}
        className={`customizer-card group ${active ? "is-active" : ""} ${wide ? "min-h-[108px]" : ""}`}
      >
        <span className={`grid h-12 w-12 place-items-center rounded-xl shadow-sm transition duration-300 ${active ? "bg-[#5968f2] text-white" : "bg-white text-slate-500 group-hover:text-[#5968f2]"}`}>
          <Icon size={20} />
        </span>
        <span className={`mt-3 text-sm font-bold ${active ? "text-[#5968f2]" : "text-slate-500"}`}>{item.label}</span>
      </button>
    );
  };

  const CustomizerPanel = () => (
    <>
      <button
        type="button"
        className={`customizer-floating-button ${customizerOpen ? "is-open" : ""}`}
        onClick={() => setCustomizerOpen((value) => !value)}
        aria-label={customizerOpen ? "Close template customizer" : "Open template customizer"}
      >
        <Settings className="customizer-floating-icon" size={24} />
      </button>

      {customizerOpen && <button className="fixed inset-0 z-[70] bg-transparent" onClick={() => setCustomizerOpen(false)} aria-label="Close template customizer overlay" />}

      <aside className={`template-customizer-panel ${customizerOpen ? "is-open" : ""}`}>
        <div className="flex items-start justify-between border-b border-slate-900/10 px-6 py-5">
          <div>
            <h2 className="text-base font-black uppercase tracking-[0.18em] text-slate-950">Template Customizer</h2>
            <p className="mt-2 text-xs font-semibold text-slate-400">Customize & Preview in Real Time</p>
          </div>
          <button className="grid h-8 w-8 place-items-center rounded-xl text-slate-500 transition hover:bg-white/70 hover:text-slate-900" onClick={() => setCustomizerOpen(false)} aria-label="Close template customizer">
            <X size={19} />
          </button>
        </div>

        <div className="customizer-scroll space-y-10 px-6 py-7">
          <section>
            <p className="customizer-section-title">Style (Mode)</p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {customizerCards.mode.map((item) => <OptionCard key={item.value} item={item} setting="mode" />)}
            </div>
          </section>

          <section>
            <p className="customizer-section-title">Sidebar Type</p>
            <div className="mt-4 grid grid-cols-3 gap-4">
              {customizerCards.sidebarType.map((item) => <OptionCard key={item.value} item={item} setting="sidebarType" />)}
            </div>
          </section>

          <section>
            <p className="customizer-section-title">Layout</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {customizerCards.density.filter((item) => item.value !== "spacious").map((item) => <OptionCard key={item.value} item={item} setting="density" />)}
            </div>
          </section>

          <section>
            <p className="customizer-section-title">Primary Color</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {primaryDots.map((dot) => (
                <button key={dot.value} className="customizer-primary-dot" style={{ backgroundColor: dot.color }} onClick={() => updateCustomizer("primaryColor", dot.value)} aria-label={`${dot.value} primary color`}>
                  {customizer.primaryColor === dot.value && <Check size={16} />}
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <p className="customizer-section-title">Border Radius</p>
              <span className="text-xs font-black text-[#5968f2]">{customizer.radius}px</span>
            </div>
            <input className="customizer-range mt-5 w-full" type="range" min="8" max="24" step="4" value={customizer.radius} onChange={(event) => updateCustomizer("radius", Number(event.target.value))} />
          </section>

          <button className="sidebar-button-ripple flex h-11 w-full items-center justify-center gap-2 border border-slate-900 bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800" onClick={() => setCustomizer(defaultCustomizer)}>
            <RotateCcw size={17} />
            Reset Theme
          </button>
          <button className="flex h-11 w-full items-center justify-center border border-[#0F62FE] bg-[#0F62FE] text-sm font-semibold text-white transition hover:bg-[#0043ce]">
            Save Settings
          </button>
        </div>
      </aside>
    </>
  );

  const Sidebar = ({ mobile = false }) => (
    <aside className={`sidebar-shell flex h-full flex-col overflow-hidden bg-[#0F172A] text-[#F8FAFC] shadow-[18px_0_60px_rgba(2,6,23,0.22)] transition-all duration-300 ${collapsed && !mobile ? "w-24" : "w-[280px]"}`}>
      <div className={`border-b border-white/[0.08] px-4 py-5 ${collapsed && !mobile ? "px-3" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className={`flex min-w-0 items-center gap-3 ${collapsed && !mobile ? "justify-center" : ""}`}>
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/[0.08] bg-white shadow-[0_18px_42px_rgba(56,189,248,0.14)]">
              <AlishbaLogoMark className="h-9 w-9" />
            </div>
            {(!collapsed || mobile) && (
              <div className="min-w-0">
                <p className="truncate text-[15px] font-extrabold leading-5 text-white">AlishbaTech HRMS</p>
                <p className="truncate text-[11px] font-semibold text-[#94A3B8]">Enterprise Workforce Platform</p>
                <div className="mt-2 flex items-center gap-2 text-[11px] font-bold text-blue-300">
                  <span className="h-2 w-2 rounded-full bg-[#0F62FE]" />
                  Online
                </div>
              </div>
            )}
          </div>
          <button className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.05] text-[#94A3B8] transition duration-[250ms] hover:-translate-y-0.5 hover:bg-[#1E293B] hover:text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>
        {(!collapsed || mobile) && <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.18em] text-[#94A3B8]">Version 1.0</p>}
      </div>

      <div className={`px-4 pt-4 ${collapsed && !mobile ? "hidden" : ""}`}>
        <label className="flex h-11 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.045] px-3 text-[#94A3B8] transition duration-[250ms] focus-within:border-[#38BDF8]/50 focus-within:bg-[#1E293B] focus-within:shadow-[0_0_0_4px_rgba(56,189,248,0.08)]">
          <Search size={18} />
          <input className="h-full w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-[#94A3B8]" placeholder="Search modules..." />
        </label>
      </div>

      <nav className="sidebar-nav flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section.title}>
            {(!collapsed || mobile) && <p className="mb-2 px-3 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#94A3B8]">{section.title}</p>}
            <div className="space-y-1">
              {section.links.map(({ to, label, icon: Icon, badge }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  title={collapsed && !mobile ? label : undefined}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `group relative flex h-12 items-center gap-3 rounded-[14px] px-3 text-base font-semibold transition duration-[250ms] hover:-translate-y-0.5 ${
                      isActive
                        ? "bg-gradient-to-r from-[#2563EB] to-[#38BDF8] text-white shadow-[0_14px_34px_rgba(37,99,235,0.28)]"
                        : "text-[#CBD5E1] hover:bg-[#1E293B] hover:text-white"
                    } ${collapsed && !mobile ? "justify-center px-0" : ""}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-full bg-white" />}
                      <Icon className={`shrink-0 transition duration-[250ms] ${isActive ? "text-white" : "text-[#94A3B8] group-hover:text-[#38BDF8]"}`} size={20} />
                      {(!collapsed || mobile) && (
                        <>
                          <span className="min-w-0 flex-1 truncate">{label}</span>
                          {badge && <span className="grid min-w-6 place-items-center rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-extrabold leading-4 text-white shadow-lg shadow-red-950/20">{badge}</span>}
                        </>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={`border-t border-white/[0.08] p-4 ${collapsed && !mobile ? "px-3" : ""}`}>
        <div className={`rounded-3xl border border-white/[0.08] bg-white/[0.06] p-3 shadow-[0_18px_50px_rgba(2,6,23,0.22)] backdrop-blur-xl ${collapsed && !mobile ? "flex justify-center rounded-2xl p-2" : ""}`}>
          <div className={`flex items-center gap-3 ${collapsed && !mobile ? "justify-center" : ""}`}>
            <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-lg shadow-blue-950/20">
              <UserCircle2 size={24} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#0F172A] bg-[#0F62FE]" />
            </div>
            {(!collapsed || mobile) && (
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-white">{user?.name || "System Administrator"}</p>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#94A3B8]">{user?.role || "ADMIN"}</p>
              </div>
            )}
          </div>
          {(!collapsed || mobile) && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button className="sidebar-button-ripple h-9 rounded-xl bg-white/[0.08] px-3 text-xs font-bold text-white transition duration-[250ms] hover:-translate-y-0.5 hover:bg-[#1E293B]">View Profile</button>
              <button className="sidebar-button-ripple flex h-9 items-center justify-center gap-2 rounded-xl bg-white text-xs font-extrabold text-[#0F172A] transition duration-[250ms] hover:-translate-y-0.5 hover:bg-slate-100" onClick={handleLogout}>
                <LogOut size={14} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );

  const NotificationDropdown = () => (
    <div className="absolute right-0 top-14 z-[80] w-[360px] max-w-[calc(100vw-24px)] border border-slate-200 bg-white text-slate-900 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <p className="text-sm font-black">Notifications</p>
          <p className="text-xs font-bold text-slate-500">{unreadCount} unread</p>
        </div>
        <button className="text-xs font-black text-[#0f62fe]" onClick={markAllNotificationsRead}>Mark All as Read</button>
      </div>
      {notificationToast && <div className={`mx-3 mt-3 border px-3 py-2 text-xs font-bold ${notificationToast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{notificationToast.message}</div>}
      <div className="max-h-[380px] overflow-y-auto p-3">
        {notificationLoading && <div className="grid gap-2">{Array.from({ length: 3 }, (_, index) => <div className="h-20 animate-pulse bg-slate-100" key={index} />)}</div>}
        {!notificationLoading && notificationError && <div className="border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{notificationError}</div>}
        {!notificationLoading && !notificationError && !headerNotifications.length && <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">No notifications found</div>}
        {!notificationLoading && !notificationError && headerNotifications.map((item) => (
          <div className={`mb-2 border p-3 ${item.status === "Read" ? "border-slate-200 bg-white" : "border-blue-200 bg-blue-50"}`} key={item.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-black">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-600">{item.message}</p>
              </div>
              <span className={`shrink-0 border px-2 py-1 text-[10px] font-black ${["High", "Critical"].includes(item.priority) ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}>{item.priority}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500">
              <span>{item.category || item.relatedModule || "System Alerts"}</span>
              <span>{new Date(item.createdAt).toLocaleString()}</span>
              <span>{item.status === "Read" ? "Read" : "Unread"}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => viewHeaderNotification(item)}>View</button>
              <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => markNotificationRead(item.id)}>Mark as Read</button>
              <button className="border border-red-200 px-2 py-1 text-xs font-bold text-red-700" onClick={() => deleteHeaderNotification(item.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 p-3">
        <button className="h-10 w-full bg-[#0f62fe] text-sm font-black text-white" onClick={viewAllNotifications}>View All Notifications</button>
      </div>
    </div>
  );

  const InboxDropdown = () => (
    <div className="absolute right-0 top-14 z-[80] w-[380px] max-w-[calc(100vw-24px)] border border-slate-200 bg-white text-slate-900 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <p className="text-sm font-black">Inbox</p>
          <p className="text-xs font-bold text-slate-500">{inboxUnreadCount} unread</p>
        </div>
        <button className="text-xs font-black text-[#0f62fe]" onClick={markAllInboxRead}>Mark All as Read</button>
      </div>
      {inboxToast && <div className={`mx-3 mt-3 border px-3 py-2 text-xs font-bold ${inboxToast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{inboxToast.message}</div>}
      <div className="max-h-[410px] overflow-y-auto p-3">
        {inboxLoading && <div className="grid gap-2">{Array.from({ length: 3 }, (_, index) => <div className="h-24 animate-pulse bg-slate-100" key={index} />)}</div>}
        {!inboxLoading && inboxError && <div className="border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{inboxError}</div>}
        {!inboxLoading && !inboxError && !headerInbox.length && <div className="border border-dashed border-slate-300 p-6 text-center text-sm font-bold text-slate-500">No inbox messages found</div>}
        {!inboxLoading && !inboxError && headerInbox.map((item) => (
          <div className={`mb-2 border p-3 ${item.status === "Read" ? "border-slate-200 bg-white" : "border-blue-200 bg-blue-50"}`} key={item.id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-black">{item.title}</p>
                <p className="mt-1 text-xs font-bold text-slate-500">{item.senderName}</p>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-600">{item.messagePreview || item.message}</p>
              </div>
              <span className={`shrink-0 border px-2 py-1 text-[10px] font-black ${["High", "Critical"].includes(item.priority) ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}>{item.priority}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500">
              <span>{item.category || item.module || "System Messages"}</span>
              <span>{new Date(item.createdAt).toLocaleString()}</span>
              <span>{item.status === "Read" ? "Read" : "Unread"}</span>
            </div>
            {inboxReply?.id === item.id && (
              <div className="mt-3 border border-slate-200 bg-white p-2">
                <textarea className="input min-h-[72px] text-xs" placeholder="Write reply" value={inboxReply.message} onChange={(event) => setInboxReply((current) => ({ ...current, message: event.target.value }))} />
                <div className="mt-2 flex justify-end gap-2">
                  <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => setInboxReply(null)}>Cancel</button>
                  <button className="border border-[#0f62fe] bg-[#0f62fe] px-2 py-1 text-xs font-bold text-white" onClick={sendInboxReply}><Send className="mr-1 inline" size={13} />Send</button>
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1">
              <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => viewInboxMessage(item)}>View</button>
              <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => markInboxRead(item.id)}>Mark as Read</button>
              <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => setInboxReply({ id: item.id, message: "" })}><Reply className="mr-1 inline" size={13} />Reply</button>
              <button className="border border-slate-200 px-2 py-1 text-xs font-bold" onClick={() => archiveInboxMessage(item.id)}><Archive className="mr-1 inline" size={13} />Archive</button>
              <button className="border border-red-200 px-2 py-1 text-xs font-bold text-red-700" onClick={() => deleteInboxMessage(item.id)}><Trash2 className="mr-1 inline" size={13} />Delete</button>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-200 p-3">
        <button className="h-10 w-full bg-[#0f62fe] text-sm font-black text-white" onClick={viewAllInbox}>View All Inbox</button>
      </div>
    </div>
  );

  const HelpDropdown = () => {
    const quickOptions = [
      "Getting Started",
      "HRMS User Guide",
      "Attendance Help",
      "Leave Help",
      "Payroll Help",
      "Recruitment Help",
      "Performance Help",
      "Reports Help",
      "Contact Support",
      "Raise Ticket",
      "FAQs",
    ];

    return (
      <div className="absolute right-0 top-14 z-[90] flex max-h-[70vh] w-[390px] max-w-[calc(100vw-24px)] flex-col overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-2xl">
        <div className="shrink-0 border-b border-slate-200 px-4 py-3">
          <p className="text-sm font-black">Help</p>
          <p className="text-xs font-bold text-slate-500">Find HRMS guides, FAQs, and support</p>
        </div>
        <div className="shrink-0 border-b border-slate-200 px-4 py-3">
          <label className="relative block">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
            <input className="h-9 w-full border border-slate-200 pl-9 pr-3 text-xs font-semibold outline-none focus:border-[#0f62fe]" placeholder="Search Help" value={helpSearch} onChange={(event) => setHelpSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && searchHelpArticles()} />
          </label>
        </div>
        {helpToast && <div className={`mx-3 mt-3 shrink-0 border px-3 py-2 text-xs font-bold ${helpToast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{helpToast.message}</div>}
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 gap-2">
            {quickOptions.map((label) => (
              <button
                className="min-h-[54px] border border-slate-200 bg-white p-2 text-left text-xs font-black hover:border-[#0f62fe] hover:bg-blue-50"
                key={label}
                onClick={() => {
                  if (label === "Raise Ticket") raiseSupportTicket();
                  else if (label === "Contact Support") contactHrAdmin();
                  else {
                    setHelpSearch(label.replace(" Help", ""));
                    loadHeaderHelp(label.replace(" Help", ""));
                  }
                }}
              >
                <HelpCircle className="mb-1 text-[#0f62fe]" size={15} />
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-slate-200 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-black uppercase text-slate-500">Articles</p>
              <button className="text-xs font-black text-[#0f62fe]" onClick={searchHelpArticles}>Search</button>
            </div>
            {helpLoading && <div className="grid gap-2">{Array.from({ length: 3 }, (_, index) => <div className="h-14 animate-pulse bg-slate-100" key={index} />)}</div>}
            {!helpLoading && helpError && <div className="border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">{helpError}</div>}
            {!helpLoading && !helpError && !helpArticles.length && <div className="border border-dashed border-slate-300 p-4 text-center text-xs font-bold text-slate-500">No help articles found</div>}
            {!helpLoading && !helpError && helpArticles.slice(0, 5).map((item) => (
              <button className="mb-2 w-full border border-slate-200 bg-white p-3 text-left hover:border-[#0f62fe]" key={item.id} onClick={() => openHelpArticle(item)}>
                <p className="text-sm font-black">{item.title}</p>
                <p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-600">{item.content}</p>
                <p className="mt-1 text-[11px] font-bold text-[#0f62fe]">{item.category}</p>
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button className="border border-slate-200 px-3 py-2 text-xs font-black" onClick={raiseSupportTicket}><Ticket className="mr-1 inline" size={14} />Raise Ticket</button>
            <button className="border border-slate-200 px-3 py-2 text-xs font-black" onClick={contactHrAdmin}><Headphones className="mr-1 inline" size={14} />Contact HR/Admin</button>
          </div>
        </div>
        <div className="shrink-0 border-t border-slate-200 bg-white p-3">
          <button className="h-10 w-full bg-[#0f62fe] text-sm font-black text-white" onClick={viewHelpCenter}><BookOpen className="mr-2 inline" size={16} />View Help Center</button>
        </div>
      </div>
    );
  };

  const ThemeDropdown = () => {
    const modeOptions = [
      { value: "light", label: "Light Mode", icon: Sun },
      { value: "dark", label: "Dark Mode", icon: Moon },
      { value: "system", label: "System Default", icon: Sparkles },
    ];
    const layoutOptions = [
      { value: "compact", label: "Compact Mode" },
      { value: "comfortable", label: "Comfortable Mode" },
    ];
    const widthOptions = [
      { value: "full", label: "Full Width Layout" },
      { value: "boxed", label: "Boxed Layout" },
    ];
    const fontSizeOptions = [
      { value: "small", label: "Small" },
      { value: "medium", label: "Medium" },
      { value: "large", label: "Large" },
    ];
    const activeAccent = themeAccentOptions.find((item) => item.value === themeDraft.accentColor) || themeAccentOptions[0];

    const choiceClass = (active) => `border px-3 py-2 text-left text-xs font-black transition ${active ? "border-[#0f62fe] bg-blue-50 text-[#0f62fe]" : "border-slate-200 bg-white text-slate-700 hover:border-[#0f62fe]"}`;

    return (
      <div className="absolute right-0 top-14 z-[90] flex max-h-[70vh] w-[400px] max-w-[calc(100vw-24px)] flex-col overflow-hidden border border-slate-200 bg-white text-slate-900 shadow-2xl transition">
        <div className="shrink-0 border-b border-slate-200 px-4 py-3">
          <p className="text-sm font-black">Theme Settings</p>
          <p className="text-xs font-bold text-slate-500">Change appearance and save preference</p>
        </div>
        {themeToast && <div className={`mx-3 mt-3 shrink-0 border px-3 py-2 text-xs font-bold ${themeToast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{themeToast.message}</div>}
        {themeError && <div className="mx-3 mt-3 shrink-0 border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">{themeError}</div>}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {themeLoading && <div className="mb-3 h-2 w-full overflow-hidden bg-slate-100"><div className="h-full w-1/2 animate-pulse bg-[#0f62fe]" /></div>}

          <section>
            <p className="mb-2 text-xs font-black uppercase text-slate-500">Theme Modes</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {modeOptions.map(({ value, label, icon: Icon }) => (
                <button key={value} className={choiceClass(themeDraft.mode === value)} onClick={() => updateThemeDraft("mode", value)}>
                  <Icon className="mb-1" size={15} />
                  {label}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-4">
            <p className="mb-2 text-xs font-black uppercase text-slate-500">Accent Colors</p>
            <div className="flex flex-wrap gap-2">
              {themeAccentOptions.map((item) => (
                <button key={item.value} className={`flex h-9 items-center gap-2 border px-2 text-xs font-black ${themeDraft.accentColor === item.value ? "border-[#0f62fe] bg-blue-50" : "border-slate-200 bg-white"}`} onClick={() => updateThemeDraft("accentColor", item.value)}>
                  <span className="grid h-5 w-5 place-items-center rounded-full text-white" style={{ backgroundColor: item.color }}>{themeDraft.accentColor === item.value && <Check size={13} />}</span>
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-4">
            <p className="mb-2 text-xs font-black uppercase text-slate-500">Layout Options</p>
            <div className="grid grid-cols-2 gap-2">
              {layoutOptions.map((item) => <button key={item.value} className={choiceClass(themeDraft.layoutMode === item.value)} onClick={() => updateThemeDraft("layoutMode", item.value)}>{item.label}</button>)}
              {widthOptions.map((item) => <button key={item.value} className={choiceClass(themeDraft.layoutWidth === item.value)} onClick={() => updateThemeDraft("layoutWidth", item.value)}>{item.label}</button>)}
            </div>
          </section>

          <section className="mt-4">
            <p className="mb-2 text-xs font-black uppercase text-slate-500">Font Size</p>
            <div className="grid grid-cols-3 gap-2">
              {fontSizeOptions.map((item) => <button key={item.value} className={choiceClass(themeDraft.fontSize === item.value)} onClick={() => updateThemeDraft("fontSize", item.value)}>{item.label}</button>)}
            </div>
          </section>

          <section className="mt-4">
            <p className="mb-2 text-xs font-black uppercase text-slate-500">Preview</p>
            <div className="border border-slate-200 bg-slate-50 p-3" style={{ fontSize: themeFontSizes[themeDraft.fontSize] }}>
              <div className="mb-2 flex items-center justify-between">
                <span className="font-black">HRMS Preview</span>
                <span className="px-2 py-1 text-[11px] font-black text-white" style={{ backgroundColor: activeAccent.color }}>{themeDraft.mode}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="h-10 border border-slate-200 bg-white" />
                <div className="h-10 border border-slate-200 bg-white" />
                <div className="h-10 border border-slate-200 bg-white" />
              </div>
              <p className="mt-2 text-xs font-bold text-slate-500">{themeDraft.layoutMode} • {themeDraft.layoutWidth} • {themeDraft.fontSize}</p>
            </div>
          </section>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-slate-200 bg-white p-3">
          <button className="h-10 border border-slate-200 text-xs font-black text-slate-700" onClick={cancelThemePanel}>Cancel</button>
          <button className="h-10 border border-slate-200 text-xs font-black text-slate-700" onClick={resetThemePreference} disabled={themeLoading}><RotateCcw className="mr-1 inline" size={14} />Reset Default</button>
          <button className="h-10 border border-[#0f62fe] text-xs font-black text-[#0f62fe]" onClick={applyThemeDraft} disabled={themeLoading}>Apply Theme</button>
          <button className="h-10 bg-[#0f62fe] text-xs font-black text-white" onClick={saveThemePreference} disabled={themeLoading}><Check className="mr-1 inline" size={14} />Save Preference</button>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`hrms-theme-shell min-h-screen bg-[#f7f7f7] customizer-mode-${customizer.mode} customizer-sidebar-type-${customizer.sidebarType} customizer-layout-${customizer.layoutStyle} customizer-bg-${customizer.glassBackground} customizer-sidebar-${customizer.sidebarColor} customizer-primary-${customizer.primaryColor} customizer-shadow-${customizer.shadow} customizer-density-${customizer.density} customizer-animations-${customizer.animations} ${customizer.animations === "disable" ? "customizer-no-animations" : ""}`}
      style={{ "--customizer-radius": `${customizer.radius}px`, "--customizer-font": customizer.font, fontSize: themeFontSizes[savedThemePreference.fontSize] }}
    >
      {(notificationOpen || inboxOpen || helpOpen || themeOpen || chatOpen) && <button className="fixed inset-0 z-20 cursor-default bg-transparent" onClick={() => { setNotificationOpen(false); setInboxOpen(false); setHelpOpen(false); setThemeOpen(false); setChatOpen(false); setInboxReply(null); }} aria-label="Close header dropdowns" />}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={() => setOpen(false)} aria-label="Close menu overlay" />
          <div className="relative h-full animate-sidebar-in"><Sidebar mobile /></div>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-[#d0d0d0] bg-white">
        <div className="flex h-[72px] items-center gap-6 bg-[#141d4f] px-5 text-white">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center bg-white">
              <AlishbaLogoMark className="h-10 w-10" />
            </div>
            <div>
              <p className="text-lg font-black tracking-wide">AlishbaTech</p>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">Human Resource</p>
            </div>
          </div>
          <label className="mx-auto hidden h-10 w-full max-w-[360px] items-center gap-3 rounded-full border border-white/20 bg-white/20 px-4 text-white md:flex">
            <Search size={18} />
            <input className="h-full w-full bg-transparent text-sm font-semibold text-white outline-none placeholder:text-blue-100" placeholder="Global search..." />
          </label>
          <div className="ml-auto flex items-center gap-2 xl:gap-3">
            <div className="hidden items-center gap-1 rounded border border-white/15 bg-white/10 p-1 xl:flex">
              {[
                { icon: UserRoundCheck, label: "+ Employee", to: "/employees/add" },
                { icon: CalendarCheck, label: "+ Leave", to: "/employees/apply-leave" },
                { icon: Wallet, label: "+ Payroll", to: "/payroll/generate-salary" },
                { icon: BriefcaseBusiness, label: "+ Candidate", to: "/recruitment/candidate-list" }
              ].map(({ icon: Icon, label, to }) => (
                <button key={label} className="flex h-8 items-center gap-1 rounded px-2 text-[11px] font-bold text-white/90 hover:bg-white/10" onClick={() => to && navigate(to)}>
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
            {[
              { icon: Bell, label: "Notifications", dot: true },
              { icon: Inbox, label: "Inbox" },
              { icon: HelpCircle, label: "Help" },
              { icon: Bot, label: "AI Assistant" },
              { icon: Sun, label: "Theme" },
              { icon: Mail, label: "Chat" }
            ].map(({ icon: Icon, label, dot }) => (
              <div className="relative hidden lg:block" key={label}>
                <button className="relative flex min-w-[54px] flex-col items-center gap-1 text-[11px] font-semibold text-white/90 transition hover:text-white" onClick={label === "Notifications" ? openNotifications : label === "Inbox" ? openInbox : label === "Help" ? openHelp : label === "AI Assistant" ? openAIAssistant : label === "Theme" ? openTheme : label === "Chat" ? openChat : undefined}>
                  <Icon size={19} />
                  {label === "Notifications" && unreadCount > 0 && <span className="absolute right-3 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">{unreadCount > 9 ? "9+" : unreadCount}</span>}
                  {label === "Inbox" && inboxUnreadCount > 0 && <span className="absolute right-3 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">{inboxUnreadCount > 9 ? "9+" : inboxUnreadCount}</span>}
                  {label === "Chat" && chatUnreadCount > 0 && <span className="absolute right-3 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">{chatUnreadCount > 9 ? "9+" : chatUnreadCount}</span>}
                  {dot && label !== "Notifications" && <span className="absolute right-4 top-0 h-2 w-2 rounded-full bg-red-500" />}
                  {label}
                </button>
                {label === "Notifications" && notificationOpen && <NotificationDropdown />}
                {label === "Inbox" && inboxOpen && <InboxDropdown />}
                {label === "Help" && helpOpen && <HelpDropdown />}
                {label === "Theme" && themeOpen && <ThemeDropdown />}
              </div>
            ))}
            <button className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-sm font-black">{(user?.name || "SA").slice(0, 2).toUpperCase()}</button>
          </div>
        </div>
        <nav className="flex h-14 items-center gap-2 overflow-x-auto bg-white px-4 shadow-sm">
          <button className="btn-soft h-10 w-10 shrink-0 p-0 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          {[
            { to: "/", label: "Home" },
            { to: "/hr-dashboard", label: "Workforce" },
            { to: "/employees", label: "People" },
            { to: "/attendance", label: "Attendance" },
            { to: "/payroll", label: "Payroll" },
            { to: "/recruitment", label: "Recruitment" },
            { to: "/performance", label: "Performance" },
            { to: "/reports", label: "Reports & Analytics" },
            { to: "/settings", label: "Administration" },
            { to: "/live-tracking", label: "Live Tracking" }
          ].map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === "/"} className={({ isActive }) => `flex h-14 shrink-0 items-center border-b-4 px-5 text-sm font-bold transition ${isActive ? "border-[#4866b1] text-[#263f8f]" : "border-transparent text-[#4f4f4f] hover:border-slate-300 hover:text-[#263f8f]"}`}>
              {item.label}
            </NavLink>
          ))}
          <button className="ml-auto hidden h-9 shrink-0 border border-[#4866b1] px-4 text-sm font-bold text-[#263f8f] lg:block" onClick={() => navigate("/settings/configure-homepage")}>Configure homepage</button>
          <button className="ml-2 h-9 shrink-0 border border-slate-300 px-3 text-sm font-bold text-slate-700" onClick={handleLogout}><LogOut className="mr-2 inline" size={15} />Logout</button>
        </nav>
        {permissionWarning && (
          <div className="border-t border-[#f1c21b] bg-[#fcf4d6] px-4 py-2 text-sm font-bold text-[#684e00]">
            {permissionWarning}
          </div>
        )}
      </header>
      <main className="min-w-0">
        <section className={`${savedThemePreference.layoutMode === "compact" ? "p-3 lg:p-5" : "p-4 lg:p-7"} ${savedThemePreference.layoutWidth === "boxed" ? "mx-auto max-w-[1280px]" : ""}`}>
          <Outlet />
        </section>
      </main>
      <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} onUnreadChange={setChatUnreadCount} />
      <AIAssistantDrawer open={aiAssistantOpen} onClose={() => setAiAssistantOpen(false)} navigate={navigate} />
      {/* <CustomizerPanel /> */}
    </div>
  );
};

export default AppLayout;
