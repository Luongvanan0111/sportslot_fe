/**
 * Role & Permission Service kết nối trực tiếp với Backend endpoints
 * /api/v1/roles và /api/v1/permissions.
 */
import { apiClient } from './api';

export const roleService = {
  getRoles: (params) => apiClient('/api/v1/roles', { params }),

  getRoleDetail: (id) => apiClient(`/api/v1/roles/${id}`),

  createRole: (data) =>
    apiClient('/api/v1/roles', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateRole: (id, data) =>
    apiClient(`/api/v1/roles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteRole: (id) =>
    apiClient(`/api/v1/roles/${id}`, {
      method: 'DELETE',
    }),

  updatePermissions: (id, permissionIds) =>
    apiClient(`/api/v1/roles/${id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify({ permission_ids: permissionIds }),
    }),

  getPermissions: (params) => apiClient('/api/v1/permissions', { params }),
};
