import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const adminRoles = ["admin", "super admin", "superadmin", "hr"];
const roles = ["Super Admin", "Admin", "HR", "Manager", "Employee", "Recruiter", "Payroll", "Finance"];
const iconOptions = ["LayoutDashboard", "Users", "CalendarCheck", "Wallet", "BriefcaseBusiness", "TrendingUp", "FileBarChart", "Settings", "MapPin", "Building2"];

const defaultCards = [
  ["Home", "Company overview and dashboard", "LayoutDashboard", "/", 1],
  ["Workforce", "HR dashboard and workforce insights", "Users", "/hr-dashboard", 2],
  ["People", "Employees and people directory", "Users", "/employees", 3],
  ["Attendance", "Attendance, shifts, and time tracking", "CalendarCheck", "/attendance", 4],
  ["Payroll", "Payroll runs and salary operations", "Wallet", "/payroll", 5],
  ["Recruitment", "Jobs, candidates, and interviews", "BriefcaseBusiness", "/recruitment", 6],
  ["Performance", "KPI, reviews, and appraisal", "TrendingUp", "/performance", 7],
  ["Reports & Analytics", "Reports, exports, and analytics", "FileBarChart", "/reports", 8],
  ["Administration", "Settings and administration", "Settings", "/settings", 9],
  ["Live Tracking", "Employee live location tracking", "MapPin", "/live-tracking", 10]
].map(([title, description, icon, route, displayOrder]) => ({ id: displayOrder, title, description, icon, route, displayOrder, enabled: true, featured: displayOrder <= 4, roles: [...roles], quickActions: ["View", "Edit"], moduleKey: title.toLowerCase().replace(/[^a-z0-9]+/g, "-") }));

let config = { id: 1, defaultHomepage: "/", layout: "grid", columns: 5, density: "comfortable", updatedAt: "2026-07-06" };
let cards = [...defaultCards];
let audits = [{ id: 1, action: "Homepage defaults loaded", actor: "System", notes: "Default homepage modules created", createdAt: "2026-07-06 12:00" }];

const hasStore = () => Boolean(prisma.homepageConfig && prisma.homepageCard && prisma.homepageAudit);
const canManage = (user) => adminRoles.includes((user?.role || "").toLowerCase());

const ensureManage = (req, res) => {
  if (canManage(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to configure homepage");
};

const audit = async (req, action, notes = "") => {
  const row = { id: Date.now(), action, actor: req.user?.name || "User", notes, createdAt: new Date().toLocaleString() };
  audits = [row, ...audits];
  if (hasStore()) await prisma.homepageAudit.create({ data: { action, actor: row.actor, notes } }).catch(() => null);
};

const loadStore = async () => {
  if (!hasStore()) return;
  const storedCards = await prisma.homepageCard.findMany({ orderBy: { displayOrder: "asc" } }).catch(() => []);
  if (!storedCards.length) {
    await prisma.homepageConfig.upsert({ where: { id: 1 }, create: config, update: config }).catch(() => null);
    await prisma.homepageCard.createMany({ data: cards.map(({ id, roles: roleList, quickActions, ...row }) => ({ ...row, roleVisibility: roleList.join(","), quickActions: quickActions.join(",") })), skipDuplicates: true }).catch(() => null);
    return;
  }
  const storedConfig = await prisma.homepageConfig.findFirst().catch(() => null);
  if (storedConfig) config = { ...config, ...storedConfig };
  cards = storedCards.map((row) => ({ ...row, roles: String(row.roleVisibility || "").split(",").filter(Boolean), quickActions: String(row.quickActions || "").split(",").filter(Boolean) }));
  audits = await prisma.homepageAudit.findMany({ orderBy: { id: "desc" } }).catch(() => audits);
};

const cardPayload = (body, existing = {}) => ({
  title: body.title || existing.title || "",
  description: body.description || existing.description || "",
  icon: body.icon || existing.icon || "LayoutDashboard",
  route: body.route || existing.route || "/",
  displayOrder: Number(body.displayOrder ?? existing.displayOrder ?? cards.length + 1),
  enabled: Boolean(body.enabled ?? existing.enabled ?? true),
  featured: Boolean(body.featured ?? existing.featured ?? false),
  roles: Array.isArray(body.roles) ? body.roles : (existing.roles || roles),
  quickActions: Array.isArray(body.quickActions) ? body.quickActions : (existing.quickActions || ["View"]),
  moduleKey: body.moduleKey || existing.moduleKey || String(body.title || existing.title || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-")
});

const dbPayload = (row) => {
  const { roles: roleList, quickActions, ...rest } = row;
  return { ...rest, roleVisibility: roleList.join(","), quickActions: quickActions.join(",") };
};

export const getHomepageConfig = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  await loadStore();
  res.json({ success: true, data: { config, cards: cards.sort((a, b) => a.displayOrder - b.displayOrder), roles, iconOptions, audits } });
});

export const updateHomepageConfig = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  config = { ...config, ...(req.body.config || {}), updatedAt: new Date().toISOString().slice(0, 10) };
  if (Array.isArray(req.body.cards)) cards = req.body.cards.map((row) => ({ ...row, displayOrder: Number(row.displayOrder) || 1 }));
  if (hasStore()) {
    await prisma.homepageConfig.upsert({ where: { id: 1 }, create: config, update: config }).catch(() => null);
    await Promise.all(cards.map((row) => row.id && Number(row.id) < 1000000000000 ? prisma.homepageCard.update({ where: { id: Number(row.id) }, data: dbPayload(row) }).catch(() => null) : null));
  }
  await audit(req, "Homepage configuration saved", `${cards.length} cards saved`);
  res.json({ success: true, data: { config, cards, audits } });
});

export const createHomepageCard = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  if (!req.body.title || !req.body.route) {
    res.status(400);
    throw new Error("Card title and route are required");
  }
  const row = { id: Date.now(), ...cardPayload(req.body) };
  cards = [row, ...cards];
  if (hasStore()) await prisma.homepageCard.create({ data: dbPayload(row) }).catch(() => null);
  await audit(req, "Homepage card created", row.title);
  res.status(201).json({ success: true, data: row });
});

export const updateHomepageCard = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const existing = cards.find((row) => String(row.id) === String(req.params.id));
  if (!existing) {
    res.status(404);
    throw new Error("Homepage card not found");
  }
  const next = { ...existing, ...cardPayload(req.body, existing) };
  cards = cards.map((row) => String(row.id) === String(req.params.id) ? next : row);
  if (hasStore() && Number(req.params.id) < 1000000000000) await prisma.homepageCard.update({ where: { id: Number(req.params.id) }, data: dbPayload(next) }).catch(() => null);
  await audit(req, "Homepage card updated", next.title);
  res.json({ success: true, data: next });
});

export const deleteHomepageCard = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const row = cards.find((item) => String(item.id) === String(req.params.id));
  cards = cards.filter((item) => String(item.id) !== String(req.params.id));
  if (hasStore() && Number(req.params.id) < 1000000000000) await prisma.homepageCard.delete({ where: { id: Number(req.params.id) } }).catch(() => null);
  await audit(req, "Homepage card deleted", row?.title || req.params.id);
  res.json({ success: true });
});

export const resetHomepage = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  config = { id: 1, defaultHomepage: "/", layout: "grid", columns: 5, density: "comfortable", updatedAt: new Date().toISOString().slice(0, 10) };
  cards = defaultCards.map((row) => ({ ...row }));
  await audit(req, "Homepage reset to default", "Default module layout restored");
  res.json({ success: true, data: { config, cards } });
});
