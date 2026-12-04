import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Key,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Lock,
  Info,
  ArrowUpRight,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  UserPlus,
  UserCheck,
  UserMinus,
  Users,
  Mail,
  Phone,
  Filter,
  Check,
  AlertCircle,
} from 'lucide-react';
import { RolePermissionRule, AuditLogItem, StaffMember } from '../types';
import { AdminApi } from '../api';

interface Props {
  roles: RolePermissionRule[];
  auditLogs: AuditLogItem[];
  currentRole: RolePermissionRule['roleName'];
  onChangeRole: (role: RolePermissionRule['roleName']) => void;
  staff?: StaffMember[];
  backendConnected?: boolean;
  onRefreshRbac?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

const MATRIX_CAPABILITY_PERMS: {
  key: keyof Pick<
    RolePermissionRule,
    | 'canViewCostPrice'
    | 'canEditStock'
    | 'canApproveRefunds'
    | 'canViewSalary'
    | 'canExportReports'
    | 'canManageUsers'
  >;
  label: string;
  permId: string;
  altPermIds?: string[];
}[] = [
  {
    key: 'canViewCostPrice',
    label: 'View Landed Cost',
    permId: 'perm_procurement_view',
    altPermIds: ['perm_accounting_view'],
  },
  {
    key: 'canEditStock',
    label: 'Edit Stock Levels',
    permId: 'perm_inventory_edit',
  },
  {
    key: 'canApproveRefunds',
    label: 'Approve Refunds',
    permId: 'perm_retail_pos_approve',
    altPermIds: ['perm_servicing_approve'],
  },
  {
    key: 'canViewSalary',
    label: 'View Staff Salaries',
    permId: 'perm_hr_view',
  },
  {
    key: 'canExportReports',
    label: 'Export Reports',
    permId: 'perm_accounting_export',
  },
  {
    key: 'canManageUsers',
    label: 'Manage Users',
    permId: 'perm_users_edit',
    altPermIds: ['perm_users_create'],
  },
];

export function RbacSecurityModule({
  roles,
  auditLogs,
  currentRole,
  onChangeRole,
  staff = [],
  backendConnected = true,
  onRefreshRbac,
  showToast,
}: Props) {
  const [subTab, setSubTab] = useState<'matrix' | 'assignments' | 'audit'>('matrix');
  const [search, setSearch] = useState('');
  const [assignmentSearch, setAssignmentSearch] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [togglingCell, setTogglingCell] = useState<string | null>(null);

  // Catalog of all 60 modular permissions
  const [permissionsByModule, setPermissionsByModule] = useState<Record<string, any[]>>({});

  // Staff & User Role Assignments
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedRoleForAssign, setSelectedRoleForAssign] = useState<RolePermissionRule | null>(null);
  const [selectedUserForAssign, setSelectedUserForAssign] = useState<string | null>(null);
  const [assignRoleFilter, setAssignRoleFilter] = useState<string>('all');
  const [confirmUnassign, setConfirmUnassign] = useState<any | null>(null);
  const [unassigning, setUnassigning] = useState(false);

  // Add / Edit / Delete modal states
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RolePermissionRule | null>(null);
  const [confirmDeleteRole, setConfirmDeleteRole] = useState<RolePermissionRule | null>(null);
  const [deletingRole, setDeletingRole] = useState(false);

  const loadPermissionsCatalog = useCallback(async () => {
    if (!backendConnected) return;
    const data = await AdminApi.getRbacPermissions();
    if (data?.byModule) {
      setPermissionsByModule(data.byModule);
    }
  }, [backendConnected]);

  const loadAssignments = useCallback(async () => {
    if (!backendConnected) return;
    setLoadingAssignments(true);
    try {
      const data = await AdminApi.getRbacAssignments();
      if (Array.isArray(data)) {
        setAssignments(data);
      }
    } finally {
      setLoadingAssignments(false);
    }
  }, [backendConnected]);

  useEffect(() => {
    loadPermissionsCatalog();
    loadAssignments();
  }, [loadPermissionsCatalog, loadAssignments]);

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      await onRefreshRbac?.();
      await loadPermissionsCatalog();
      await loadAssignments();
      showToast('Roles & staff assignments synchronized');
    } finally {
      setSyncing(false);
    }
  };

  const handleConfirmUnassign = async () => {
    if (!confirmUnassign) return;
    setUnassigning(true);
    try {
      await AdminApi.unassignRbacUserRole(confirmUnassign.userId, confirmUnassign.roleId);
      showToast(`Removed ${confirmUnassign.userName} from "${confirmUnassign.roleName}"`);
      setConfirmUnassign(null);
      await onRefreshRbac?.();
      await loadAssignments();
    } catch (err: any) {
      showToast(err?.message || 'Failed to remove user from role');
    } finally {
      setUnassigning(false);
    }
  };

  const handleToggleMatrixCell = async (
    role: RolePermissionRule,
    cap: (typeof MATRIX_CAPABILITY_PERMS)[number],
  ) => {
    if (!role.id) {
      showToast('Connect to backend to edit role permissions');
      return;
    }
    if (role.code === 'super_admin') {
      showToast('Super Admin retains all administrative permissions');
      return;
    }

    const cellKey = `${role.id}:${cap.key}`;
    setTogglingCell(cellKey);
    try {
      const currentPerms = new Set(role.permissionIds || []);
      const currentlyEnabled = role[cap.key];

      if (currentlyEnabled) {
        currentPerms.delete(cap.permId);
        cap.altPermIds?.forEach((p) => currentPerms.delete(p));
        if (cap.key === 'canExportReports') {
          Array.from(currentPerms).forEach((p) => {
            if (p.endsWith('_export')) currentPerms.delete(p);
          });
        }
      } else {
        currentPerms.add(cap.permId);
      }

      await AdminApi.updateRbacRole(role.id, {
        permissionIds: Array.from(currentPerms),
      });
      showToast(
        `${currentlyEnabled ? 'Revoked' : 'Granted'} "${cap.label}" for ${role.roleName}`,
      );
      await onRefreshRbac?.();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update permission');
    } finally {
      setTogglingCell(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteRole?.id) return;
    setDeletingRole(true);
    try {
      await AdminApi.deleteRbacRole(confirmDeleteRole.id);
      showToast(`Deleted role "${confirmDeleteRole.roleName}"`);
      if (currentRole === confirmDeleteRole.roleName) {
        onChangeRole('Super Admin');
      }
      setConfirmDeleteRole(null);
      await onRefreshRbac?.();
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete role');
    } finally {
      setDeletingRole(false);
    }
  };

  const filteredLogs = auditLogs.filter(
    (l) =>
      l.user.toLowerCase().includes(search.toLowerCase()) ||
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.module.toLowerCase().includes(search.toLowerCase()) ||
      l.details.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredAssignments = assignments.filter((a) => {
    const q = assignmentSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (a.userName && a.userName.toLowerCase().includes(q)) ||
      (a.userEmail && a.userEmail.toLowerCase().includes(q)) ||
      (a.userId && a.userId.toLowerCase().includes(q)) ||
      (a.roleName && a.roleName.toLowerCase().includes(q)) ||
      (a.roleCode && a.roleCode.toLowerCase().includes(q));
    const matchesRole =
      assignRoleFilter === 'all' ||
      a.roleId === assignRoleFilter ||
      a.roleCode === assignRoleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <Shield className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              Roles &amp; Permissions
            </h1>
          </div>
        </div>

        {/* Controls: Active Test Role + Refresh + Add Role */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-2xl border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold text-slate-500">Active Test Role:</span>
            <select
              value={currentRole}
              onChange={(e) => {
                onChangeRole(e.target.value as RolePermissionRule['roleName']);
                showToast(`Switched active view role to: ${e.target.value}`);
              }}
              className="text-xs font-extrabold bg-slate-50 text-indigo-700 px-3 py-1.5 rounded-xl border border-indigo-200 focus:outline-none"
            >
              {roles.map((r) => (
                <option key={r.id || r.roleName} value={r.roleName}>
                  {r.roleName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-sky-600' : ''}`} />
            <span>Sync</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRoleForAssign(null);
              setShowAssignModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-sky-50 border border-sky-300 text-sky-800 hover:bg-sky-100 text-xs font-bold shadow-xs transition-all cursor-pointer"
            title="Add people to role and grant specific access privileges"
          >
            <UserPlus className="w-4 h-4 text-sky-600" />
            <span>Assign Person</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRole(null);
              setShowRoleModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Role</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Configured Roles</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="System & Custom RBAC Roles">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {roles.length}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>Defined</span>
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Audit Log Entries</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Full record of all sensitive actions">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {auditLogs.length.toLocaleString('en-IN')}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Tamper-Proof</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600">
                <Key className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Two-Factor 2FA</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Required for Super Admin & Accounts">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              Enforced
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>TOTP App</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600">
                <Lock className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Cost & Profit Shield</span>
            </div>
            <button className="text-slate-400 hover:text-sky-600 transition-colors" title="Purchase margins restricted by role">
              <Info className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              Protected
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
              <span>Role Restricted</span>
            </span>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200/80 pb-3.5">
        <button
          onClick={() => setSubTab('matrix')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'matrix'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Role Permission Matrix ({roles.length})
        </button>
        <button
          onClick={() => setSubTab('assignments')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'assignments'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Staff &amp; User Assignments ({assignments.length})
        </button>
        <button
          onClick={() => setSubTab('audit')}
          className={`text-sm sm:text-base font-bold px-5 py-2.5 rounded-2xl transition-all cursor-pointer ${
            subTab === 'audit'
              ? 'bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white shadow-md shadow-sky-600/20'
              : 'text-slate-600 hover:text-[#0c4a6e] hover:bg-sky-50'
          }`}
        >
          Audit Log Records ({auditLogs.length})
        </button>
      </div>

      {/* SUB-TAB 1: PERMISSION MATRIX */}
      {subTab === 'matrix' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3">
            <span className="text-xs font-extrabold uppercase text-[#64809c] tracking-wider">
              Configured Roles &amp; Matrix
            </span>
            <button
              type="button"
              onClick={() => {
                setEditingRole(null);
                setShowRoleModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Custom Role</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-slate-600 font-bold uppercase text-xs tracking-wider">
                  <th className="py-4 px-5">Role Title</th>
                  {MATRIX_CAPABILITY_PERMS.map((cap) => (
                    <th key={cap.key} className="py-4 px-4 text-center">
                      {cap.label}
                    </th>
                  ))}
                  <th className="py-4 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roles.map((r) => (
                  <tr
                    key={r.id || r.roleName}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      currentRole === r.roleName ? 'bg-sky-50/50' : ''
                    }`}
                  >
                    <td className="py-4 px-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#0c4a6e] text-sm sm:text-base">{r.roleName}</span>
                        {currentRole === r.roleName && (
                          <span className="text-[11px] bg-sky-600 text-white px-2.5 py-0.5 rounded-full font-bold">
                            Active
                          </span>
                        )}
                        {!r.isSystem && r.id && (
                          <span className="text-[11px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-bold">
                            Custom
                          </span>
                        )}
                      </div>
                      {r.description && (
                        <p className="text-xs text-slate-400 mt-0.5 max-w-xs truncate">{r.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRoleForAssign(r);
                            setShowAssignModal(true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 px-2 py-0.5 rounded-lg transition-colors cursor-pointer"
                          title={`Add people to ${r.roleName}`}
                        >
                          <UserPlus className="w-3 h-3 text-sky-600" />
                          <span>+ Assign Person</span>
                        </button>
                        {r.assignedUsersCount !== undefined && r.assignedUsersCount > 0 && (
                          <span className="text-[11px] text-slate-500 font-medium">
                            • {r.assignedUsersCount} {r.assignedUsersCount === 1 ? 'member' : 'members'}
                          </span>
                        )}
                        {r.permissionsCount !== undefined && (
                          <span className="text-[11px] text-slate-400 font-medium">
                            • {r.permissionsCount} perms
                          </span>
                        )}
                      </div>
                    </td>

                    {MATRIX_CAPABILITY_PERMS.map((cap) => {
                      const enabled = r[cap.key];
                      const busy = togglingCell === `${r.id}:${cap.key}`;
                      return (
                        <td key={cap.key} className="py-4 px-4 text-center">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleMatrixCell(r, cap)}
                            title={`Click to ${enabled ? 'revoke' : 'grant'} ${cap.label}`}
                            className="p-1.5 rounded-xl hover:bg-slate-100 transition-colors disabled:opacity-40"
                          >
                            {enabled ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 inline" />
                            ) : (
                              <XCircle className="w-5 h-5 text-slate-300 inline" />
                            )}
                          </button>
                        </td>
                      );
                    })}

                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRole(r);
                            setShowRoleModal(true);
                          }}
                          className="p-2 rounded-xl bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 transition-colors"
                          title="Edit Role & Full Permissions"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {!r.isSystem && r.id && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteRole(r)}
                            className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                            title="Delete Custom Role"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: STAFF & USER ASSIGNMENTS */}
      {subTab === 'assignments' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, email, or role..."
                  value={assignmentSearch}
                  onChange={(e) => setAssignmentSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={assignRoleFilter}
                  onChange={(e) => setAssignRoleFilter(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">All Roles ({assignments.length})</option>
                  {roles.map((r) => (
                    <option key={r.id || r.roleName} value={r.id || r.code}>
                      {r.roleName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedRoleForAssign(null);
                setSelectedUserForAssign(null);
                setShowAssignModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Assign Person to Role</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Staff / Person
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Assigned Role
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Granted Specific Privileges
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Assigned Info
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingAssignments ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-sky-600" />
                      Loading staff &amp; user assignments...
                    </td>
                  </tr>
                ) : filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">No role assignments found</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {assignmentSearch || assignRoleFilter !== 'all'
                          ? 'Try clearing your filters.'
                          : 'Assign staff members or users to specific roles so they only get designated access.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRoleForAssign(null);
                          setSelectedUserForAssign(null);
                          setShowAssignModal(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 transition-colors"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Assign First Person</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredAssignments.map((a: any) => {
                    const roleObj = roles.find((r) => r.id === a.roleId || r.code === a.roleCode);
                    const staffObj = staff.find(
                      (s) =>
                        s.email?.toLowerCase() === a.userEmail?.toLowerCase() ||
                        s.id === a.userId ||
                        `usr_${s.id}` === a.userId,
                    );
                    const isSuper = a.roleCode === 'super_admin';

                    return (
                      <tr key={a.id || `${a.userId}-${a.roleId}`} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-2xl bg-sky-50 border border-sky-200/80 flex items-center justify-center font-black text-sky-700 text-xs shrink-0">
                              {(a.userName || staffObj?.name || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-[#0c4a6e] text-xs flex items-center gap-2">
                                <span className="truncate">{a.userName || staffObj?.name || 'Unnamed Person'}</span>
                                {staffObj && (
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                                    Staff: {staffObj.department}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{a.userEmail || staffObj?.email || a.userId}</span>
                              </div>
                              <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                                ID: {a.userId}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold bg-sky-50 text-sky-800 border border-sky-200">
                              <Shield className="w-3 h-3 text-sky-600" />
                              <span>{a.roleName || roleObj?.roleName || 'Assigned Role'}</span>
                            </span>
                            <div className="font-mono text-[10px] text-slate-400">
                              code: {a.roleCode || roleObj?.code || '—'}
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-5">
                          {isSuper ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Full System Access (All 60 Permissions)</span>
                            </span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-1.5 max-w-md">
                              {MATRIX_CAPABILITY_PERMS.map((cap) => {
                                const hasCap = roleObj ? Boolean(roleObj[cap.key]) : false;
                                if (!hasCap) return null;
                                return (
                                  <span
                                    key={cap.key}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200/80"
                                  >
                                    <Check className="w-2.5 h-2.5 text-emerald-600" />
                                    <span>{cap.label}</span>
                                  </span>
                                );
                              })}
                              {roleObj?.permissionsCount !== undefined && (
                                <span className="text-[10px] font-semibold text-slate-400 ml-1">
                                  ({roleObj.permissionsCount} perms)
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-5 whitespace-nowrap">
                          <div className="text-xs font-semibold text-slate-600">
                            {a.assignedAt ? new Date(a.assignedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Initial Seed'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            by {a.assignedBy || 'admin'}
                          </div>
                        </td>

                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUserForAssign(a.userId);
                                setSelectedRoleForAssign(roleObj || null);
                                setShowAssignModal(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold transition-colors cursor-pointer"
                              title="Change Role & Access"
                            >
                              Change Role
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmUnassign(a)}
                              className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors cursor-pointer"
                              title="Revoke Role Access"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AUDIT LOGS */}
      {subTab === 'audit' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search audit trail by user, action, module..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 font-medium"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredLogs.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400 font-medium">
                No audit log entries match your search.
              </div>
            ) : (
              filteredLogs.map((l) => (
                <div key={l.id} className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-[#0c4a6e]">{l.user}</span>
                      <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                        {l.action}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold uppercase text-[10px]">
                        {l.module}
                      </span>
                    </div>
                    <p className="text-slate-600">{l.details}</p>
                  </div>
                  <div className="text-right text-slate-400 shrink-0">
                    <div className="font-semibold text-slate-500">{l.timestamp}</div>
                    <div className="font-mono text-[11px]">IP: {l.ipAddress} · Ref: {l.targetId}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ADD / EDIT ROLE MODAL */}
      {showRoleModal && (
        <RoleEditorModal
          role={editingRole}
          permissionsByModule={permissionsByModule}
          onClose={() => {
            setShowRoleModal(false);
            setEditingRole(null);
          }}
          onSaved={async (savedName) => {
            setShowRoleModal(false);
            setEditingRole(null);
            showToast(editingRole ? `Updated role "${savedName}"` : `Created new role "${savedName}"`);
            await onRefreshRbac?.();
          }}
          showToast={showToast}
        />
      )}

      {/* CONFIRM DELETE ROLE MODAL */}
      {confirmDeleteRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => !deletingRole && setConfirmDeleteRole(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-rose-100 shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">Delete Custom Role?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  This permanently removes <strong className="text-slate-800">{confirmDeleteRole.roleName}</strong> and
                  its permission assignments.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={deletingRole}
                onClick={() => setConfirmDeleteRole(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingRole}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingRole ? 'Deleting...' : 'Yes, Delete Role'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGN USER TO ROLE MODAL */}
      {showAssignModal && (
        <AssignUserRoleModal
          roles={roles}
          staff={staff}
          preselectedRole={selectedRoleForAssign}
          preselectedUserId={selectedUserForAssign}
          onClose={() => {
            setShowAssignModal(false);
            setSelectedRoleForAssign(null);
            setSelectedUserForAssign(null);
          }}
          onAssigned={async (userName, roleName) => {
            setShowAssignModal(false);
            setSelectedRoleForAssign(null);
            setSelectedUserForAssign(null);
            showToast(`Assigned ${userName} to "${roleName}"`);
            await onRefreshRbac?.();
            await loadAssignments();
            setSubTab('assignments');
          }}
          showToast={showToast}
        />
      )}

      {/* CONFIRM REVOKE / UNASSIGN MODAL */}
      {confirmUnassign && (
        <ConfirmUnassignModal
          assignment={confirmUnassign}
          onClose={() => setConfirmUnassign(null)}
          onConfirm={handleConfirmUnassign}
          loading={unassigning}
        />
      )}
    </div>
  );
}

/* ============================================================================ */
/* ADD / EDIT ROLE MODAL                                                        */
/* ============================================================================ */

function RoleEditorModal({
  role,
  permissionsByModule,
  onClose,
  onSaved,
  showToast,
}: {
  role: RolePermissionRule | null;
  permissionsByModule: Record<string, any[]>;
  onClose: () => void;
  onSaved: (name: string) => Promise<void>;
  showToast: (m: string) => void;
}) {
  const isEdit = Boolean(role?.id);
  const [name, setName] = useState(role?.roleName || '');
  const [code, setCode] = useState(role?.code || '');
  const [codeEditedManually, setCodeEditedManually] = useState(false);
  const [description, setDescription] = useState(role?.description || '');
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>(() => {
    if (role?.permissionIds && role.permissionIds.length > 0) return [...role.permissionIds];
    const defaults: string[] = [];
    if (role?.canViewCostPrice) defaults.push('perm_procurement_view');
    if (role?.canEditStock) defaults.push('perm_inventory_edit');
    if (role?.canApproveRefunds) defaults.push('perm_retail_pos_approve');
    if (role?.canViewSalary) defaults.push('perm_hr_view');
    if (role?.canExportReports) defaults.push('perm_accounting_export');
    if (role?.canManageUsers) defaults.push('perm_users_edit');
    return defaults;
  });
  const [showAdvancedPerms, setShowAdvancedPerms] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEdit && !codeEditedManually) {
      const slug = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      setCode(slug);
    }
  };

  const togglePerm = (permId: string) => {
    setSelectedPermIds((prev) =>
      prev.includes(permId) ? prev.filter((p) => p !== permId) : [...prev, permId],
    );
  };

  const isCapEnabled = (cap: (typeof MATRIX_CAPABILITY_PERMS)[number]) =>
    selectedPermIds.includes(cap.permId) ||
    Boolean(cap.altPermIds?.some((a) => selectedPermIds.includes(a))) ||
    (cap.key === 'canExportReports' && selectedPermIds.some((p) => p.endsWith('_export')));

  const toggleCapability = (cap: (typeof MATRIX_CAPABILITY_PERMS)[number]) => {
    const enabled = isCapEnabled(cap);
    setSelectedPermIds((prev) => {
      if (enabled) {
        const toRemove = new Set([cap.permId, ...(cap.altPermIds || [])]);
        return prev.filter((p) => {
          if (toRemove.has(p)) return false;
          if (cap.key === 'canExportReports' && p.endsWith('_export')) return false;
          return true;
        });
      }
      return prev.includes(cap.permId) ? prev : [...prev, cap.permId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Role title is required');
      return;
    }
    if (!isEdit && !code.trim()) {
      showToast('Role code is required');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && role?.id) {
        await AdminApi.updateRbacRole(role.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          permissionIds: selectedPermIds,
        });
      } else {
        await AdminApi.createRbacRole({
          name: name.trim(),
          code: code.trim(),
          description: description.trim() || undefined,
          permissionIds: selectedPermIds,
        });
      }
      await onSaved(name.trim());
    } catch (err: any) {
      showToast(err?.message || 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  const moduleEntries = Object.entries(permissionsByModule);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-sky-600" />
            <h3 className="font-extrabold text-lg text-[#0c4a6e]">
              {isEdit ? `Edit Role: ${role?.roleName}` : 'Create New RBAC Role'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Role Title *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Inventory Inspector"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">Role Code *</label>
            <input
              type="text"
              required
              disabled={isEdit}
              value={code}
              onChange={(e) => {
                setCodeEditedManually(true);
                setCode(e.target.value);
              }}
              placeholder="e.g. inventory_inspector"
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-mono disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-600 block mb-1">Role Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Authorized to audit warehouse stock and verify IMEI batches"
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5"
          />
        </div>

        {/* Core Matrix Capabilities */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0c4a6e] uppercase tracking-wider">
              Core Matrix Permissions
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {selectedPermIds.length} total permissions selected
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MATRIX_CAPABILITY_PERMS.map((cap) => {
              const checked = isCapEnabled(cap);
              return (
                <label
                  key={cap.key}
                  className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all text-xs font-bold ${
                    checked
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{cap.label}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCapability(cap)}
                    className="rounded accent-emerald-600 w-4 h-4"
                  />
                </label>
              );
            })}
          </div>
        </div>

        {/* Full Granular Module Permissions Toggle */}
        {moduleEntries.length > 0 && (
          <div className="border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setShowAdvancedPerms((v) => !v)}
              className="text-xs font-bold text-sky-700 hover:underline"
            >
              {showAdvancedPerms
                ? 'Hide Granular Module Permissions ▲'
                : `Configure All Granular Module Permissions (${moduleEntries.length} Modules) ▼`}
            </button>

            {showAdvancedPerms && (
              <div className="mt-3 space-y-3 max-h-60 overflow-y-auto pr-1">
                {moduleEntries.map(([mod, perms]) => (
                  <div key={mod} className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase text-[#0c4a6e]">{mod}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const modIds = perms.map((p: any) => p.id);
                          const allSelected = modIds.every((id: string) => selectedPermIds.includes(id));
                          setSelectedPermIds((prev) =>
                            allSelected
                              ? prev.filter((id) => !modIds.includes(id))
                              : Array.from(new Set([...prev, ...modIds])),
                          );
                        }}
                        className="text-[11px] font-bold text-sky-700 hover:underline"
                      >
                        Toggle All
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {perms.map((p: any) => {
                        const active = selectedPermIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => togglePerm(p.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                              active
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                            }`}
                          >
                            {p.action}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Role Changes' : 'Create Role'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================ */
/* ASSIGN USER TO ROLE MODAL                                                    */
/* ============================================================================ */

function AssignUserRoleModal({
  roles,
  staff = [],
  preselectedRole,
  preselectedUserId,
  onClose,
  onAssigned,
  showToast,
}: {
  roles: RolePermissionRule[];
  staff: StaffMember[];
  preselectedRole?: RolePermissionRule | null;
  preselectedUserId?: string | null;
  onClose: () => void;
  onAssigned: (userName: string, roleName: string) => Promise<void>;
  showToast: (m: string) => void;
}) {
  const initialStaff = preselectedUserId
    ? staff.find(
        (s) =>
          s.id === preselectedUserId ||
          s.email?.toLowerCase() === preselectedUserId.toLowerCase() ||
          `usr_${s.id}` === preselectedUserId,
      )
    : staff[0];

  const [mode, setMode] = useState<'staff' | 'custom'>(() => {
    if (preselectedUserId && !initialStaff) return 'custom';
    return staff.length > 0 ? 'staff' : 'custom';
  });

  const [selectedStaffId, setSelectedStaffId] = useState<string>(
    initialStaff?.id || staff[0]?.id || '',
  );
  const [customUserId, setCustomUserId] = useState<string>(preselectedUserId || '');
  const [customName, setCustomName] = useState<string>('');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(() => {
    if (preselectedRole?.id) return preselectedRole.id;
    if (preselectedRole?.code) return preselectedRole.code;
    return roles[0]?.id || roles[0]?.code || '';
  });
  const [assigning, setAssigning] = useState(false);

  const selectedStaff = staff.find((s) => s.id === selectedStaffId);
  const selectedRole =
    roles.find(
      (r) =>
        r.id === selectedRoleId ||
        r.code === selectedRoleId ||
        r.roleName === selectedRoleId,
    ) || roles[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let targetUserId = '';
    let targetDisplayName = '';
    let targetEmail = '';

    if (mode === 'staff') {
      if (!selectedStaff) {
        showToast('Please select a staff member');
        return;
      }
      targetUserId = selectedStaff.id;
      targetDisplayName = selectedStaff.name;
      targetEmail = selectedStaff.email;
    } else {
      if (!customUserId.trim()) {
        showToast('Please enter a User ID or Email address');
        return;
      }
      targetUserId = customUserId.trim();
      targetDisplayName = customName.trim() || targetUserId;
      targetEmail = customUserId.includes('@') ? customUserId.trim() : '';
    }

    const targetRoleId = selectedRole?.id || selectedRole?.code || selectedRoleId;
    if (!targetRoleId) {
      showToast('Please select a valid role');
      return;
    }

    setAssigning(true);
    try {
      await AdminApi.assignRbacUserRole(
        targetUserId,
        targetRoleId,
        targetDisplayName,
        targetEmail,
      );
      await onAssigned(targetDisplayName, selectedRole?.roleName || 'Role');
    } catch (err: any) {
      showToast(err?.message || 'Failed to assign role to person');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-[#0c4a6e]">Assign Person to Role</h3>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        {/* Person Type Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 block">Person Source</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('staff')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                mode === 'staff'
                  ? 'bg-sky-50 border-sky-300 text-sky-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Staff Directory ({staff.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                mode === 'custom'
                  ? 'bg-sky-50 border-sky-300 text-sky-800 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Custom User ID / Email
            </button>
          </div>
        </div>

        {/* Staff Selection Dropdown & Card */}
        {mode === 'staff' ? (
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-600 block">Select Staff Member *</label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold text-slate-800 focus:outline-none focus:border-sky-500"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.department} • {s.role}) - {s.email}
                </option>
              ))}
            </select>

            {selectedStaff && (
              <div className="p-3 bg-sky-50/50 border border-sky-200/70 rounded-2xl flex items-center justify-between text-xs">
                <div>
                  <div className="font-extrabold text-[#0c4a6e]">{selectedStaff.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {selectedStaff.department} · {selectedStaff.role} · {selectedStaff.email}
                  </div>
                </div>
                <span className="font-mono text-[10px] bg-white border border-sky-200 text-sky-700 px-2 py-0.5 rounded-lg">
                  {selectedStaff.id}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">User ID or Email *</label>
              <input
                type="text"
                required
                value={customUserId}
                onChange={(e) => setCustomUserId(e.target.value)}
                placeholder="e.g. employee@reneoo.com or usr_0123"
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Display Name (Optional)</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Arif Hossain"
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-semibold focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        )}

        {/* Role Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-600 block">Target RBAC Role *</label>
          <select
            value={selectedRoleId}
            onChange={(e) => setSelectedRoleId(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 font-bold text-indigo-700 focus:outline-none focus:border-sky-500 cursor-pointer"
          >
            {roles.map((r) => {
              const val = r.id || r.code || r.roleName;
              return (
                <option key={val} value={val}>
                  {r.roleName} {r.code ? `(${r.code})` : ''} {r.isSystem ? '• System' : '• Custom'}
                </option>
              );
            })}
          </select>
          {selectedRole?.description && (
            <p className="text-[11px] text-slate-500">{selectedRole.description}</p>
          )}
        </div>

        {/* Specific Access Privileges Preview */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase text-[#0c4a6e] tracking-wider">
              Specific Access Granted Under "{selectedRole?.roleName}"
            </span>
            <span className="text-[11px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-lg">
              {selectedRole?.code === 'super_admin' ? 'Full Access' : 'Role-Restricted'}
            </span>
          </div>

          {selectedRole?.code === 'super_admin' ? (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Full Administrative Access: Grants all 60 permissions across all system modules.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {MATRIX_CAPABILITY_PERMS.map((cap) => {
                const isAllowed = selectedRole ? Boolean(selectedRole[cap.key]) : false;
                return (
                  <div
                    key={cap.key}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-[11px] font-bold ${
                      isAllowed
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-400'
                    }`}
                  >
                    {isAllowed ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    )}
                    <span className="truncate">{cap.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-500">
            <AlertCircle className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
            <span>
              Restricted Access Rule: This user will only be permitted to execute operations explicitly authorized above.
              Any unauthorized API endpoints or UI tabs will be denied (HTTP 403 Forbidden).
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={assigning}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={assigning}
            className="px-5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-50 inline-flex items-center gap-1.5 shadow-md shadow-sky-600/20"
          >
            {assigning ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Granting Access...</span>
              </>
            ) : (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                <span>Assign &amp; Grant Access</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================ */
/* CONFIRM UNASSIGN / REVOKE MODAL                                              */
/* ============================================================================ */

function ConfirmUnassignModal({
  assignment,
  onClose,
  onConfirm,
  loading,
}: {
  assignment: any;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  loading: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={() => !loading && onClose()}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-white border border-rose-100 shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="p-3 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 shrink-0">
            <UserMinus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">Revoke Role Access?</h3>
            <p className="text-xs text-slate-500 mt-1">
              Revoking role <strong className="text-slate-800">{assignment.roleName}</strong> from{' '}
              <strong className="text-slate-800">{assignment.userName || assignment.userId}</strong> will immediately
              remove their specific permissions and invalidate active session tokens.
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {loading ? 'Revoking...' : 'Yes, Revoke Access'}
          </button>
        </div>
      </div>
    </div>
  );
}
