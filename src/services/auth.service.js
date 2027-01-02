/**
 * Authentication Service kết nối trực tiếp với backend endpoints /api/v1/auth.
 */
import { apiClient } from './api';
import { authSession } from './authSession';

export const authService = {
  /**
   * Đăng ký tài khoản Khách hàng (user) hoặc Chủ sân (owner) bằng email và gửi OTP.
   */
  signUp: async (payload) => {
    const response = await apiClient('/api/v1/auth/sign-up', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return response;
  },

  /**
   * Xác thực mã OTP 6 chữ số để kích hoạt tài khoản (không tự lưu phiên đăng nhập).
   */
  verifyOtp: async (email, otpCode) => {
    const response = await apiClient('/api/v1/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp_code: otpCode }),
    });

    return response.data;
  },

  /**
   * Yêu cầu gửi lại mã OTP xác thực email mới.
   */
  resendOtp: async (email) => {
    return apiClient('/api/v1/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  /**
   * Hủy bản ghi đăng ký tạm bằng cancel_token một lần để người dùng sửa thông tin ngay.
   */
  cancelRegistration: async (email, cancelToken) => {
    return apiClient('/api/v1/auth/cancel-registration', {
      method: 'POST',
      body: JSON.stringify({ email, cancel_token: cancelToken }),
    });
  },

  /**
   * Yêu cầu gửi mã OTP 6 chữ số để đặt lại mật khẩu (/api/v1/auth/forgot-password).
   */
  forgotPassword: async (email) => {
    return apiClient('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  /**
   * Xác thực mã OTP quên mật khẩu và nhận reset_token một lần (/api/v1/auth/verify-reset-otp).
   */
  verifyResetOtp: async (email, otpCode) => {
    const response = await apiClient('/api/v1/auth/verify-reset-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp_code: otpCode }),
    });
    return response.data;
  },

  /**
   * Đặt mật khẩu mới bằng reset_token một lần (/api/v1/auth/reset-password).
   */
  resetPassword: async (payload) => {
    return apiClient('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  /**
   * Đăng nhập cổng Khách hàng / Chủ sân chỉ bằng email và mật khẩu (/api/v1/auth/login).
   */
  login: async (email, password) => {
    const response = await apiClient('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    const data = response.data;
    authSession.setSession(data.access_token, data.refresh_token, data.user);
    return data;
  },

  /**
   * Đăng nhập cổng Quản trị Admin Portal bằng email và mật khẩu (/api/v1/auth/admin/login).
   */
  adminLogin: async (email, password) => {
    const response = await apiClient('/api/v1/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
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
