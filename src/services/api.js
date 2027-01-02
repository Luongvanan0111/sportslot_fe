/**
 * API Client chuẩn hóa bọc Fetch API với tự động gán Bearer Token,
 * 401 Auto Refresh Token Interceptor có hàng đợi và trích xuất thông điệp tiếng Anh trực tiếp.
 */
import { authSession } from './authSession';

const rawBaseUrl =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8000';

const API_BASE_URL = rawBaseUrl ? rawBaseUrl.replace(/\/+$/, '') : '';

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

/**
 * Thực hiện làm mới Access Token độc lập (không đi qua Interceptor để tránh lặp vô hạn).
 */
const performRefreshToken = async () => {
  const refreshToken = authSession.getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    const errorMsg = data?.message || 'Session expired. Please sign in again.';
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  const newTokens = data.data;
  authSession.setSession(
    newTokens.access_token,
    newTokens.refresh_token,
    newTokens.user
  );
  return newTokens.access_token;
};

/**
 * Hàm apiClient chuẩn toàn ứng dụng.
 * @param {string} endpoint - Đường dẫn API (ví dụ: '/api/v1/auth/login')
 * @param {object} options - Cấu hình fetch (method, body, headers, params, v.v.)
 */
export async function apiClient(endpoint, options = {}) {
  const { params, headers = {}, _retry = false, ...customConfig } = options;

  let url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
  if (params && Object.keys(params).length > 0) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const token = authSession.getAccessToken();
  const requestHeaders = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...headers,
  };

  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const config = {
    ...customConfig,
    headers: requestHeaders,
  };

  const response = await fetch(url, config);

  // Xử lý mã lỗi 401 Unauthorized (Auto Refresh Token, chỉ retry tối đa 1 lần)
  if (
    response.status === 401 &&
    !_retry &&
    !endpoint.includes('/api/v1/auth/login') &&
    !endpoint.includes('/api/v1/auth/admin/login') &&
    !endpoint.includes('/api/v1/auth/sign-up') &&
    !endpoint.includes('/api/v1/auth/verify-otp') &&
    !endpoint.includes('/api/v1/auth/resend-otp') &&
    !endpoint.includes('/api/v1/auth/refresh-token') &&
    !endpoint.includes('/api/v1/auth/logout')
  ) {
    if (isRefreshing) {
      // Đã có request khác đang thực hiện refresh, đẩy request này vào hàng đợi
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newToken) =>
        apiClient(endpoint, {
          ...options,
          _retry: true,
          headers: {
            ...headers,
            Authorization: `Bearer ${newToken}`,
          },
        })
      );
    }

    isRefreshing = true;

    try {
      const newToken = await performRefreshToken();
      processQueue(null, newToken);

      // Thực hiện lại request ban đầu với token mới
      return apiClient(endpoint, {
        ...options,
        _retry: true,
        headers: {
          ...headers,
          Authorization: `Bearer ${newToken}`,
        },
      });
    } catch (refreshErr) {
      processQueue(refreshErr, null);
      authSession.clearSession();
      window.dispatchEvent(new CustomEvent('auth:expired'));
      throw refreshErr;
    } finally {
      isRefreshing = false;
    }
  }

  // Đọc JSON response
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const fallbackMsg =
      response.status === 401
        ? 'Unauthorized access'
        : response.status === 403
        ? 'Forbidden access'
        : response.status === 404
        ? 'Resource not found'
        : response.status === 413
        ? 'Request payload is too large'
        : response.status === 429
        ? 'Too many requests. Please wait a moment and try again.'
        : response.status === 503
        ? 'Service temporarily unavailable. Please try again shortly.'
        : 'Request failed. Please try again.';

    const errorMessage = data?.message || fallbackMsg;
    const error = new Error(errorMessage);
    error.status = response.status;
    error.data = data;
    error.errorCode = data?.error_code || null;
    error.details = data?.details || {};

    const retryAfterHeader = response.headers.get('Retry-After');
    if (retryAfterHeader) {
      const parsedRetry = Number.parseInt(retryAfterHeader, 10);
      if (Number.isFinite(parsedRetry) && parsedRetry > 0) {
        error.retryAfter = parsedRetry;
      }
    } else if (typeof data?.details?.retry_after === 'number') {
      error.retryAfter = data.details.retry_after;
    }

    throw error;
  }

  return data;
}
