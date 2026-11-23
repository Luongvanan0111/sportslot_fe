/**
 * Authentication Service kết nối trực tiếp với backend endpoints /api/v1/auth.
 */
import { apiClient } from './api';
import { authSession } from './authSession';

export const authService = {
  /**
   * Đăng nhập người dùng bằng email/username và mật khẩu.
   */
  signIn: async (identifier, password) => {
    const response = await apiClient('/api/v1/auth/sign-in', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });

    const data = response.data;
    authSession.setSession(data.access_token, data.refresh_token, data.user);
    return data;
  },

  /**
   * Làm mới Access Token phiên làm việc.
   */
  refreshToken: async () => {
    const currentRefreshToken = authSession.getRefreshToken();
    if (!currentRefreshToken) {
      throw new Error('No refresh token found');
    }

    const response = await apiClient('/api/v1/auth/refresh-token', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: currentRefreshToken }),
    });

    const data = response.data;
    authSession.setSession(data.access_token, data.refresh_token, data.user);
    return data;
  },

  /**
   * Lấy thông tin tài khoản hiện tại (profile, roles, permissions).
   */
  getCurrentUser: async () => {
    const response = await apiClient('/api/v1/auth/me');
    const user = response.data;
    authSession.setUser(user);
    return user;
  },

  /**
   * Đăng xuất, thu hồi refresh token tại backend và dọn sạch session client.
   */
  logout: async () => {
    try {
      const refreshToken = authSession.getRefreshToken();
      await apiClient('/api/v1/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
    } catch (err) {
      // Log lỗi nhưng vẫn dọn dẹp phiên ở client
      console.warn('Backend logout warning:', err.message);
    } finally {
      authSession.clearSession();
      window.dispatchEvent(new CustomEvent('auth:logout'));
    }
  },
};
