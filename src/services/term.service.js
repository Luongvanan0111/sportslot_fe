/**
 * Terms of Service API Client connecting directly to /api/v1/terms endpoints.
 */
import { apiClient } from './api';

export const termService = {
  getTerms: (params) => apiClient('/api/v1/terms', { params }),

  getActiveTerm: () => apiClient('/api/v1/terms/active'),

  getTermDetail: (id) => apiClient(`/api/v1/terms/${id}`),

  createTerm: (data) =>
    apiClient('/api/v1/terms', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateTerm: (id, data) =>
    apiClient(`/api/v1/terms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  activateTerm: (id) =>
    apiClient(`/api/v1/terms/${id}/activate`, {
      method: 'POST',
    }),

  deleteTerm: (id) =>
    apiClient(`/api/v1/terms/${id}`, {
      method: 'DELETE',
    }),
};
