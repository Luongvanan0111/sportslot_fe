/**
 * Quản lý phiên làm việc, lưu trữ token và thông tin xác thực của người dùng.
 */

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'sportslot_access_token',
  REFRESH_TOKEN: 'sportslot_refresh_token',
  USER_INFO: 'sportslot_user_info',
};

export const authSession = {
  getAccessToken: () => {
    return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || null;
  },

  getRefreshToken: () => {
    return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN) || null;
  },

  getUser: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER_INFO);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  setSession: (accessToken, refreshToken, user) => {
    if (accessToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    }
    if (refreshToken) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user));
    }
  },

  setUser: (user) => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(user));
    }
  },

  clearSession: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_INFO);
  },

  isAuthenticated: () => {
    return Boolean(authSession.getAccessToken());
  },

  isAdminOrStaff: () => {
    const user = authSession.getUser();
    if (!user || !Array.isArray(user.roles)) return false;
    const lowerRoles = user.roles.map((r) => String(r).toLowerCase());
    return lowerRoles.includes('admin') || lowerRoles.includes('staff');
  },
};
