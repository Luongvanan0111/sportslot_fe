import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { roleService } from '../../services/role.service';
import {
  IconSearch,
  IconShield,
  IconUsers,
  IconPlus,
  IconCheck,
  IconX,
  IconEdit,
  IconTrash,
  IconLock,
  IconSave,
  IconArrowLeft,
  IconAlertCircle,
} from '../../components/icons';

const SYSTEM_ROLES = new Set(['admin', 'owner', 'user']);

const getRoleIdFromPath = (pathname) => {
  const match = (pathname || '').match(/^\/admin\/roles\/(\d+)\/?$/);
  return match ? Number(match[1]) : null;
};

const isSystemRole = (role) => {
  if (!role) return false;
  return Boolean(role.is_system) || SYSTEM_ROLES.has(String(role.name || '').toLowerCase());
};

const formatDate = (isoString) => {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return String(isoString).slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function RolePermissionManagement({ showToast }) {
  // Dữ liệu thật từ Backend
  const [roles, setRoles] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // View 1: Tìm kiếm vai trò
  const [roleSearch, setRoleSearch] = useState('');

  // View 2: Chi tiết phân quyền
  const [selectedRole, setSelectedRole] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedPermIds, setSelectedPermIds] = useState(new Set());
  const [initialPermIds, setInitialPermIds] = useState(new Set());
  const [permSearch, setPermSearch] = useState('');
  const [isSavingPerms, setIsSavingPerms] = useState(false);
  const pushedHistoryRef = useRef(false);

  // Modal Tạo / Chỉnh sửa vai trò
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [roleNameInput, setRoleNameInput] = useState('');
  const [roleDescInput, setRoleDescInput] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ name: '' });
  const [submittingRole, setSubmittingRole] = useState(false);

  // Modal Xác nhận xóa vai trò
  const [deletingRole, setDeletingRole] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const reloadData = useCallback(
    async (showLoader = false) => {
      if (showLoader) setLoading(true);
      setLoadError('');
      try {
        const [rolesRes, permsRes] = await Promise.all([
          roleService.getRoles(),
          roleService.getPermissions(),
        ]);
        const rolesList = Array.isArray(rolesRes?.data)
          ? rolesRes.data
          : rolesRes?.data?.items || [];
        const permsList = Array.isArray(permsRes?.data)
          ? permsRes.data
          : permsRes?.data?.items || [];

        setRoles(rolesList);
        setAllPermissions(permsList);
      } catch (err) {
        const msg = err.message || 'Failed to load roles and permissions.';
        setLoadError(msg);
        if (showToast) showToast(msg, 'danger');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const [rolesRes, permsRes] = await Promise.all([
          roleService.getRoles(),
          roleService.getPermissions(),
        ]);
        if (cancelled) return;
        const rolesList = Array.isArray(rolesRes?.data)
          ? rolesRes.data
          : rolesRes?.data?.items || [];
        const permsList = Array.isArray(permsRes?.data)
          ? permsRes.data
          : permsRes?.data?.items || [];

        setRoles(rolesList);
        setAllPermissions(permsList);

        const initialRoleId = getRoleIdFromPath(window.location.pathname);
        if (initialRoleId) {
          try {
            const detailRes = await roleService.getRoleDetail(initialRoleId);
            if (cancelled) return;
            const detail = detailRes?.data;
            if (detail) {
              const rolePerms = Array.isArray(detail.permissions) ? detail.permissions : [];
              const permIdSet = new Set(rolePerms.map((p) => p.id));
              setSelectedRole(detail);
              setSelectedPermIds(permIdSet);
              setInitialPermIds(new Set(permIdSet));
            }
          } catch {
            if (!cancelled) {
              window.history.replaceState(
                { page: 'admin-dashboard', tab: 'roles' },
                '',
                '/admin/roles'
              );
            }
          }
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err.message || 'Failed to load roles and permissions.';
        setLoadError(msg);
        if (showToast) showToast(msg, 'danger');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  // Đồng bộ View 1 / View 2 khi người dùng bấm Back / Forward hoặc chọn lại tab Roles
  useEffect(() => {
    let cancelled = false;

    const handlePopState = async () => {
      const roleIdFromUrl = getRoleIdFromPath(window.location.pathname);
      if (!roleIdFromUrl) {
        if (selectedRole) {
          pushedHistoryRef.current = false;
          setSelectedRole(null);
          setPermSearch('');
        }
        return;
      }

      if (selectedRole?.id !== roleIdFromUrl) {
        try {
          const res = await roleService.getRoleDetail(roleIdFromUrl);
          if (cancelled) return;
          const detail = res?.data;
          if (detail) {
            const rolePerms = Array.isArray(detail.permissions) ? detail.permissions : [];
            const permIdSet = new Set(rolePerms.map((p) => p.id));
            setSelectedRole(detail);
            setSelectedPermIds(permIdSet);
            setInitialPermIds(new Set(permIdSet));
            setPermSearch('');
          }
        } catch {
          if (!cancelled) {
            setSelectedRole(null);
            window.history.replaceState(
              { page: 'admin-dashboard', tab: 'roles' },
              '',
              '/admin/roles'
            );
          }
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', handlePopState);
    };
  }, [selectedRole]);

  const handleOpenRoleDetail = async (role) => {
    setLoadingDetail(true);
    setPermSearch('');
    try {
      const res = await roleService.getRoleDetail(role.id);
      const detail = res?.data || role;
      const rolePerms = Array.isArray(detail.permissions) ? detail.permissions : [];
      const permIdSet = new Set(rolePerms.map((p) => p.id));

      setSelectedRole(detail);
      setSelectedPermIds(permIdSet);
      setInitialPermIds(new Set(permIdSet));

      window.history.pushState(
        { page: 'admin-dashboard', tab: 'roles', subview: 'role-detail', roleId: detail.id },
        '',
        `/admin/roles/${detail.id}`
      );
      pushedHistoryRef.current = true;
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to load role details.', 'danger');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleBackToList = () => {
    if (pushedHistoryRef.current) {
      pushedHistoryRef.current = false;
      window.history.back();
    } else {
      setSelectedRole(null);
      setPermSearch('');
      window.history.replaceState(
        { page: 'admin-dashboard', tab: 'roles' },
        '',
        '/admin/roles'
      );
    }
  };

  const isAdminSelected = useMemo(
    () => String(selectedRole?.name || '').toLowerCase() === 'admin',
    [selectedRole]
  );

  const hasPermChanges = useMemo(() => {
    if (selectedPermIds.size !== initialPermIds.size) return true;
    for (const id of selectedPermIds) {
      if (!initialPermIds.has(id)) return true;
    }
    return false;
  }, [selectedPermIds, initialPermIds]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.description || '').toLowerCase().includes(q)
    );
  }, [roles, roleSearch]);

  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    if (!q) return allPermissions;
    return allPermissions.filter(
      (p) =>
        String(p.code || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q)
    );
  }, [allPermissions, permSearch]);

  const handleTogglePermission = (permId) => {
    if (isAdminSelected || isSavingPerms) return;
    setSelectedPermIds((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleSelectAllFiltered = (selectAll) => {
    if (isAdminSelected || isSavingPerms) return;
    setSelectedPermIds((prev) => {
      const next = new Set(prev);
      filteredPermissions.forEach((p) => {
        if (selectAll) next.add(p.id);
        else next.delete(p.id);
      });
      return next;
    });
  };

  const handleSavePermissions = async () => {
    if (!selectedRole || isAdminSelected || isSavingPerms) return;
    setIsSavingPerms(true);
    try {
      const idsArray = Array.from(selectedPermIds);
      const res = await roleService.updatePermissions(selectedRole.id, idsArray);
      const updatedDetail = res?.data;
      const updatedPerms = Array.isArray(updatedDetail?.permissions)
        ? updatedDetail.permissions
        : [];
      const freshSet = new Set(updatedPerms.map((p) => p.id));

      setSelectedRole(updatedDetail || selectedRole);
      setSelectedPermIds(freshSet);
      setInitialPermIds(new Set(freshSet));

      setRoles((prev) =>
        prev.map((r) =>
          r.id === selectedRole.id ? { ...r, permission_count: freshSet.size } : r
        )
      );

      if (showToast) {
        showToast(res?.message || 'Role permissions updated successfully', 'success');
      }
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to update permissions.', 'danger');
    } finally {
      setIsSavingPerms(false);
    }
  };

  const openCreateModal = () => {
    setEditingRole(null);
    setRoleNameInput('');
    setRoleDescInput('');
    setFieldErrors({ name: '' });
    setRoleModalOpen(true);
  };

  const openEditModal = (role) => {
    setEditingRole(role);
    setRoleNameInput(role.name || '');
    setRoleDescInput(role.description || '');
    setFieldErrors({ name: '' });
    setRoleModalOpen(true);
  };

  const closeRoleModal = () => {
    if (submittingRole) return;
    setRoleModalOpen(false);
    setEditingRole(null);
    setFieldErrors({ name: '' });
  };

  const handleSubmitRole = async (e) => {
    e.preventDefault();
    const trimmedName = roleNameInput.trim();
    if (!trimmedName) {
      setFieldErrors({ name: 'Please enter a role name.' });
      return;
    }

    setFieldErrors({ name: '' });
    setSubmittingRole(true);
    try {
      if (editingRole) {
        const res = await roleService.updateRole(editingRole.id, {
          name: trimmedName,
          description: roleDescInput.trim() || null,
        });
        if (showToast) showToast(res?.message || 'Role updated successfully', 'success');
      } else {
        const res = await roleService.createRole({
          name: trimmedName,
          description: roleDescInput.trim() || null,
        });
        if (showToast) showToast(res?.message || 'Role created successfully', 'success');
      }
      setRoleModalOpen(false);
      setEditingRole(null);
      await reloadData(false);
    } catch (err) {
      if (showToast) showToast(err.message || 'Operation failed.', 'danger');
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRole || isDeleting) return;
    setIsDeleting(true);
    try {
      const res = await roleService.deleteRole(deletingRole.id);
      if (showToast) showToast(res?.message || 'Role deleted successfully', 'success');
      setDeletingRole(null);
      await reloadData(false);
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to delete role.', 'danger');
      setDeletingRole(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '64px 24px',
          textAlign: 'center',
        }}
      >
        <div
          className="animate-spin"
          style={{
            width: '32px',
            height: '32px',
            border: '3px solid #e2e8f0',
            borderTopColor: '#059669',
            borderRadius: '50%',
            margin: '0 auto 14px auto',
          }}
        />
        <div style={{ fontSize: '14px', color: '#64748b' }}>
          Loading roles and permissions...
        </div>
      </div>
    );
  }

  if (loadError && roles.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #fecaca',
          padding: '40px 24px',
          textAlign: 'center',
        }}
      >
        <IconAlertCircle size={40} color="#ef4444" style={{ marginBottom: '12px' }} />
        <div
          style={{
            fontSize: '15px',
            fontWeight: '600',
            color: '#0f172a',
            marginBottom: '6px',
          }}
        >
          Failed to load roles and permissions
        </div>
        <div style={{ fontSize: '13.5px', color: '#ef4444', marginBottom: '18px' }}>
          {loadError}
        </div>
        <button
          type="button"
          onClick={() => reloadData(true)}
          style={{
            backgroundColor: '#059669',
            color: '#ffffff',
            padding: '9px 18px',
            borderRadius: '8px',
            fontSize: '13.5px',
            fontWeight: '600',
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: CHI TIẾT PHÂN QUYỀN (DETAILED PERMISSIONS FLAT GRID)
  // =========================================================================
  if (selectedRole) {
    const grantedCount = isAdminSelected ? allPermissions.length : selectedPermIds.size;
    const totalCount = allPermissions.length;

    return (
      <div>
        <div style={{ marginBottom: '16px' }}>
          <button
            type="button"
            onClick={handleBackToList}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '13.5px',
              fontWeight: '600',
              color: '#0f172a',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#cbd5e1';
              e.currentTarget.style.backgroundColor = '#f8fafc';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e2e8f0';
              e.currentTarget.style.backgroundColor = '#ffffff';
            }}
          >
            <IconArrowLeft size={16} />
            Back to Roles
          </button>
        </div>

        {/* Thanh tiêu đề cấu hình quyền */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '20px 24px',
            marginBottom: '18px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  backgroundColor: '#ecfdf5',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconShield size={20} />
              </div>
              <h2
                style={{
                  margin: 0,
                  fontSize: '19px',
                  fontWeight: '700',
                  color: '#0f172a',
                }}
              >
                {selectedRole.name}
              </h2>
              {isSystemRole(selectedRole) && (
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: '700',
                    color: '#0284c7',
                    backgroundColor: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    textTransform: 'uppercase',
                  }}
                >
                  System
                </span>
              )}
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: '600',
                  color: '#059669',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #bbf7d0',
                  padding: '3px 10px',
                  borderRadius: '6px',
                }}
              >
                {grantedCount} / {totalCount} permissions granted
              </span>
            </div>
            {selectedRole.description && (
              <p style={{ margin: '8px 0 0 0', fontSize: '13.5px', color: '#64748b' }}>
                {selectedRole.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleSavePermissions}
            disabled={isAdminSelected || isSavingPerms || !hasPermChanges}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              height: '40px',
              padding: '0 18px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              backgroundColor:
                isAdminSelected || !hasPermChanges ? '#cbd5e1' : '#059669',
              color: '#ffffff',
              cursor:
                isAdminSelected || isSavingPerms || !hasPermChanges
                  ? 'not-allowed'
                  : 'pointer',
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!isAdminSelected && !isSavingPerms && hasPermChanges) {
                e.currentTarget.style.backgroundColor = '#047857';
              }
            }}
            onMouseLeave={(e) => {
              if (!isAdminSelected && !isSavingPerms && hasPermChanges) {
                e.currentTarget.style.backgroundColor = '#059669';
              }
            }}
          >
            {isSavingPerms ? (
              <span
                className="animate-spin"
                style={{
                  width: '15px',
                  height: '15px',
                  border: '2px solid rgba(255,255,255,0.35)',
                  borderTopColor: '#ffffff',
                  borderRadius: '50%',
                }}
              />
            ) : (
              <IconSave size={16} />
            )}
            {isSavingPerms ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* Banner khóa cố định cho role admin */}
        {isAdminSelected && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: '#fffbeb',
              border: '1px solid #fde68a',
              color: '#92400e',
              borderRadius: '10px',
              padding: '12px 16px',
              marginBottom: '18px',
              fontSize: '13.5px',
            }}
          >
            <IconLock size={17} color="#d97706" style={{ flexShrink: 0 }} />
            <span>
              The <strong>admin</strong> role is locked at 100% permissions and cannot be
              modified.
            </span>
          </div>
        )}

        {/* Thanh tìm kiếm quyền */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '400px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                position: 'absolute',
                left: '12px',
                color: '#94a3b8',
                display: 'flex',
                pointerEvents: 'none',
              }}
            >
              <IconSearch size={17} />
            </span>
            <input
              type="text"
              value={permSearch}
              onChange={(e) => setPermSearch(e.target.value)}
              placeholder="Search permissions by code or description..."
              style={{
                width: '100%',
                height: '40px',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                paddingLeft: '38px',
                paddingRight: '12px',
                fontSize: '13.5px',
                color: '#0f172a',
                outline: 'none',
              }}
              onFocus={(e) => (e.target.style.borderColor = '#059669')}
              onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
            />
          </div>

          {!isAdminSelected && filteredPermissions.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => handleSelectAllFiltered(true)}
                style={{
                  padding: '7px 12px',
                  fontSize: '12.5px',
                  fontWeight: '600',
                  color: '#059669',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #bbf7d0',
                  borderRadius: '6px',
                }}
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => handleSelectAllFiltered(false)}
                style={{
                  padding: '7px 12px',
                  fontSize: '12.5px',
                  fontWeight: '600',
                  color: '#64748b',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                }}
              >
                Deselect All
              </button>
            </div>
          )}
        </div>

        {/* Lưới quyền phẳng (Flat Grid — KHÔNG gom nhóm) */}
        {filteredPermissions.length === 0 ? (
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '40px 24px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '14px',
            }}
          >
            No permissions found matching &ldquo;{permSearch}&rdquo;.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '12px',
            }}
          >
            {filteredPermissions.map((perm) => {
              const checked = isAdminSelected || selectedPermIds.has(perm.id);
              return (
                <div
                  key={perm.id}
                  role="checkbox"
                  aria-checked={checked}
                  aria-disabled={isAdminSelected}
                  tabIndex={isAdminSelected ? -1 : 0}
                  onClick={() => handleTogglePermission(perm.id)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      handleTogglePermission(perm.id);
                    }
                  }}
                  style={{
                    backgroundColor: checked ? '#f0fdf4' : '#ffffff',
                    border: checked ? '1px solid #bbf7d0' : '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: isAdminSelected ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13.5px',
                        fontWeight: '700',
                        color: '#0f172a',
                        marginBottom: '4px',
                        wordBreak: 'break-word',
                      }}
                    >
                      {perm.code}
                    </div>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: '#64748b',
                        lineHeight: 1.4,
                      }}
                    >
                      {perm.description || 'System technical permission'}
                    </div>
                  </div>

                  {/* Checkbox xanh ngọc có dấu tick trắng */}
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '5px',
                      backgroundColor: checked ? '#059669' : '#ffffff',
                      border: checked ? '1.5px solid #059669' : '1.5px solid #cbd5e1',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {checked && <IconCheck size={13} color="#ffffff" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: DANH SÁCH VAI TRÒ (ROLE CARDS GRID)
  // =========================================================================
  return (
    <div>
      {/* Header Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '22px',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '380px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: '12px',
              color: '#94a3b8',
              display: 'flex',
              pointerEvents: 'none',
            }}
          >
            <IconSearch size={17} />
          </span>
          <input
            type="text"
            value={roleSearch}
            onChange={(e) => setRoleSearch(e.target.value)}
            placeholder="Search roles by name or description..."
            style={{
              width: '100%',
              height: '40px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              paddingLeft: '38px',
              paddingRight: '12px',
              fontSize: '13.5px',
              color: '#0f172a',
              outline: 'none',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#059669')}
            onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
          />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            height: '40px',
            padding: '0 18px',
            backgroundColor: '#059669',
            color: '#ffffff',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            boxShadow: '0 1px 2px rgba(5, 150, 105, 0.25)',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#047857')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#059669')}
        >
          <IconPlus size={17} />
          Create New Role
        </button>
      </div>

      {/* Role Cards Grid */}
      {filteredRoles.length === 0 ? (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '48px 24px',
            textAlign: 'center',
            color: '#64748b',
            fontSize: '14px',
          }}
        >
          No matching roles found.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '20px',
          }}
        >
          {filteredRoles.map((role) => {
            const systemFlag = isSystemRole(role);
            const userCount = role.user_count ?? role.userCount ?? 0;
            const permCount = role.permission_count ?? 0;

            return (
              <div
                key={role.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  padding: '20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '9px',
                          backgroundColor: systemFlag ? '#ecfdf5' : '#f0f9ff',
                          color: systemFlag ? '#059669' : '#0284c7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <IconShield size={19} />
                      </div>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16.5px',
                          fontWeight: '700',
                          color: '#0f172a',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={role.name}
                      >
                        {role.name}
                      </h3>
                    </div>

                    {systemFlag ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: '#0284c7',
                          backgroundColor: '#f0f9ff',
                          border: '1px solid #bae6fd',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          flexShrink: 0,
                        }}
                      >
                        <IconLock size={11} />
                        System
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: '600',
                          color: '#64748b',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          flexShrink: 0,
                        }}
                      >
                        Custom
                      </span>
                    )}
                  </div>

                  <p
                    style={{
                      margin: '0 0 16px 0',
                      fontSize: '13.5px',
                      color: '#64748b',
                      lineHeight: 1.5,
                      minHeight: '40px',
                    }}
                  >
                    {role.description || 'No description provided for this role.'}
                  </p>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '8px',
                      padding: '12px 0',
                      borderTop: '1px solid #f1f5f9',
                      borderBottom: '1px solid #f1f5f9',
                      marginBottom: '16px',
                      fontSize: '12.5px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: '#0f172a',
                          fontWeight: '600',
                        }}
                      >
                        <IconUsers size={15} color="#64748b" />
                        {userCount} {userCount === 1 ? 'user' : 'users'}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          color: '#059669',
                          fontWeight: '600',
                        }}
                      >
                        {permCount}/{allPermissions.length} permissions
                      </span>
                    </div>

                    <span style={{ color: '#94a3b8', fontSize: '12px' }}>
                      {formatDate(role.created_at)}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    disabled={loadingDetail}
                    onClick={() => handleOpenRoleDetail(role)}
                    style={{
                      flex: 1,
                      height: '38px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px',
                      backgroundColor: '#ecfdf5',
                      color: '#059669',
                      border: '1px solid #bbf7d0',
                      borderRadius: '8px',
                      fontSize: '13.5px',
                      fontWeight: '600',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#059669';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ecfdf5';
                      e.currentTarget.style.color = '#059669';
                    }}
                  >
                    Manage Permissions
                  </button>

                  {!systemFlag && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(role)}
                        title="Edit role"
                        aria-label={`Edit role ${role.name}`}
                        style={{
                          width: '38px',
                          height: '38px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: '#f8fafc',
                          color: '#64748b',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#0284c7';
                          e.currentTarget.style.borderColor = '#bae6fd';
                          e.currentTarget.style.backgroundColor = '#f0f9ff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#64748b';
                          e.currentTarget.style.borderColor = '#e2e8f0';
                          e.currentTarget.style.backgroundColor = '#f8fafc';
                        }}
                      >
                        <IconEdit size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeletingRole(role)}
                        title="Delete role"
                        aria-label={`Delete role ${role.name}`}
                        style={{
                          width: '38px',
                          height: '38px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: '#fef2f2',
                          color: '#ef4444',
                          border: '1px solid #fecaca',
                          borderRadius: '8px',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#ef4444';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#fef2f2';
                          e.currentTarget.style.color = '#ef4444';
                        }}
                      >
                        <IconTrash size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL TẠO / CHỈNH SỬA VAI TRÒ */}
      {roleModalOpen && (
        <div
          onClick={closeRoleModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '460px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '18px 22px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '16.5px', fontWeight: '700', color: '#0f172a' }}>
                {editingRole ? 'Edit Role' : 'Create New Role'}
              </h3>
              <button
                type="button"
                onClick={closeRoleModal}
                style={{ color: '#64748b', display: 'flex', padding: '4px' }}
              >
                <IconX size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitRole} style={{ padding: '20px 22px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="role-name-input"
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0f172a',
                    marginBottom: '6px',
                  }}
                >
                  Role Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  id="role-name-input"
                  type="text"
                  value={roleNameInput}
                  onChange={(e) => {
                    setRoleNameInput(e.target.value);
                    if (fieldErrors.name) setFieldErrors({ name: '' });
                  }}
                  placeholder="e.g. cashier, staff, moderator"
                  disabled={submittingRole}
                  autoFocus
                  style={{
                    width: '100%',
                    height: '40px',
                    border: `1px solid ${fieldErrors.name ? '#ef4444' : '#e2e8f0'}`,
                    borderRadius: '8px',
                    padding: '0 12px',
                    fontSize: '14px',
                    color: '#0f172a',
                    outline: 'none',
                  }}
                  onFocus={(e) => {
                    if (!fieldErrors.name) e.target.style.borderColor = '#059669';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = fieldErrors.name ? '#ef4444' : '#e2e8f0';
                  }}
                />
                {fieldErrors.name && (
                  <div style={{ fontSize: '12px', color: '#ef4444', marginTop: '5px' }}>
                    {fieldErrors.name}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '22px' }}>
                <label
                  htmlFor="role-desc-input"
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: '#0f172a',
                    marginBottom: '6px',
                  }}
                >
                  Description
                </label>
                <textarea
                  id="role-desc-input"
                  rows={3}
                  value={roleDescInput}
                  onChange={(e) => setRoleDescInput(e.target.value)}
                  placeholder="Briefly describe the responsibilities and scope of this role..."
                  disabled={submittingRole}
                  style={{
                    width: '100%',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    fontSize: '13.5px',
                    color: '#0f172a',
                    outline: 'none',
                    resize: 'vertical',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = '#059669')}
                  onBlur={(e) => (e.target.style.borderColor = '#e2e8f0')}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={closeRoleModal}
                  disabled={submittingRole}
                  style={{
                    height: '38px',
                    padding: '0 16px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    fontSize: '13.5px',
                    fontWeight: '600',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRole}
                  style={{
                    height: '38px',
                    padding: '0 18px',
                    borderRadius: '8px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    opacity: submittingRole ? 0.75 : 1,
                    cursor: submittingRole ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingRole
                    ? 'Saving...'
                    : editingRole
                      ? 'Update Role'
                      : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN XÓA VAI TRÒ */}
      {deletingRole && (
        <div
          onClick={() => !isDeleting && setDeletingRole(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
              padding: '22px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#fef2f2',
                  color: '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconTrash size={20} />
              </div>
              <h3 style={{ margin: 0, fontSize: '16.5px', fontWeight: '700', color: '#0f172a' }}>
                Confirm Role Deletion
              </h3>
            </div>

            <p style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: '#64748b', lineHeight: 1.5 }}>
              Are you sure you want to delete the role{' '}
              <strong style={{ color: '#0f172a' }}>{deletingRole.name}</strong>? This action
              will remove all permission assignments associated with it.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDeletingRole(null)}
                disabled={isDeleting}
                style={{
                  height: '38px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  color: '#64748b',
                  fontSize: '13.5px',
                  fontWeight: '600',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                style={{
                  height: '38px',
                  padding: '0 18px',
                  borderRadius: '8px',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  opacity: isDeleting ? 0.75 : 1,
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete Role'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
