import prisma from "../../config/prisma.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const modules = ["Home", "Workforce", "People", "Attendance", "Payroll", "Recruitment", "Performance", "Reports & Analytics", "Administration", "Live Tracking", "Help Desk", "Notifications", "AI Assistant", "Settings"];
const actions = ["view", "create", "edit", "delete", "approve", "reject", "export", "import", "download", "print", "fullAccess"];
const defaultRoles = ["Super Admin", "Admin", "HR", "Manager", "Employee", "Payroll", "Finance", "Recruiter", "Interviewer", "IT Support", "Auditor"];
const toKey = (value) => String(value || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

let roleRows = defaultRoles.map((roleName, index) => ({
  id: 9700 + index,
  roleId: `ROLE-${String(index + 1).padStart(3, "0")}`,
  roleName,
  description: `${roleName} access profile for HRMS modules.`,
  roleType: index < 5 ? "Default" : "Custom",
  usersAssigned: [2, 4, 8, 14, 52, 5, 3, 6, 9, 4, 2][index],
  permissionCount: roleName === "Super Admin" ? modules.length * actions.length : 18 + index * 3,
  status: "Active",
  createdDate: "2026-07-01",
  lastUpdated: "2026-07-03",
  createdBy: "System",
  lastUpdatedBy: "Admin",
  remarks: "Seeded role for access control.",
  assignedUsers: ["Deepak Kumar", "Priya Sharma", "Nisha Verma"].slice(0, (index % 3) + 1),
  activityHistory: "Role reviewed and permission matrix synced.",
  auditLog: "Initial role permissions generated."
}));

let userAccessRows = [
  ["USR-1001", "Deepak Kumar", "deepak@hrms.com", "Engineering", "Senior Engineer", "Employee", "Active", "2026-07-03 14:15"],
  ["USR-1002", "Priya Sharma", "priya@hrms.com", "Human Resources", "HR Executive", "HR", "Active", "2026-07-03 13:55"],
  ["USR-1003", "Arjun Mehta", "arjun@hrms.com", "Payroll", "Payroll Analyst", "Payroll", "Blocked", "2026-07-02 18:20"],
  ["USR-1004", "Nisha Verma", "nisha@hrms.com", "Finance", "Finance Analyst", "Finance", "Active", "2026-07-03 12:10"],
  ["USR-1005", "Rahul Singh", "rahul@hrms.com", "IT", "IT Support Engineer", "IT Support", "Pending", "2026-07-01 10:45"]
].map(([userId, employeeName, email, department, designation, assignedRole, accessStatus, lastLogin], index) => ({ id: index + 1, userId, employeeName, email, department, designation, assignedRole, accessStatus, lastLogin }));

let accessRequests = [
  { id: 1, requestId: "AR-1001", employeeName: "Rohit Saini", requestedRole: "Manager", reason: "Team lead access required.", requestedDate: "2026-07-03", status: "Pending", approver: "Admin" },
  { id: 2, requestId: "AR-1002", employeeName: "Kavya Rao", requestedRole: "Recruiter", reason: "Hiring panel access.", requestedDate: "2026-07-02", status: "Approved", approver: "HR" },
  { id: 3, requestId: "AR-1003", employeeName: "Mohan Das", requestedRole: "Auditor", reason: "Quarterly audit support.", requestedDate: "2026-07-01", status: "Rejected", approver: "Super Admin" }
];

let auditRows = [
  { id: 1, changedBy: "Admin", whatChanged: "Payroll export permission", oldPermission: "Denied", newPermission: "Allowed", dateTime: "2026-07-03 12:30", ipAddress: "127.0.0.1", device: "Chrome on Windows", moduleAffected: "Payroll" },
  { id: 2, changedBy: "HR Lead", whatChanged: "Employee view permission", oldPermission: "Team", newPermission: "All", dateTime: "2026-07-03 11:20", ipAddress: "127.0.0.1", device: "Chrome on Windows", moduleAffected: "People" },
  { id: 3, changedBy: "Super Admin", whatChanged: "Settings full access", oldPermission: "Off", newPermission: "On", dateTime: "2026-07-02 16:40", ipAddress: "127.0.0.1", device: "Chrome on Windows", moduleAffected: "Settings" }
];
let storedRolePermissions = {};
let storedUserRolePermissions = {};

const notifications = ["Role Created", "Role Updated", "Permission Changed", "User Role Assigned", "User Access Removed", "Access Request Approved", "Access Request Rejected", "Unauthorized Access Attempt"].map((title, id) => ({ id: id + 1, title, message: `${title} event is tracked in access control.` }));
const canManage = (user) => ["super admin", "superadmin", "admin", "hr"].includes((user?.role || "").toLowerCase());
const canDeleteSuperAdmin = (user) => ["super admin", "superadmin"].includes((user?.role || "").toLowerCase());
const hasRoleStore = () => Boolean(prisma.role && prisma.permissionAuditLog);

const ensureAccess = (req, res) => {
  if (canManage(req.user)) return;
  res.status(403);
  throw new Error("You do not have permission to manage roles");
};

const matrixForRole = (roleName = "Employee") => modules.map((moduleName) => {
  const full = ["Super Admin", "Admin"].includes(roleName);
  const hr = roleName === "HR" && ["People", "Attendance", "Leave", "Performance", "Reports & Analytics", "Administration"].includes(moduleName);
  const payroll = ["Payroll", "Finance"].includes(roleName) && ["Payroll", "Reports & Analytics"].includes(moduleName);
  return {
    module: moduleName,
    ...Object.fromEntries(actions.map((action) => [action, full || hr || payroll || (action === "view" && moduleName !== "Settings")]))
  };
});

storedRolePermissions = Object.fromEntries(roleRows.map((role) => [role.id, matrixForRole(role.roleName)]));

const normalizeMatrix = (permissions = []) => modules.map((moduleName) => {
  const moduleKey = toKey(moduleName);
  const found = permissions.find((item) => item.module === moduleKey || item.module === moduleName);
  const allowed = new Set(found?.actions || []);
  const fullAccess = allowed.has("fullAccess") || actions.filter((action) => action !== "fullAccess").every((action) => allowed.has(action));
  return {
    module: moduleName,
    moduleKey,
    ...Object.fromEntries(actions.map((action) => [action, fullAccess || allowed.has(action)])),
    fullAccess
  };
});

const serializeMatrix = (matrix = [], roleId) => matrix.map((row) => ({
  role_id: Number(roleId),
  module: row.moduleKey || toKey(row.module),
  actions: actions.filter((action) => Boolean(row[action]))
}));

const userKey = (userId, roleId) => `${userId || "role"}:${roleId}`;

const permissionCount = (matrix = []) => matrix.reduce((total, row) => total + actions.filter((action) => Boolean(row[action])).length, 0);

const loadDbPermissions = async (roleId) => {
  if (!prisma.rolePermission) return null;
  try {
    const rows = await prisma.rolePermission.findMany({ where: { roleId: Number(roleId) } });
    if (!rows.length) return null;
    return rows.map((row) => ({
      module: row.moduleName,
      actions: actions.filter((action) => Boolean(row[action === "view" ? "canView" : action === "create" ? "canCreate" : action === "edit" ? "canEdit" : action === "delete" ? "canDelete" : action === "approve" ? "canApprove" : action === "reject" ? "canReject" : action === "export" ? "canExport" : action === "import" ? "canImport" : action === "download" ? "canDownload" : action === "print" ? "canPrint" : "fullAccess"]))
    }));
  } catch {
    return null;
  }
};

const loadDbUserRolePermissions = async (userId, roleId) => {
  if (!prisma.userRole || !userId) return null;
  try {
    const row = await prisma.userRole.findFirst({ where: { employeeId: String(userId), roleId: Number(roleId) } });
    return row?.permissions ? normalizeMatrix(row.permissions) : null;
  } catch {
    return null;
  }
};

const saveDbPermissions = async (req, roleId, matrix) => {
  if (!prisma.rolePermission || !prisma.permission) return false;
  try {
    const role = await prisma.role.findUnique({ where: { id: Number(roleId) } });
    if (!role) return false;
    await prisma.rolePermission.deleteMany({ where: { roleId: Number(roleId) } });
    for (const row of matrix) {
      const moduleKey = row.moduleKey || toKey(row.module);
      const permission = await prisma.permission.upsert({
        where: { code: `${moduleKey}:matrix` },
        update: { name: `${row.module} Permission Matrix` },
        create: { code: `${moduleKey}:matrix`, name: `${row.module} Permission Matrix`, description: `Permission matrix for ${row.module}` }
      });
      await prisma.rolePermission.create({
        data: {
          roleId: Number(roleId),
          permissionId: permission.id,
          moduleName: moduleKey,
          canView: Boolean(row.view),
          canCreate: Boolean(row.create),
          canEdit: Boolean(row.edit),
          canDelete: Boolean(row.delete),
          canApprove: Boolean(row.approve),
          canReject: Boolean(row.reject),
          canExport: Boolean(row.export),
          canImport: Boolean(row.import),
          canDownload: Boolean(row.download),
          canPrint: Boolean(row.print),
          fullAccess: Boolean(row.fullAccess)
        }
      });
    }
    if (prisma.permissionAuditLog) {
      await prisma.permissionAuditLog.create({ data: { changedBy: req.user?.name || "User", whatChanged: "Role permissions saved", oldPermission: "Previous matrix", newPermission: "Updated matrix", ipAddress: req.ip || "", device: req.headers["user-agent"] || "", moduleAffected: "Settings" } });
    }
    return true;
  } catch {
    return false;
  }
};

const saveDbUserRolePermissions = async (req, userId, roleId, matrix) => {
  if (!prisma.userRole || !userId) return false;
  try {
    const userRole = await prisma.userRole.findFirst({ where: { employeeId: String(userId), roleId: Number(roleId) } });
    const permissions = serializeMatrix(matrix, roleId);
    if (userRole) {
      await prisma.userRole.update({ where: { id: userRole.id }, data: { permissions, assignedBy: req.user?.name || "User", status: "Active" } });
    } else {
      await prisma.userRole.create({ data: { employeeId: String(userId), roleId: Number(roleId), assignedBy: req.user?.name || "User", status: "Active", permissions } });
    }
    return true;
  } catch {
    return false;
  }
};

const filterRows = (rows, query) => {
  const searchRole = (query.searchRole || "").toLowerCase();
  return rows.filter((row) => (!searchRole || `${row.roleName} ${row.description}`.toLowerCase().includes(searchRole))
    && (!query.roleType || row.roleType === query.roleType)
    && (!query.accessStatus || row.status === query.accessStatus)
    && (!query.permissionLevel || String(row.permissionCount) === query.permissionLevel));
};

const paginate = (rows, query) => {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.max(Number(query.limit) || 10, 1);
  return { rows: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, pages: Math.max(Math.ceil(rows.length / limit), 1) };
};

const addAudit = (req, whatChanged, oldPermission = "-", newPermission = "-") => {
  auditRows = [{ id: Date.now(), changedBy: req.user?.name || "User", whatChanged, oldPermission, newPermission, dateTime: new Date().toLocaleString(), ipAddress: req.ip || "", device: req.headers["user-agent"] || "", moduleAffected: "Settings" }, ...auditRows];
};

export const getRolePermissionDashboard = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  res.json({ success: true, data: {
    summary: {
      totalUsers: userAccessRows.length,
      totalRoles: roleRows.length,
      activeRoles: roleRows.filter((row) => row.status === "Active").length,
      customRoles: roleRows.filter((row) => row.roleType === "Custom").length,
      adminUsers: userAccessRows.filter((row) => ["Admin", "Super Admin"].includes(row.assignedRole)).length,
      pendingAccessRequests: accessRequests.filter((row) => row.status === "Pending").length,
      permissionChangesToday: auditRows.length,
      blockedUsers: userAccessRows.filter((row) => row.accessStatus === "Blocked").length
    },
    defaultRoles,
    modules,
    actions,
    notifications,
    securityRules: ["Prevent removing last Super Admin", "Prevent deleting active role assigned to users", "Require confirmation before role deletion", "Log every permission change", "Prevent unauthorized module access", "Backend permission middleware required"]
  } });
});

export const getRoles = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  res.json({ success: true, data: paginate(filterRows(roleRows, req.query), req.query) });
});

export const getRoleById = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const role = roleRows.find((row) => row.id === Number(req.params.id));
  if (!role) {
    res.status(404);
    throw new Error("Role not found");
  }
  res.json({ success: true, data: { ...role, permissionMatrix: storedRolePermissions[role.id] || matrixForRole(role.roleName), moduleAccess: modules.join(", ") } });
});

export const createRole = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  if (!req.body.roleName) {
    res.status(400);
    throw new Error("Role name is required");
  }
  const row = { id: Date.now(), roleId: `ROLE-${Date.now()}`, roleName: req.body.roleName, description: req.body.description || "", roleType: req.body.roleType || "Custom", usersAssigned: 0, permissionCount: Number(req.body.permissionCount) || 0, status: req.body.status || "Draft", createdDate: new Date().toISOString().slice(0, 10), lastUpdated: new Date().toISOString().slice(0, 10), createdBy: req.user?.name || "User", lastUpdatedBy: req.user?.name || "User", remarks: req.body.remarks || "", assignedUsers: req.body.assignedUsers || [], activityHistory: "Role created.", auditLog: "Role create audit captured." };
  roleRows = [row, ...roleRows];
  addAudit(req, "Role Created", "-", row.roleName);
  res.status(201).json({ success: true, data: row });
});

export const updateRole = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  roleRows = roleRows.map((row) => row.id === Number(req.params.id) ? { ...row, ...req.body, lastUpdated: new Date().toISOString().slice(0, 10), lastUpdatedBy: req.user?.name || "User" } : row);
  addAudit(req, "Role Updated", "Previous role data", "Updated role data");
  res.json({ success: true, data: roleRows.find((row) => row.id === Number(req.params.id)) });
});

export const deleteRole = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const role = roleRows.find((row) => row.id === Number(req.params.id));
  if (!role) {
    res.status(404);
    throw new Error("Role not found");
  }
  if (role.roleName === "Super Admin" && !canDeleteSuperAdmin(req.user)) {
    res.status(403);
    throw new Error("Only Super Admin can delete Super Admin role");
  }
  if (role.status === "Active" && role.usersAssigned > 0) {
    res.status(400);
    throw new Error("Cannot delete active role assigned to users");
  }
  roleRows = roleRows.filter((row) => row.id !== role.id);
  addAudit(req, "Role Deleted", role.roleName, "-");
  res.json({ success: true, data: { deleted: true } });
});

export const assignUsersToRole = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const users = req.body.users || [];
  roleRows = roleRows.map((row) => row.id === Number(req.params.id) ? { ...row, assignedUsers: users, usersAssigned: users.length } : row);
  addAudit(req, "User Role Assigned", "-", `${users.length} users`);
  res.json({ success: true, data: roleRows.find((row) => row.id === Number(req.params.id)) });
});

export const getPermissions = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  res.json({ success: true, data: { modules, actions, matrix: matrixForRole(req.query.roleName) } });
});

export const getRolePermissions = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const role = roleRows.find((row) => row.id === Number(req.params.id));
  if (!role) {
    res.status(404);
    throw new Error("Role not found");
  }
  const selectedUserId = req.query.userId || "";
  const dbUserPermissions = await loadDbUserRolePermissions(selectedUserId, req.params.id);
  const dbPermissions = selectedUserId ? null : await loadDbPermissions(req.params.id);
  const memoryUserPermissions = selectedUserId ? storedUserRolePermissions[userKey(selectedUserId, role.id)] : null;
  const matrix = dbUserPermissions || memoryUserPermissions || (dbPermissions ? normalizeMatrix(dbPermissions) : (storedRolePermissions[role.id] || matrixForRole(role.roleName)));
  storedRolePermissions[role.id] = matrix;
  if (selectedUserId) storedUserRolePermissions[userKey(selectedUserId, role.id)] = matrix;
  res.json({ success: true, data: { role, userId: selectedUserId, modules, actions, matrix, permissions: serializeMatrix(matrix, role.id), permissionCount: permissionCount(matrix) } });
});

export const updateRolePermissions = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const role = roleRows.find((row) => row.id === Number(req.params.id));
  if (!role) {
    res.status(404);
    throw new Error("Role not found");
  }
  const matrix = req.body.matrix || normalizeMatrix(req.body.permissions || []);
  const selectedUserId = req.body.userId || "";
  if (selectedUserId) storedUserRolePermissions[userKey(selectedUserId, role.id)] = matrix;
  else storedRolePermissions[role.id] = matrix;
  const count = permissionCount(matrix);
  if (selectedUserId) {
    await saveDbUserRolePermissions(req, selectedUserId, role.id, matrix);
    userAccessRows = userAccessRows.map((row) => row.userId === selectedUserId ? { ...row, assignedRole: role.roleName, accessStatus: "Active" } : row);
  } else {
    await saveDbPermissions(req, role.id, matrix);
  }
  roleRows = roleRows.map((row) => row.id === Number(req.params.id) ? { ...row, permissionCount: count, lastUpdated: new Date().toISOString().slice(0, 10), lastUpdatedBy: req.user?.name || "User" } : row);
  addAudit(req, selectedUserId ? "User Role Permission Changed" : "Permission Changed", "Old matrix", "New matrix");
  res.json({ success: true, data: { user_id: selectedUserId, role_id: role.id, matrix, permissions: serializeMatrix(matrix, role.id), permissionCount: count } });
});

export const getUserAccess = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  const searchUser = (req.query.searchUser || "").toLowerCase();
  const rows = userAccessRows.filter((row) => (!searchUser || `${row.employeeName} ${row.email}`.toLowerCase().includes(searchUser))
    && (!req.query.department || row.department === req.query.department)
    && (!req.query.accessStatus || row.accessStatus === req.query.accessStatus));
  res.json({ success: true, data: paginate(rows, req.query) });
});

export const updateUserAccess = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  userAccessRows = userAccessRows.map((row) => row.userId === req.params.userId ? { ...row, ...req.body } : row);
  addAudit(req, "User Access Updated", "Previous access", "Updated access");
  res.json({ success: true, data: userAccessRows.find((row) => row.userId === req.params.userId) });
});

export const getAccessRequests = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  res.json({ success: true, data: accessRequests });
});

const transitionRequest = (status) => asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  accessRequests = accessRequests.map((row) => row.id === Number(req.params.id) ? { ...row, status, approver: req.user?.name || row.approver } : row);
  addAudit(req, `Access Request ${status}`, "Pending", status);
  res.json({ success: true, data: accessRequests.find((row) => row.id === Number(req.params.id)) });
});

export const approveAccessRequest = transitionRequest("Approved");
export const rejectAccessRequest = transitionRequest("Rejected");

export const getPermissionAuditLog = asyncHandler(async (req, res) => {
  ensureAccess(req, res);
  res.json({ success: true, data: auditRows });
});

export const checkPermission = (moduleName, action) => (req, res, next) => {
  if (canManage(req.user)) return next();
  const userRole = userAccessRows.find((row) => row.email === req.user?.email)?.assignedRole || req.user?.role || "Employee";
  const role = roleRows.find((row) => row.roleName.toLowerCase() === String(userRole).toLowerCase());
  const row = (role ? storedRolePermissions[role.id] : matrixForRole(userRole)).find((item) => toKey(item.module) === toKey(moduleName));
  if (row?.fullAccess || row?.[action]) return next();
  res.status(403);
  throw new Error(`Permission required: ${moduleName}.${action}`);
};

export const rolePermissionMiddleware = checkPermission;

export const seedRolePermissionStores = async () => {
  if (!hasRoleStore()) return;
};
