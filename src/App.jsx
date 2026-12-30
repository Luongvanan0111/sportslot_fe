import { useState, useEffect } from 'react';
import { authSession } from './services/authSession';
import { authService } from './services/auth.service';
import Login from './pages/management/Login';
import ManagementLayout from './layouts/ManagementLayout';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    authSession.isAuthenticated() && authSession.isAdminOrStaff()
  );
  const [currentUser, setCurrentUser] = useState(authSession.getUser());
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Khởi tạo kiểm tra phiên đăng nhập và đồng bộ profile mới nhất
  useEffect(() => {
    const initAuth = async () => {
      if (authSession.isAuthenticated()) {
        try {
          const freshUser = await authService.getCurrentUser();
          const roles = freshUser.roles || [];
          const hasAdmin = roles.some((r) =>
            ['admin', 'staff'].includes(String(r).toLowerCase())
          );

          if (hasAdmin) {
            setCurrentUser(freshUser);
            setIsAuthenticated(true);
          } else {
            authSession.clearSession();
            setIsAuthenticated(false);
            setCurrentUser(null);
          }
        } catch {
          // Nếu token hết hạn hoặc không hợp lệ
          if (!authSession.isAuthenticated()) {
            setIsAuthenticated(false);
            setCurrentUser(null);
          }
        }
      } else {
        setIsAuthenticated(false);
        setCurrentUser(null);
      }
      setCheckingAuth(false);
    };

    initAuth();

    // Lắng nghe các sự kiện hết hạn phiên hoặc đăng xuất
    const handleAuthExpired = () => {
      setIsAuthenticated(false);
      setCurrentUser(null);
    };

    const handleAuthLogout = () => {
      setIsAuthenticated(false);
      setCurrentUser(null);
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    window.addEventListener('auth:logout', handleAuthLogout);

    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
      window.removeEventListener('auth:logout', handleAuthLogout);
    };
  }, []);

  // Cơ chế Trap Back Button: Ngăn chặn Back button quay lại màn hình Login sau khi đã đăng nhập
  // nhưng vẫn cho phép quay lại từ subview (ví dụ Role Detail -> Role List)
  useEffect(() => {
    if (isAuthenticated) {
      window.history.pushState({ page: 'admin-dashboard' }, '', window.location.pathname);

      const handlePopState = (event) => {
        if (authSession.isAuthenticated() && event.state?.page !== 'admin-dashboard') {
          // Đẩy lại state để giữ người dùng tại dashboard, không tụt về trang Login
          window.history.pushState(
            { page: 'admin-dashboard' },
            '',
            window.location.pathname
          );
        }
      };

      window.addEventListener('popstate', handlePopState);
      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [isAuthenticated]);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    // Thay thế lịch sử điều hướng
    window.history.replaceState(
      { page: 'admin-dashboard' },
      '',
      window.location.pathname
    );
  };

  const handleLogoutSuccess = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  if (checkingAuth) {
    return (
      <div
        style={{
          minHeight: '100vh',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0b1329',
          color: '#ffffff',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            className="animate-spin"
            style={{
              width: '36px',
              height: '36px',
              border: '3px solid rgba(5, 150, 105, 0.2)',
              borderTopColor: '#059669',
              borderRadius: '50%',
              margin: '0 auto 16px auto',
            }}
          />
          <div style={{ fontSize: '14px', color: '#94a3b8' }}>
            Starting SportSlot Admin session...
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {isAuthenticated ? (
        <ManagementLayout user={currentUser} onLogout={handleLogoutSuccess} />
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </>
  );
}
