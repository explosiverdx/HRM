import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const adminRoles = ["admin", "hr", "super admin", "superadmin"];
const managerRoles = ["manager", ...adminRoles];
const branchTypes = ["Head Office", "Regional Office", "Branch Office", "Warehouse", "Work Site", "Client Site", "Field Location", "Remote Office"];

let branches = [
  {
    id: 1,
    branchId: "BR-001",
    branchName: "Hyderabad Head Office",
    branchCode: "HYD-HO",
    branchType: "Head Office",
    branchManager: "Aisha Khan",
    email: "hyderabad@alishbatech.com",
    phoneNumber: "+91 90000 20001",
    address: "HITEC City, Madhapur",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    pinCode: "500081",
    latitude: "17.4486",
    longitude: "78.3908",
    officeRadius: 250,
    timezone: "Asia/Kolkata",
    workingDays: "Monday to Friday",
    shift: "General",
    holidayCalendar: "India 2026",
    status: "Active",
    remarks: "Primary corporate office",
    employees: 82,
    geofenceEnabled: true,
    pendingUpdates: 1,
    attendancePolicy: "Geo verified attendance",
    leavePolicy: "Standard leave policy",
    shiftPolicy: "General shift",
    payrollLocation: "Hyderabad",
    weeklyOff: "Saturday, Sunday",
    workFromHomeRule: "Manager approval required",
    createdAt: "2026-07-01"
  },
  {
    id: 2,
    branchId: "BR-002",
    branchName: "Noida Regional Office",
    branchCode: "NOI-RO",
    branchType: "Regional Office",
    branchManager: "Priya Sharma",
    email: "noida@alishbatech.com",
    phoneNumber: "+91 90000 20002",
    address: "Sector 62",
    city: "Noida",
    state: "Uttar Pradesh",
    country: "India",
    pinCode: "201301",
    latitude: "28.6279",
    longitude: "77.3649",
    officeRadius: 300,
    timezone: "Asia/Kolkata",
    workingDays: "Monday to Saturday",
    shift: "General",
    holidayCalendar: "North India 2026",
    status: "Active",
    remarks: "North region operations",
    employees: 41,
    geofenceEnabled: true,
    pendingUpdates: 0,
    attendancePolicy: "Geo verified attendance",
    leavePolicy: "Regional leave policy",
    shiftPolicy: "General shift",
    payrollLocation: "Noida",
    weeklyOff: "Sunday",
    workFromHomeRule: "HR approval required",
    createdAt: "2026-07-02"
  },
  {
    id: 3,
    branchId: "BR-003",
    branchName: "Mumbai Client Site",
    branchCode: "MUM-CS",
    branchType: "Client Site",
    branchManager: "Rahul Singh",
    email: "mumbai.site@alishbatech.com",
    phoneNumber: "+91 90000 20003",
    address: "Bandra Kurla Complex",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    pinCode: "400051",
    latitude: "19.0688",
    longitude: "72.8703",
    officeRadius: 150,
    timezone: "Asia/Kolkata",
    workingDays: "Monday to Friday",
    shift: "Client Shift",
    holidayCalendar: "Client 2026",
    status: "Inactive",
    remarks: "Project ramp-up pending",
    employees: 0,
    geofenceEnabled: false,
    pendingUpdates: 2,
    attendancePolicy: "Client attendance policy",
    leavePolicy: "Standard leave policy",
    shiftPolicy: "Client shift",
    payrollLocation: "Mumbai",
    weeklyOff: "Saturday, Sunday",
    workFromHomeRule: "Not allowed",
    createdAt: "2026-07-03"
  }
];

let workSites = [
  { id: 1, workSiteName: "Hyderabad Delivery Floor", siteCode: "HYD-DF", siteManager: "Naveen Rao", location: "Hyderabad Head Office", assignedEmployees: 38, attendanceAllowed: true, geofenceStatus: "Enabled", status: "Active" },
  { id: 2, workSiteName: "Noida Support Bay", siteCode: "NOI-SB", siteManager: "Meera Joshi", location: "Noida Regional Office", assignedEmployees: 22, attendanceAllowed: true, geofenceStatus: "Enabled", status: "Active" },
  { id: 3, workSiteName: "Mumbai Client Pod", siteCode: "MUM-CP", siteManager: "Rahul Singh", location: "Mumbai Client Site", assignedEmployees: 0, attendanceAllowed: false, geofenceStatus: "Disabled", status: "Inactive" }
];

let employeeAssignments = [
  { id: 1, employeeName: "Ananya Rao", employeeId: "EMP-101", department: "Engineering", designation: "Senior Developer", currentBranch: "Hyderabad Head Office", newBranch: "Hyderabad Head Office", effectiveDate: "2026-07-06", status: "Assigned" },
  { id: 2, employeeName: "Imran Khan", employeeId: "EMP-102", department: "Payroll", designation: "Payroll Analyst", currentBranch: "Noida Regional Office", newBranch: "Noida Regional Office", effectiveDate: "2026-07-06", status: "Assigned" },
  { id: 3, employeeName: "Sara Khan", employeeId: "EMP-103", department: "HR", designation: "Recruiter", currentBranch: "Hyderabad Head Office", newBranch: "Mumbai Client Site", effectiveDate: "2026-07-15", status: "Pending" }
];

let history = [
  { id: 1, branchId: 1, action: "Branch Created", actor: "Admin", notes: "Hyderabad Head Office created", createdAt: "2026-07-01 10:00" },
  { id: 2, branchId: 2, action: "Manager Assigned", actor: "HR", notes: "Priya Sharma assigned", createdAt: "2026-07-02 12:30" },
  { id: 3, branchId: 3, action: "Branch Deactivated", actor: "Admin", notes: "Client site paused", createdAt: "2026-07-03 16:00" }
];

let notifications = [
  { id: 1, title: "Branch Created", message: "Hyderabad Head Office was created", type: "Branch Created", createdAt: "2026-07-01" },
  { id: 2, title: "Manager Assigned", message: "Noida Regional Office manager updated", type: "Manager Assigned", createdAt: "2026-07-02" },
  { id: 3, title: "Geofence Updated", message: "Hyderabad radius updated to 250 meters", type: "Geofence Updated", createdAt: "2026-07-03" }
];

const canView = (user) => ["employee", "manager", ...adminRoles].includes((user?.role || "").toLowerCase());
const canManage = (user) => adminRoles.includes((user?.role || "").toLowerCase());
const hasStore = () => Boolean(prisma.branch && prisma.workSite && prisma.branchEmployee && prisma.branchHistory && prisma.branchNotification);

const ensureView = (req, res) => {
  if (canView(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to view branch settings");
};

const ensureManage = (req, res) => {
  if (canManage(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to manage branch settings");
};

const audit = async (req, branchId, action, notes = "") => {
  const row = { id: Date.now(), branchId: Number(branchId) || null, action, actor: req.user?.name || "User", notes, createdAt: new Date().toLocaleString() };
  history = [row, ...history];
  notifications = [{ id: Date.now() + 1, title: action, message: notes || action, type: action, createdAt: new Date().toISOString().slice(0, 10) }, ...notifications];
  if (hasStore()) {
    await prisma.branchHistory.create({ data: { branchId: row.branchId, action, actor: row.actor, notes } }).catch(() => null);
    await prisma.branchNotification.create({ data: { branchId: row.branchId, title: action, message: row.message || notes, type: action } }).catch(() => null);
  }
};

const loadStore = async () => {
  if (!hasStore()) return;
  const storedBranches = await prisma.branch.findMany({ orderBy: { id: "asc" } }).catch(() => []);
  if (!storedBranches.length) {
    await prisma.branch.createMany({ data: branches.map(({ id, ...row }) => row), skipDuplicates: true }).catch(() => null);
    await prisma.workSite.createMany({ data: workSites.map(({ id, ...row }) => row), skipDuplicates: true }).catch(() => null);
    await prisma.branchEmployee.createMany({ data: employeeAssignments.map(({ id, ...row }) => row), skipDuplicates: true }).catch(() => null);
    await prisma.branchHistory.createMany({ data: history.map(({ id, createdAt, ...row }) => row), skipDuplicates: true }).catch(() => null);
    await prisma.branchNotification.createMany({ data: notifications.map(({ id, createdAt, ...row }) => row), skipDuplicates: true }).catch(() => null);
    return;
  }
  branches = storedBranches;
  workSites = await prisma.workSite.findMany({ orderBy: { id: "asc" } }).catch(() => workSites);
  employeeAssignments = await prisma.branchEmployee.findMany({ orderBy: { id: "asc" } }).catch(() => employeeAssignments);
  history = await prisma.branchHistory.findMany({ orderBy: { id: "desc" } }).catch(() => history);
  notifications = await prisma.branchNotification.findMany({ orderBy: { id: "desc" } }).catch(() => notifications);
};

const nextBranchId = () => `BR-${String(Math.max(0, ...branches.map((row) => Number(String(row.branchId).replace(/\D/g, "")) || 0)) + 1).padStart(3, "0")}`;

const toBranchPayload = (body, existing = {}) => ({
  branchId: existing.branchId || body.branchId || nextBranchId(),
  branchName: body.branchName || existing.branchName || "",
  branchCode: body.branchCode || existing.branchCode || "",
  branchType: branchTypes.includes(body.branchType) ? body.branchType : (existing.branchType || "Branch Office"),
  branchManager: body.branchManager || existing.branchManager || "",
  email: body.email || existing.email || "",
  phoneNumber: body.phoneNumber || existing.phoneNumber || "",
  address: body.address || existing.address || "",
  city: body.city || existing.city || "",
  state: body.state || existing.state || "",
  country: body.country || existing.country || "India",
  pinCode: body.pinCode || existing.pinCode || "",
  latitude: body.latitude || existing.latitude || "",
  longitude: body.longitude || existing.longitude || "",
  officeRadius: Number(body.officeRadius ?? existing.officeRadius ?? 250),
  timezone: body.timezone || existing.timezone || "Asia/Kolkata",
  workingDays: body.workingDays || existing.workingDays || "Monday to Friday",
  shift: body.shift || existing.shift || "General",
  holidayCalendar: body.holidayCalendar || existing.holidayCalendar || "India 2026",
  status: body.status || existing.status || "Active",
  remarks: body.remarks || existing.remarks || "",
  employees: Number(body.employees ?? existing.employees ?? 0),
  geofenceEnabled: Boolean(body.geofenceEnabled ?? existing.geofenceEnabled ?? true),
  pendingUpdates: Number(body.pendingUpdates ?? existing.pendingUpdates ?? 0),
  attendancePolicy: body.attendancePolicy || existing.attendancePolicy || "Geo verified attendance",
  leavePolicy: body.leavePolicy || existing.leavePolicy || "Standard leave policy",
  shiftPolicy: body.shiftPolicy || existing.shiftPolicy || "General shift",
  payrollLocation: body.payrollLocation || existing.payrollLocation || body.city || existing.city || "",
  weeklyOff: body.weeklyOff || existing.weeklyOff || "Saturday, Sunday",
  workFromHomeRule: body.workFromHomeRule || existing.workFromHomeRule || "Manager approval required"
});

const applyFilters = (rows, query) => {
  const search = (query.search || "").toLowerCase();
  return rows.filter((row) => (!search || JSON.stringify(row).toLowerCase().includes(search))
    && (!query.branchType || row.branchType === query.branchType)
    && (!query.branchManager || row.branchManager === query.branchManager)
    && (!query.city || row.city === query.city)
    && (!query.state || row.state === query.state)
    && (!query.country || row.country === query.country)
    && (!query.status || row.status === query.status)
    && (!query.geofenceEnabled || String(row.geofenceEnabled) === String(query.geofenceEnabled)));
};

const dashboard = () => ({
  totalBranches: branches.length,
  activeBranches: branches.filter((row) => row.status === "Active").length,
  inactiveBranches: branches.filter((row) => row.status !== "Active").length,
  workSites: workSites.length,
  employeesAssigned: employeeAssignments.filter((row) => row.status === "Assigned").length,
  branchManagers: new Set(branches.map((row) => row.branchManager).filter(Boolean)).size,
  geofenceEnabled: branches.filter((row) => row.geofenceEnabled).length,
  pendingUpdates: branches.reduce((total, row) => total + Number(row.pendingUpdates || 0), 0)
});

export const getBranchSettingsDashboard = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: dashboard() });
});

export const getBranchSettings = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const sortBy = req.query.sortBy || "branchName";
  const sortOrder = req.query.sortOrder === "desc" ? "desc" : "asc";
  const filtered = applyFilters(branches, req.query).sort((a, b) => String(a[sortBy] ?? "").localeCompare(String(b[sortBy] ?? "")) * (sortOrder === "asc" ? 1 : -1));
  const start = (page - 1) * limit;
  res.json({ success: true, data: { rows: filtered.slice(start, start + limit), total: filtered.length, page, pages: Math.ceil(filtered.length / limit) || 1, workSites, employees: employeeAssignments, history, notifications, branchTypes } });
});

export const getBranchSettingById = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  const row = branches.find((item) => String(item.id) === String(req.params.id));
  if (!row) {
    res.status(404);
    throw new Error("Branch not found");
  }
  res.json({ success: true, data: { ...row, workSites: workSites.filter((site) => site.location === row.branchName), employees: employeeAssignments.filter((employee) => employee.currentBranch === row.branchName || employee.newBranch === row.branchName), history: history.filter((item) => String(item.branchId) === String(row.id)) } });
});

export const createBranchSetting = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  if (!req.body.branchName || !req.body.branchCode) {
    res.status(400);
    throw new Error("Branch name and branch code are required");
  }
  if (branches.some((row) => row.branchCode.toLowerCase() === req.body.branchCode.toLowerCase())) {
    res.status(400);
    throw new Error("Branch code already exists");
  }
  const row = { id: Date.now(), ...toBranchPayload(req.body), createdAt: new Date().toISOString().slice(0, 10) };
  branches = [row, ...branches];
  if (hasStore()) await prisma.branch.create({ data: toBranchPayload(req.body) }).catch(() => null);
  await audit(req, row.id, "Branch Created", row.branchName);
  res.status(201).json({ success: true, data: row });
});

export const updateBranchSetting = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const existing = branches.find((row) => String(row.id) === String(req.params.id));
  if (!existing) {
    res.status(404);
    throw new Error("Branch not found");
  }
  if (req.body.branchCode && branches.some((row) => String(row.id) !== String(req.params.id) && row.branchCode.toLowerCase() === req.body.branchCode.toLowerCase())) {
    res.status(400);
    throw new Error("Branch code already exists");
  }
  const next = { ...existing, ...toBranchPayload(req.body, existing) };
  branches = branches.map((row) => String(row.id) === String(req.params.id) ? next : row);
  if (hasStore()) await prisma.branch.update({ where: { id: Number(req.params.id) }, data: toBranchPayload(req.body, existing) }).catch(() => null);
  await audit(req, existing.id, "Branch Updated", next.branchName);
  res.json({ success: true, data: next });
});

export const deleteBranchSetting = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const row = branches.find((item) => String(item.id) === String(req.params.id));
  if (!row) {
    res.status(404);
    throw new Error("Branch not found");
  }
  if (Number(row.employees || 0) > 0) {
    res.status(400);
    throw new Error("Cannot delete branch with active employees");
  }
  branches = branches.filter((item) => String(item.id) !== String(req.params.id));
  if (hasStore()) await prisma.branch.delete({ where: { id: Number(req.params.id) } }).catch(() => null);
  await audit(req, row.id, "Branch Deleted", row.branchName);
  res.json({ success: true });
});

export const activateBranchSetting = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const status = req.route.path.includes("deactivate") ? "Inactive" : "Active";
  branches = branches.map((row) => String(row.id) === String(req.params.id) ? { ...row, status } : row);
  if (hasStore()) await prisma.branch.update({ where: { id: Number(req.params.id) }, data: { status } }).catch(() => null);
  await audit(req, req.params.id, status === "Active" ? "Branch Activated" : "Branch Deactivated", `Branch status changed to ${status}`);
  res.json({ success: true, data: branches.find((row) => String(row.id) === String(req.params.id)) });
});

export const assignBranchManager = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const branchManager = req.body.branchManager || req.body.managerName || "";
  if (!branchManager) {
    res.status(400);
    throw new Error("Branch manager is required");
  }
  branches = branches.map((row) => String(row.id) === String(req.params.id) ? { ...row, branchManager, pendingUpdates: Number(row.pendingUpdates || 0) + 1 } : row);
  if (hasStore()) await prisma.branch.update({ where: { id: Number(req.params.id) }, data: { branchManager } }).catch(() => null);
  await audit(req, req.params.id, "Manager Assigned", branchManager);
  res.json({ success: true, data: branches.find((row) => String(row.id) === String(req.params.id)) });
});

export const assignBranchEmployees = asyncHandler(async (req, res) => {
  ensureManage(req, res);
  const rows = Array.isArray(req.body.employees) ? req.body.employees : [req.body];
  const branch = branches.find((row) => String(row.id) === String(req.params.id));
  const created = rows.map((row, index) => ({ id: Date.now() + index, employeeName: row.employeeName || "Employee", employeeId: row.employeeId || `EMP-${Date.now() + index}`, department: row.department || "", designation: row.designation || "", currentBranch: row.currentBranch || "", newBranch: row.newBranch || branch?.branchName || "", effectiveDate: row.effectiveDate || new Date().toISOString().slice(0, 10), status: row.status || "Assigned" }));
  employeeAssignments = [...created, ...employeeAssignments];
  if (branch) branches = branches.map((row) => String(row.id) === String(req.params.id) ? { ...row, employees: Number(row.employees || 0) + created.length } : row);
  if (hasStore()) await prisma.branchEmployee.createMany({ data: created.map(({ id, ...row }) => row) }).catch(() => null);
  await audit(req, req.params.id, "Employees Assigned", `${created.length} employee(s) assigned`);
  res.status(201).json({ success: true, data: created });
});

export const getBranchSettingHistory = asyncHandler(async (req, res) => {
  ensureView(req, res);
  await loadStore();
  res.json({ success: true, data: history.filter((row) => String(row.branchId) === String(req.params.id)) });
});
