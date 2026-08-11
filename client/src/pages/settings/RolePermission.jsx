import jsPDF from "jspdf";
import { Copy, Download, Edit, Eye, Loader2, Printer, Search, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal";
import api from "../../services/api";

const inputClass = "input min-h-[40px]";
const permissionLabels = ["View", "Create", "Edit", "Delete", "Approve", "Reject", "Export", "Import", "Download", "Print", "Full Access"];
const actionKeys = ["view", "create", "edit", "delete", "approve", "reject", "export", "import", "download", "print", "fullAccess"];

const RolePermission = () => {
  const [dashboard, setDashboard] = useState(null);
  const [roles, setRoles] = useState({ rows: [], page: 1, pages: 1 });
  const [users, setUsers] = useState({ rows: [], page: 1, pages: 1 });
  const [requests, setRequests] = useState([]);
  const [audit, setAudit] = useState([]);
  const [filters, setFilters] = useState({ searchRole: "", searchUser: "", department: "", roleType: "", accessStatus: "", permissionLevel: "", dateRange: "", page: 1, limit: 10, sortOrder: "asc" });
  const [detail, setDetail] = useState(null);
  const [draft, setDraft] = useState(null);
  const [assignRole, setAssignRole] = useState(null);
  const [permissionEditor, setPermissionEditor] = useState({ role: null, user: null, assigned: false, matrix: [], savedMatrix: [], loading: false, saving: false });
  const [confirm, setConfirm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  const notify = (message, type = "success") => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== "")).toString();
      const [dashRes, rolesRes, usersRes, requestsRes, auditRes] = await Promise.all([
        api.get(`/settings/role-permission/dashboard?${query}`),
        api.get(`/settings/roles?${query}`),
        api.get(`/settings/user-access?${query}`),
        api.get("/settings/access-requests"),
        api.get("/settings/permission-audit-log")
      ]);
      setDashboard(dashRes.data.data);
      setRoles(rolesRes.data.data);
      setUsers(usersRes.data.data);
      setRequests(requestsRes.data.data);
      setAudit(auditRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [filters.page, filters.department, filters.roleType, filters.accessStatus, filters.permissionLevel, filters.dateRange, filters.sortOrder]);

  const roleRows = useMemo(() => (roles.rows || []).filter((row) => `${row.roleName} ${row.description}`.toLowerCase().includes(filters.searchRole.toLowerCase())), [roles.rows, filters.searchRole]);
  const userRows = useMemo(() => (users.rows || []).filter((row) => `${row.employeeName} ${row.email}`.toLowerCase().includes(filters.searchUser.toLowerCase())), [users.rows, filters.searchUser]);

  const showRole = async (row) => {
    try {
      const response = await api.get(`/settings/roles/${row.id}`);
      setDetail(response.data.data);
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const saveRole = async (status = draft?.status || "Active") => {
    if (!draft?.roleName?.trim()) {
      notify("Role name is required", "error");
      return;
    }
    try {
      const payload = { ...draft, status };
      if (draft.id) await api.put(`/settings/roles/${draft.id}`, payload);
      else await api.post("/settings/roles", payload);
      notify(status === "Draft" ? "Role draft saved" : "Role updated");
      setDraft(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteRole = async (row) => {
    try {
      await api.delete(`/settings/roles/${row.id}`);
      notify("Role deleted");
      setConfirm(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
      setConfirm(null);
    }
  };

  const assignUsers = async (usersList) => {
    try {
      await api.post(`/settings/roles/${assignRole.id}/assign-users`, { users: usersList });
      notify("User role assigned");
      setAssignRole(null);
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const updateUser = async (row, patch) => {
    try {
      await api.put(`/settings/user-access/${row.userId}`, patch);
      notify(patch.accessStatus === "Blocked" ? "User blocked" : "User access updated");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const transitionRequest = async (row, action) => {
    try {
      await api.post(`/settings/access-requests/${row.id}/${action}`);
      notify(action === "approve" ? "Access request approved" : "Access request rejected");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const loadPermissions = async (row, user = permissionEditor.user) => {
    setPermissionEditor((state) => ({ ...state, role: row, user, assigned: Boolean(user), loading: true }));
    try {
      const suffix = user?.userId ? `?userId=${encodeURIComponent(user.userId)}` : "";
      const response = await api.get(`/settings/roles/${row.id}/permissions${suffix}`);
      const matrix = response.data.data.matrix || [];
      setPermissionEditor({ role: response.data.data.role || row, user, assigned: Boolean(user), matrix, savedMatrix: structuredClone(matrix), loading: false, saving: false });
      notify(user ? `Loaded permissions for ${user.employeeName}` : `Loaded permissions for ${row.roleName}`);
    } catch (err) {
      notify(err.message, "error");
      setPermissionEditor((state) => ({ ...state, loading: false }));
    }
  };

  const assignRoleForMatrix = async () => {
    if (!permissionEditor.role || !permissionEditor.user) {
      notify("Select role and user first", "error");
      return;
    }
    await loadPermissions(permissionEditor.role, permissionEditor.user);
    notify(`${permissionEditor.role.roleName} assigned to ${permissionEditor.user.employeeName}`);
  };

  const savePermissions = async () => {
    if (!permissionEditor.role) {
      notify("Select a role first", "error");
      return;
    }
    setPermissionEditor((state) => ({ ...state, saving: true }));
    try {
      const permissions = permissionEditor.matrix.map((row) => ({ role_id: permissionEditor.role.id, module: row.moduleKey || row.module.toLowerCase().replaceAll(" ", "_"), actions: actionKeys.filter((key) => row[key]) }));
      await api.put(`/settings/roles/${permissionEditor.role.id}/permissions`, { userId: permissionEditor.user?.userId, matrix: permissionEditor.matrix, permissions });
      setPermissionEditor({ role: null, user: null, assigned: false, matrix: [], savedMatrix: [], loading: false, saving: false });
      notify("Permissions saved");
      loadAll();
    } catch (err) {
      notify(err.message, "error");
      setPermissionEditor((state) => ({ ...state, saving: false }));
    }
  };

  const resetPermissions = () => {
    setPermissionEditor((state) => ({ ...state, matrix: state.matrix.map((row) => ({ ...row, ...Object.fromEntries(actionKeys.map((key) => [key, false])) })) }));
    notify("Permissions reset");
  };

  if (loading) return <div className="grid min-h-[calc(100vh-160px)] place-items-center bg-[#f4f4f4]"><Loader2 className="animate-spin text-[#0f62fe]" size={34} /></div>;
  if (error) return <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-6"><div className="carbon-panel text-center"><p className="font-bold text-red-700">{error}</p><button className="btn-primary mt-4" onClick={loadAll}>Retry</button></div></div>;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-[#f4f4f4] p-4 md:p-6">
      {toast && <div className={`fixed right-4 top-20 z-50 border px-4 py-3 text-sm font-bold shadow ${toast.type === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{toast.message}</div>}
      <div className="mx-auto max-w-7xl space-y-4">
        <Header onCreate={() => setDraft({ roleName: "", description: "", roleType: "Custom", status: "Active", remarks: "" })} />
        <Summary cards={dashboard?.summary} />
        <DefaultRoles rows={dashboard?.defaultRoles || []} />
        <Filters filters={filters} setFilters={setFilters} roles={roles.rows || []} users={users.rows || []} onSearch={loadAll} />
        <RoleTable rows={roleRows} page={roles.page} pages={roles.pages} setFilters={setFilters} onView={showRole} onEdit={setDraft} onEditPermissions={loadPermissions} onDuplicate={(row) => setDraft({ ...row, id: null, roleName: `${row.roleName} Copy` })} onAssign={setAssignRole} onToggle={(row) => setConfirm({ title: `${row.status === "Active" ? "Deactivate" : "Activate"} role?`, action: () => saveToggle(row, notify, loadAll, setConfirm) })} onDelete={(row) => setConfirm({ title: "Delete role?", action: () => deleteRole(row) })} />
        <PermissionMatrix roles={roleRows} users={userRows} editor={permissionEditor} setEditor={setPermissionEditor} onRoleSelect={(roleId) => { const row = roleRows.find((item) => String(item.id) === String(roleId)); setPermissionEditor((state) => ({ ...state, role: row || null, assigned: false, matrix: [], savedMatrix: [] })); }} onUserSelect={(userId) => { const user = userRows.find((item) => String(item.userId) === String(userId)); setPermissionEditor((state) => ({ ...state, user: user || null, assigned: false, matrix: [], savedMatrix: [] })); }} onAssignRole={assignRoleForMatrix} onSave={savePermissions} onReset={resetPermissions} />
        <UserAccess rows={userRows} onUpdate={updateUser} />
        <AccessRequests rows={requests} onApprove={(row) => transitionRequest(row, "approve")} onReject={(row) => transitionRequest(row, "reject")} onView={(row) => notify(`${row.requestId}: ${row.reason}`)} />
        <AuditLog rows={audit} />
        <Notifications rows={dashboard?.notifications || []} />
        <SecurityRules rows={dashboard?.securityRules || []} />
        <AccessPanel />
      </div>
      {detail && <RoleDetail row={detail} onClose={() => setDetail(null)} onEdit={() => { setDraft(detail); setDetail(null); }} onAssign={() => { setAssignRole(detail); setDetail(null); }} onDuplicate={() => setDraft({ ...detail, id: null, roleName: `${detail.roleName} Copy` })} />}
      {draft && <RoleForm role={draft} setRole={setDraft} users={users.rows || []} onSave={() => saveRole("Active")} onDraft={() => saveRole("Draft")} onClose={() => setDraft(null)} />}
      {assignRole && <AssignModal role={assignRole} users={users.rows || []} onClose={() => setAssignRole(null)} onSave={assignUsers} />}
      {confirm && <Modal title={confirm.title} onClose={() => setConfirm(null)}><p className="text-sm font-semibold text-slate-600">Please confirm this access control action.</p><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-primary" onClick={confirm.action}>Confirm</button></div></Modal>}
    </div>
  );
};

const saveToggle = async (row, notify, loadAll, setConfirm) => { try { await api.put(`/settings/roles/${row.id}`, { status: row.status === "Active" ? "Inactive" : "Active" }); notify("Role updated"); loadAll(); } catch (err) { notify(err.message, "error"); } finally { setConfirm(null); } };
const Header = ({ onCreate }) => <section className="carbon-panel"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-[#0f62fe]">Administration</p><h1 className="mt-1 text-2xl font-black">Role & Permission</h1><p className="mt-1 text-sm font-semibold text-slate-600">Manage user roles, module access, permissions, access controls, and security rules.</p></div><button className="btn-primary" onClick={onCreate}><ShieldCheck size={16} /> Create Role</button></div></section>;
const Summary = ({ cards = {} }) => <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Users", cards.totalUsers], ["Total Roles", cards.totalRoles], ["Active Roles", cards.activeRoles], ["Custom Roles", cards.customRoles], ["Admin Users", cards.adminUsers], ["Pending Access Requests", cards.pendingAccessRequests], ["Permission Changes Today", cards.permissionChangesToday], ["Blocked Users", cards.blockedUsers]].map(([label, value]) => <div className="carbon-tile" key={label}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-3 text-2xl font-black">{value ?? 0}</p></div>)}</section>;
const DefaultRoles = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Default Roles</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{rows.map((role) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={role}>{role}</div>)}</div></section>;
const Filters = ({ filters, setFilters, roles, users, onSearch }) => <section className="carbon-panel"><h2 className="carbon-title">Filters</h2><div className="mt-3 grid gap-3 md:grid-cols-4 xl:grid-cols-7"><label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className={inputClass} style={{ paddingLeft: "2.25rem" }} placeholder="Search Role" value={filters.searchRole} onChange={(e) => setFilters((f) => ({ ...f, searchRole: e.target.value }))} /></label><label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} /><input className={inputClass} style={{ paddingLeft: "2.25rem" }} placeholder="Search User" value={filters.searchUser} onChange={(e) => setFilters((f) => ({ ...f, searchUser: e.target.value }))} /></label><select className={inputClass} value={filters.department} onChange={(e) => setFilters((f) => ({ ...f, department: e.target.value }))}><option value="">Department</option>{[...new Set(users.map((row) => row.department).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.roleType} onChange={(e) => setFilters((f) => ({ ...f, roleType: e.target.value }))}><option value="">Role Type</option>{[...new Set(roles.map((row) => row.roleType).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select><select className={inputClass} value={filters.accessStatus} onChange={(e) => setFilters((f) => ({ ...f, accessStatus: e.target.value }))}><option value="">Access Status</option><option>Active</option><option>Inactive</option><option>Blocked</option><option>Pending</option></select><select className={inputClass} value={filters.permissionLevel} onChange={(e) => setFilters((f) => ({ ...f, permissionLevel: e.target.value }))}><option value="">Permission Level</option><option>View Only</option><option>Limited Access</option><option>Standard Access</option><option>Full Access</option></select><input className={inputClass} placeholder="Date Range" value={filters.dateRange} onChange={(e) => setFilters((f) => ({ ...f, dateRange: e.target.value }))} /></div><button className="btn-soft mt-3" onClick={onSearch}>Apply Search</button></section>;
const RoleTable = ({ rows, page, pages, setFilters, onView, onEdit, onEditPermissions, onDuplicate, onAssign, onToggle, onDelete }) => <section className="carbon-panel overflow-hidden"><div className="flex justify-between gap-2"><h2 className="carbon-title">Role Table</h2><button className="btn-soft" onClick={() => setFilters((f) => ({ ...f, sortOrder: f.sortOrder === "asc" ? "desc" : "asc" }))}>Sort</button></div><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Role ID", "Role Name", "Description", "Users Assigned", "Permission Count", "Status", "Created Date", "Last Updated", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.roleId}</td><td className="px-3 py-3">{row.roleName}</td><td className="px-3 py-3">{row.description}</td><td className="px-3 py-3">{row.usersAssigned}</td><td className="px-3 py-3">{row.permissionCount}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.createdDate}</td><td className="px-3 py-3">{row.lastUpdated}</td><td className="px-3 py-3"><div className="flex gap-1"><button title="View" className="btn-soft px-2" onClick={() => onView(row)}><Eye size={14} /></button><button title="Edit" className="btn-soft px-2" onClick={() => onEdit(row)}><Edit size={14} /></button><button className="btn-soft px-2" onClick={() => onEditPermissions(row)}>Edit Permissions</button><button title="Duplicate" className="btn-soft px-2" onClick={() => onDuplicate(row)}><Copy size={14} /></button><button title="Assign Users" className="btn-soft px-2" onClick={() => onAssign(row)}><UserPlus size={14} /></button><button className="btn-soft px-2" onClick={() => onToggle(row)}>{row.status === "Active" ? "Deactivate" : "Activate"}</button><button title="Delete" className="btn-soft px-2" onClick={() => onDelete(row)}><Trash2 size={14} /></button></div></td></tr>) : <tr><td className="px-3 py-8 text-center text-slate-500" colSpan="9">No roles found</td></tr>}</tbody></table></div><Pager page={page} pages={pages} setFilters={setFilters} /></section>;
const PermissionMatrix = ({ roles, users, editor, setEditor, onRoleSelect, onUserSelect, onAssignRole, onSave, onReset }) => {
  const selectedCount = editor.matrix.reduce((total, row) => total + actionKeys.filter((key) => row[key]).length, 0);
  const allChecked = editor.matrix.length > 0 && editor.matrix.every((row) => actionKeys.every((key) => row[key]));
  const isActive = Boolean(editor.role && editor.user && editor.assigned);
  const setMatrix = (matrix) => setEditor((state) => ({ ...state, matrix }));
  const setRow = (index, key, checked) => {
    if (!isActive) return;
    setMatrix(editor.matrix.map((row, rowIndex) => {
      if (rowIndex !== index) return row;
      if (key === "fullAccess") return { ...row, ...Object.fromEntries(actionKeys.map((action) => [action, checked])) };
      const next = { ...row, [key]: checked };
      const rowFull = actionKeys.filter((action) => action !== "fullAccess").every((action) => next[action]);
      return { ...next, fullAccess: rowFull };
    }));
  };
  const setGlobal = (checked) => {
    if (!isActive) return;
    setMatrix(editor.matrix.map((row) => ({ ...row, ...Object.fromEntries(actionKeys.map((key) => [key, checked])) })));
  };

  return (
    <section className="carbon-panel overflow-hidden">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="carbon-title">Permission Matrix</h2>
          <p className="mt-1 text-sm font-semibold text-slate-600">Select a role and user, assign role, then edit module actions.</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:flex xl:items-center">
          <select className={inputClass} value={editor.role?.id || ""} onChange={(event) => onRoleSelect(event.target.value)}>
            <option value="">Select Role</option>
            {roles.map((role) => <option key={role.id} value={role.id}>{role.roleName}</option>)}
          </select>
          <select className={inputClass} value={editor.user?.userId || ""} onChange={(event) => onUserSelect(event.target.value)}>
            <option value="">Assign User</option>
            {users.map((user) => <option key={user.userId} value={user.userId}>{user.employeeName} - {user.department}</option>)}
          </select>
          <div className="border border-slate-200 bg-white px-3 py-2 text-sm font-bold">{selectedCount} selected</div>
          <label className="flex min-h-10 items-center gap-2 border border-slate-200 bg-white px-3 text-sm font-bold"><input type="checkbox" checked={allChecked} disabled={!isActive || !editor.matrix.length} onChange={(event) => setGlobal(event.target.checked)} /> Global Full Access</label>
          <button className="btn-soft" disabled={!isActive || !editor.matrix.length} onClick={onReset}>Reset</button>
          <button className="btn-soft" disabled={!editor.role || !editor.user || editor.loading} onClick={onAssignRole}>Assign Role</button>
          <button className="btn-primary" disabled={!isActive || editor.saving} onClick={onSave}>{editor.saving ? "Saving..." : "Save Permissions"}</button>
        </div>
      </div>
      {!isActive && <div className="mt-3 border border-[#0f62fe] bg-[#edf5ff] p-3 text-sm font-bold text-[#0f62fe]">Select a role and user, then click Assign Role to activate permission editing.</div>}
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-center text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3 text-left">Module</th>{permissionLabels.map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead>
          <tbody>{editor.loading ? <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan={12}>Loading permissions...</td></tr> : editor.matrix.length ? editor.matrix.map((row, index) => <tr className="border-t border-slate-100" key={row.module}><td className="px-3 py-3 text-left font-bold">{row.module}</td>{actionKeys.map((key) => <td className="px-3 py-3" key={key}><input type="checkbox" disabled={!isActive} checked={Boolean(row[key])} onChange={(event) => setRow(index, key, event.target.checked)} /></td>)}</tr>) : <tr><td className="px-3 py-8 text-center font-bold text-slate-500" colSpan={12}>Assign a user to a role to load permissions.</td></tr>}</tbody>
        </table>
      </div>
    </section>
  );
};
const UserAccess = ({ rows, onUpdate }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">User Access Management</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["User ID", "Employee Name", "Email", "Department", "Designation", "Assigned Role", "Access Status", "Last Login", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.userId}><td className="px-3 py-3 font-bold">{row.userId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.email}</td><td className="px-3 py-3">{row.department}</td><td className="px-3 py-3">{row.designation}</td><td className="px-3 py-3">{row.assignedRole}</td><td className="px-3 py-3 font-bold">{row.accessStatus}</td><td className="px-3 py-3">{row.lastLogin}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onUpdate(row, { assignedRole: "Employee", accessStatus: "Active" })}>Assign Role</button><button className="btn-soft px-2" onClick={() => onUpdate(row, { assignedRole: "Manager" })}>Change Role</button><button className="btn-soft px-2" onClick={() => onUpdate(row, { accessStatus: "Removed" })}>Remove Access</button><button className="btn-soft px-2" onClick={() => onUpdate(row, { accessStatus: row.accessStatus === "Blocked" ? "Active" : "Blocked" })}>{row.accessStatus === "Blocked" ? "Unblock" : "Block"}</button><button className="btn-soft px-2" onClick={() => onUpdate(row, { assignedRole: "Employee" })}>Reset</button></div></td></tr>)}</tbody></table></div></section>;
const AccessRequests = ({ rows, onApprove, onReject, onView }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Access Requests</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Request ID", "Employee Name", "Requested Role", "Reason", "Requested Date", "Status", "Approver", "Actions"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.requestId}</td><td className="px-3 py-3">{row.employeeName}</td><td className="px-3 py-3">{row.requestedRole}</td><td className="px-3 py-3">{row.reason}</td><td className="px-3 py-3">{row.requestedDate}</td><td className="px-3 py-3 font-bold">{row.status}</td><td className="px-3 py-3">{row.approver}</td><td className="px-3 py-3"><div className="flex gap-1"><button className="btn-soft px-2" onClick={() => onView(row)}>View</button><button className="btn-soft px-2" onClick={() => onApprove(row)}>Approve</button><button className="btn-soft px-2" onClick={() => onReject(row)}>Reject</button></div></td></tr>)}</tbody></table></div></section>;
const AuditLog = ({ rows }) => <section className="carbon-panel overflow-hidden"><h2 className="carbon-title">Audit Log</h2><div className="mt-3 overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Who Changed", "What Changed", "Old Permission", "New Permission", "Date and Time", "IP Address", "Device", "Module Affected"].map((item) => <th className="px-3 py-3" key={item}>{item}</th>)}</tr></thead><tbody>{rows.map((row) => <tr className="border-t border-slate-100" key={row.id}><td className="px-3 py-3 font-bold">{row.changedBy}</td><td className="px-3 py-3">{row.whatChanged}</td><td className="px-3 py-3">{row.oldPermission}</td><td className="px-3 py-3">{row.newPermission}</td><td className="px-3 py-3">{row.dateTime}</td><td className="px-3 py-3">{row.ipAddress}</td><td className="px-3 py-3">{row.device}</td><td className="px-3 py-3">{row.moduleAffected}</td></tr>)}</tbody></table></div></section>;
const Notifications = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Notifications</h2><div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">{rows.map((row) => <div className="border border-slate-200 bg-white p-3" key={row.id}><p className="font-bold">{row.title}</p><p className="text-xs font-semibold text-slate-500">{row.message}</p></div>)}</div></section>;
const SecurityRules = ({ rows }) => <section className="carbon-panel"><h2 className="carbon-title">Security Rules</h2><div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{rows.map((row) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={row}>{row}</div>)}</div></section>;
const AccessPanel = () => <section className="carbon-panel"><h2 className="carbon-title">Role Based Access</h2><div className="mt-3 grid gap-3 md:grid-cols-5">{["Super Admin: Full control", "Admin: Manage roles except Super Admin", "HR: View and assign employee roles if allowed", "Manager: No role management unless allowed", "Employee: No access"].map((item) => <div className="border border-[#e0e0e0] bg-white p-3 text-sm font-bold" key={item}>{item}</div>)}</div></section>;
const Pager = ({ page, pages, setFilters }) => <div className="mt-4 flex justify-end gap-2"><button className="btn-soft" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button><span className="text-sm font-bold">Page {page} of {pages}</span><button className="btn-soft" disabled={page >= pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button></div>;
const RoleDetail = ({ row, onClose, onEdit, onAssign, onDuplicate }) => <Modal title="Role Details" onClose={onClose}><div className="grid gap-3 md:grid-cols-2"><Info label="Role Information" value={`${row.roleName} - ${row.description}`} /><Info label="Assigned Users" value={(row.assignedUsers || []).join(", ")} /><Info label="Permission Matrix" value={`${row.permissionCount} permissions`} /><Info label="Module Access" value={row.moduleAccess} /><Info label="Created By" value={row.createdBy} /><Info label="Last Updated By" value={row.lastUpdatedBy} /><Info label="Activity History" value={row.activityHistory} /><Info label="Audit Log" value={row.auditLog} /></div><div className="mt-5 flex flex-wrap justify-end gap-2"><button className="btn-soft" onClick={onEdit}>Edit Role</button><button className="btn-soft" onClick={onAssign}>Assign Users</button><button className="btn-soft" onClick={onDuplicate}>Duplicate Role</button><button className="btn-primary" onClick={() => makePdf(row).save(`${row.roleName}.pdf`)}><Download size={16} /> Download PDF</button><button className="btn-soft" onClick={() => window.print()}><Printer size={16} /> Print</button></div></Modal>;
const RoleForm = ({ role, setRole, onSave, onDraft, onClose }) => {
  const resetRole = () => setRole({ roleName: "", description: "", roleType: "Default", status: "Active", permissions: [], assignedUsers: [], permissionCount: 0, remarks: "" });

  return (
    <Modal title={role.id ? "Edit Role" : "Create Role"} onClose={onClose}>
      <div className="grid gap-3 md:grid-cols-2">
        <input className={inputClass} placeholder="Role Name" value={role.roleName || ""} onChange={(e) => setRole((r) => ({ ...r, roleName: e.target.value }))} />
        <input className={inputClass} placeholder="Role Description" value={role.description || ""} onChange={(e) => setRole((r) => ({ ...r, description: e.target.value }))} />
        <select className={inputClass} value={role.roleType || "Default"} onChange={(e) => setRole((r) => ({ ...r, roleType: e.target.value }))}><option>Default</option><option>Custom</option></select>
        <select className={inputClass} value={role.status || "Active"} onChange={(e) => setRole((r) => ({ ...r, status: e.target.value }))}><option>Active</option><option>Inactive</option><option>Draft</option></select>
        <textarea className={`${inputClass} min-h-[60px] resize-y md:col-span-2`} placeholder="Remarks" value={role.remarks || ""} onChange={(e) => setRole((r) => ({ ...r, remarks: e.target.value }))} />
      </div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="btn-soft" onClick={resetRole}>Reset</button>
        <button className="btn-soft" onClick={onClose}>Cancel</button>
        <button className="btn-soft" onClick={onDraft}>Save Draft</button>
        <button className="btn-primary" onClick={onSave}>Save Role</button>
      </div>
    </Modal>
  );
};
const AssignModal = ({ role, users, onClose, onSave }) => { const [selected, setSelected] = useState(role.assignedUsers || []); return <Modal title="Assign Users" onClose={onClose}><div className="grid gap-2">{users.map((user) => <label className="flex items-center gap-2 border border-slate-200 bg-white p-3" key={user.userId}><input type="checkbox" checked={selected.includes(user.employeeName)} onChange={(e) => setSelected((items) => e.target.checked ? [...items, user.employeeName] : items.filter((item) => item !== user.employeeName))} /><span className="font-bold">{user.employeeName}</span><span className="text-sm text-slate-500">{user.email}</span></label>)}</div><div className="mt-5 flex justify-end gap-2"><button className="btn-soft" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={() => onSave(selected)}>Assign Users</button></div></Modal>; };
const Info = ({ label, value }) => <div className="border border-slate-200 bg-white p-3"><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="mt-1 font-bold">{value || "Not updated"}</p></div>;
const makePdf = (row) => { const pdf = new jsPDF(); pdf.setFontSize(14); pdf.text("AlishbaTech Human Resource", 14, 15); pdf.setFontSize(11); pdf.text(`Role & Permission - ${row.roleName}`, 14, 25); pdf.text(`Users: ${row.usersAssigned} | Permissions: ${row.permissionCount} | Status: ${row.status}`, 14, 35); return pdf; };

export default RolePermission;
