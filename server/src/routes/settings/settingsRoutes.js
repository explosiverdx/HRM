import express from "express";
import {
  exportAuditLogs,
  getAuditLogById,
  getAuditLoginHistory,
  getAuditLogs,
  getAuditLogsDashboard,
  getAuditReport,
  getAuditSecurityAlerts
} from "../../controllers/settings/auditLogsController.js";
import {
  activateBranchSetting,
  assignBranchEmployees,
  assignBranchManager,
  createBranchSetting,
  deleteBranchSetting,
  getBranchSettingById,
  getBranchSettingHistory,
  getBranchSettings,
  getBranchSettingsDashboard,
  updateBranchSetting
} from "../../controllers/settings/branchSettingsController.js";
import {
  approveCompanyProfile,
  createCompanyContact,
  createCompanyDocument,
  deleteCompanyContact,
  deleteCompanyDocument,
  deleteCompanyLogo,
  getCompanyContacts,
  getCompanyDocuments,
  getCompanyProfile,
  getCompanyProfileDashboard,
  getCompanyProfileHistory,
  rejectCompanyProfile,
  updateCompanyContact,
  updateCompanyLogo,
  updateCompanyProfile
} from "../../controllers/settings/companyProfileController.js";
import {
  createNotificationRule,
  deleteNotificationRule,
  getNotificationHistory,
  getNotificationPreferences,
  getNotificationRules,
  getNotificationSettings,
  getNotificationSettingsDashboard,
  getNotificationTemplates,
  sendTestNotification,
  updateNotificationPreferences,
  updateNotificationRule,
  updateNotificationSettings,
  updateNotificationTemplate
} from "../../controllers/settings/notificationSettingsController.js";
import {
  approveAccessRequest,
  assignUsersToRole,
  createRole,
  deleteRole,
  getAccessRequests,
  getPermissionAuditLog,
  getPermissions,
  getRoleById,
  getRolePermissions,
  getRolePermissionDashboard,
  getRoles,
  getUserAccess,
  rejectAccessRequest,
  updateRole,
  updateRolePermissions,
  updateUserAccess
} from "../../controllers/settings/rolePermissionController.js";
import {
  getThemePreference,
  resetThemePreference,
  updateThemePreference
} from "../../controllers/settings/themeController.js";
import { protect } from "../../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/theme", getThemePreference);
router.put("/theme", updateThemePreference);
router.post("/theme/reset", resetThemePreference);
router.get("/audit-logs/dashboard", getAuditLogsDashboard);
router.get("/audit-logs/login-history", getAuditLoginHistory);
router.get("/audit-logs/security-alerts", getAuditSecurityAlerts);
router.post("/audit-logs/export", exportAuditLogs);
router.get("/audit-logs/report", getAuditReport);
router.get("/audit-logs/:id", getAuditLogById);
router.get("/audit-logs", getAuditLogs);
router.get("/branch-settings/dashboard", getBranchSettingsDashboard);
router.get("/branch-settings", getBranchSettings);
router.get("/branch-settings/:id/history", getBranchSettingHistory);
router.get("/branch-settings/:id", getBranchSettingById);
router.post("/branch-settings", createBranchSetting);
router.put("/branch-settings/:id", updateBranchSetting);
router.delete("/branch-settings/:id", deleteBranchSetting);
router.post("/branch-settings/:id/activate", activateBranchSetting);
router.post("/branch-settings/:id/deactivate", activateBranchSetting);
router.post("/branch-settings/:id/assign-manager", assignBranchManager);
router.post("/branch-settings/:id/assign-employees", assignBranchEmployees);
router.get("/notification-settings/dashboard", getNotificationSettingsDashboard);
router.get("/notification-settings", getNotificationSettings);
router.put("/notification-settings", updateNotificationSettings);
router.get("/notification-rules", getNotificationRules);
router.post("/notification-rules", createNotificationRule);
router.put("/notification-rules/:id", updateNotificationRule);
router.delete("/notification-rules/:id", deleteNotificationRule);
router.get("/notification-templates", getNotificationTemplates);
router.put("/notification-templates/:id", updateNotificationTemplate);
router.get("/notification-history", getNotificationHistory);
router.post("/test-notification", sendTestNotification);
router.get("/notification-preferences", getNotificationPreferences);
router.put("/notification-preferences", updateNotificationPreferences);
router.get("/company-profile/dashboard", getCompanyProfileDashboard);
router.get("/company-profile", getCompanyProfile);
router.put("/company-profile", updateCompanyProfile);
router.post("/company-profile/logo", updateCompanyLogo);
router.delete("/company-profile/logo", deleteCompanyLogo);
router.get("/company-profile/documents", getCompanyDocuments);
router.post("/company-profile/documents", createCompanyDocument);
router.delete("/company-profile/documents/:id", deleteCompanyDocument);
router.get("/company-profile/contacts", getCompanyContacts);
router.post("/company-profile/contacts", createCompanyContact);
router.put("/company-profile/contacts/:id", updateCompanyContact);
router.delete("/company-profile/contacts/:id", deleteCompanyContact);
router.get("/company-profile/history", getCompanyProfileHistory);
router.post("/company-profile/:id/approve", approveCompanyProfile);
router.post("/company-profile/:id/reject", rejectCompanyProfile);
router.get("/role-permission/dashboard", getRolePermissionDashboard);
router.get("/roles", getRoles);
router.get("/roles/:id/permissions", getRolePermissions);
router.get("/roles/:id", getRoleById);
router.post("/roles", createRole);
router.put("/roles/:id", updateRole);
router.delete("/roles/:id", deleteRole);
router.post("/roles/:id/assign-users", assignUsersToRole);
router.get("/permissions", getPermissions);
router.put("/roles/:id/permissions", updateRolePermissions);
router.get("/user-access", getUserAccess);
router.put("/user-access/:userId", updateUserAccess);
router.get("/access-requests", getAccessRequests);
router.post("/access-requests/:id/approve", approveAccessRequest);
router.post("/access-requests/:id/reject", rejectAccessRequest);
router.get("/permission-audit-log", getPermissionAuditLog);

export default router;
