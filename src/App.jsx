import { useState, useEffect, useCallback } from 'react';
import { authSession } from './services/authSession';
import { authService } from './services/auth.service';
import ToastContainer from './components/Toast';
import ManagementLayout from './layouts/ManagementLayout';
import AdminLogin from './pages/management/Login';
import HomePage from './pages/client/HomePage';
import Register from './pages/client/Register';
import RegisterSuccess from './pages/client/RegisterSuccess';
import ClientLogin from './pages/client/ClientLogin';
import ForgotPassword from './pages/client/ForgotPassword';
import AccountHome from './pages/client/AccountHome';

const cleanPath = (pathname) => (pathname || '').replace(/\/+$/, '') || '/';

const isAdminPath = (pathname) => {
  const clean = cleanPath(pathname);
  return clean === '/admin' || clean.startsWith('/admin/');
};

const normalizeAdminPath = (pathname) => {
  const clean = cleanPath(pathname);
  if (/^\/admin\/roles(\/\d+)?$/.test(clean)) return clean;
  if (clean === '/admin/terms') return '/admin/terms';
  return '/admin/dashboard';
};

export default function App() {
  const [currentPath, setCurrentPath] = useState(() =>
    cleanPath(window.location.pathname)
  );
  const [currentUser, setCurrentUser] = useState(() =>
    authSession.isAuthenticated() ? authSession.getUser() : null
  );
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [registerPrefill, setRegisterPrefill] = useState(null);
  const [verifiedRegistrationEmail, setVerifiedRegistrationEmail] = useState('');
  const [loginPrefillEmail, setLoginPrefillEmail] = useState('');
  const [forgotPasswordPrefillEmail, setForgotPasswordPrefillEmail] = useState('');
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const navigate = useCallback((targetPath) => {
    const nextPath = cleanPath(targetPath);
    if (nextPath !== '/register') {
      setRegisterPrefill(null);
    }
    if (nextPath !== '/register/success') {
      setVerifiedRegistrationEmail('');
    }
    if (nextPath !== '/login') {
      setLoginPrefillEmail('');
    }
    if (nextPath !== '/forgot-password') {
      setForgotPasswordPrefillEmail('');
    }
    if (cleanPath(window.location.pathname) !== nextPath) {
      window.history.pushState({ path: nextPath }, '', nextPath);
    }
    setCurrentPath(nextPath);
  }, []);

  // Kiểm tra và đồng bộ phiên đăng nhập khi tải trang
  useEffect(() => {
    const initAuth = async () => {
      if (authSession.isAuthenticated()) {
        try {
          const freshUser = await authService.getCurrentUser();
          setCurrentUser(freshUser);
        } catch {
          if (!authSession.isAuthenticated()) {
            setCurrentUser(null);
          }
        }
      } else {
        setCurrentUser(null);
      }
      setCheckingAuth(false);
    };

    initAuth();

    const handleAuthExpired = () => {
      setCurrentUser(null);
    };

    const handleAuthLogout = () => {
      setCurrentUser(null);
    };

    const handlePopState = () => {
      setCurrentPath(cleanPath(window.location.pathname));
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    window.addEventListener('auth:logout', handleAuthLogout);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
      window.removeEventListener('auth:logout', handleAuthLogout);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Tách bạch 2 phân hệ:
  // - Client Site (/, /login, /register, /account): mọi role đều có thể đăng nhập và sử dụng
  // - Admin Site (/admin/login, /admin/*): chặn tài khoản chỉ có role user/owner
  const canAccessAdmin = authSession.canAccessAdminSite(currentUser);
  let activeView = 'client-home';
  let expectedPath = '/';

  if (isAdminPath(currentPath)) {
    if (currentUser && canAccessAdmin) {
      activeView = 'admin-layout';
      expectedPath = normalizeAdminPath(currentPath);
    } else if (currentUser) {
      // Tài khoản chỉ có role user/owner không được phép vào /admin/*
      activeView = 'client-account';
      expectedPath = '/account';
    } else {
      activeView = 'admin-login';
      expectedPath = '/admin/login';
    }
  } else if (currentPath === '/login') {
    if (currentUser) {
      activeView = 'client-account';
      expectedPath = '/account';
    } else {
      activeView = 'client-login';
      expectedPath = '/login';
    }
  } else if (currentPath === '/forgot-password') {
    if (currentUser) {
      activeView = 'client-account';
      expectedPath = '/account';
    } else {
      activeView = 'client-forgot-password';
      expectedPath = '/forgot-password';
    }
  } else if (currentPath === '/register') {
    if (currentUser) {
      activeView = 'client-account';
      expectedPath = '/account';
    } else {
      activeView = 'client-register';
      expectedPath = '/register';
    }
  } else if (currentPath === '/register/success') {
    if (currentUser) {
      activeView = 'client-account';
      expectedPath = '/account';
    } else if (verifiedRegistrationEmail) {
      activeView = 'client-register-success';
      expectedPath = '/register/success';
    } else {
      activeView = 'client-login';
      expectedPath = '/login';
    }
  } else if (currentPath === '/account') {
    if (currentUser) {
      activeView = 'client-account';
      expectedPath = '/account';
    } else {
      activeView = 'client-login';
      expectedPath = '/login';
    }
  } else {
    // Đường dẫn gốc "/" (hoặc bất kỳ path public nào khác) -> hiển thị HomePage
    activeView = 'client-home';
    expectedPath = '/';
  }

  // Cập nhật tiêu đề tab trình duyệt theo đúng phân hệ
  useEffect(() => {
    if (activeView === 'admin-layout' || activeView === 'admin-login') {
      document.title = 'SportSlot Admin Portal';
    } else if (activeView === 'client-login') {
      document.title = 'Log in — SportSlot';
    } else if (activeView === 'client-forgot-password') {
      document.title = 'Forgot Password — SportSlot';
    } else if (activeView === 'client-register') {
      document.title = 'Sign up — SportSlot';
    } else if (activeView === 'client-register-success') {
      document.title = 'Registration Successful — SportSlot';
    } else if (activeView === 'client-account') {
      document.title = 'My Account — SportSlot';
    } else {
      document.title = 'SportSlot — Sports Court Booking';
    }
  }, [activeView]);

  // Đồng bộ Clean URL và Trap Back Button cho Admin Dashboard
  useEffect(() => {
    if (checkingAuth) return undefined;

    if (activeView === 'admin-layout') {
      if (
        cleanPath(window.location.pathname) !== expectedPath ||
        window.history.state?.page !== 'admin-dashboard'
      ) {
        window.history.replaceState({ page: 'admin-dashboard' }, '', expectedPath);
        window.history.pushState({ page: 'admin-dashboard' }, '', expectedPath);
      }

      const handleAdminPopState = (event) => {
        if (authSession.isAuthenticated() && event.state?.page !== 'admin-dashboard') {
          const safePath = normalizeAdminPath(window.location.pathname);
          window.history.pushState({ page: 'admin-dashboard' }, '', safePath);
        }
      };

      window.addEventListener('popstate', handleAdminPopState);
      return () => {
        window.removeEventListener('popstate', handleAdminPopState);
      };
    }

    if (cleanPath(window.location.pathname) !== expectedPath) {
      window.history.replaceState({ page: activeView }, '', expectedPath);
    }
    return undefined;
  }, [activeView, expectedPath, checkingAuth]);

  const handleAdminLoginSuccess = (user) => {
    setCurrentUser(user);
    const dashboardState = { page: 'admin-dashboard', tab: 'overview' };
    window.history.replaceState(dashboardState, '', '/admin/dashboard');
    window.history.pushState(dashboardState, '', '/admin/dashboard');
    setCurrentPath('/admin/dashboard');
  };

  const handleAdminLogoutSuccess = () => {
    setCurrentUser(null);
    window.history.replaceState({ page: 'admin-login' }, '', '/admin/login');
    setCurrentPath('/admin/login');
  };

  const handleClientVerified = (verifiedUser) => {
    const verifiedEmail = verifiedUser?.email || '';
    setRegisterPrefill(null);
    setVerifiedRegistrationEmail(verifiedEmail);
    window.history.pushState(
      { path: '/register/success' },
      '',
      '/register/success'
    );
    setCurrentPath('/register/success');
  };

  const handleGoToLoginFromSuccess = useCallback(() => {
    setLoginPrefillEmail(verifiedRegistrationEmail);
    setVerifiedRegistrationEmail('');
    window.history.replaceState({ path: '/login' }, '', '/login');
    setCurrentPath('/login');
  }, [verifiedRegistrationEmail]);

  const handleClientLoginSuccess = (user) => {
    setLoginPrefillEmail('');
    setCurrentUser(user);
    showToast(
      `Signed in as ${user?.profile?.full_name || user?.username}.`,
      'success'
    );
    navigate('/account');
  };

  const handleClientLogout = async () => {
    await authService.logout();
    setCurrentUser(null);
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  const handleOpenForgotPassword = (prefillEmail = '') => {
    setForgotPasswordPrefillEmail(prefillEmail || '');
    window.history.pushState({ path: '/forgot-password' }, '', '/forgot-password');
    setCurrentPath('/forgot-password');
  };

  const handleGoToLoginFromReset = useCallback((resetEmail = '') => {
    setLoginPrefillEmail(resetEmail || '');
    setForgotPasswordPrefillEmail('');
    window.history.replaceState({ path: '/login' }, '', '/login');
    setCurrentPath('/login');
  }, []);

  const handleOpenOtpForEmail = (email) => {
    setRegisterPrefill({
      step: 'otp',
      email,
    });
    window.history.pushState({ path: '/register' }, '', '/register');
    setCurrentPath('/register');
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
          backgroundColor: '#f8fafc',
          color: '#0f172a',
          fontFamily: 'var(--font-sans)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            className="animate-spin"
            style={{
              width: '32px',
              height: '32px',
              border: '3px solid #e2e8f0',
              borderTopColor: '#059669',
              borderRadius: '50%',
              margin: '0 auto 12px auto',
            }}
          />
          <div style={{ fontSize: '14px', color: '#64748b' }}>
            Loading SportSlot...
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {activeView === 'admin-layout' && (
        <ManagementLayout user={currentUser} onLogout={handleAdminLogoutSuccess} />
      )}

      {activeView === 'admin-login' && (
        <AdminLogin onLoginSuccess={handleAdminLoginSuccess} />
      )}

      {activeView === 'client-home' && (
        <HomePage
          clientUser={currentUser}
          onNavigate={navigate}
          onLogout={handleClientLogout}
          showToast={showToast}
        />
      )}

      {activeView === 'client-register' && (
        <Register
          key={
            registerPrefill
              ? `${registerPrefill.step}-${registerPrefill.email}`
              : 'form-default'
          }
          initialStep={registerPrefill?.step || 'form'}
          initialEmail={registerPrefill?.email || ''}
          onNavigate={navigate}
          onAccountVerified={handleClientVerified}
          showToast={showToast}
        />
      )}

      {activeView === 'client-register-success' && (
        <RegisterSuccess
          email={verifiedRegistrationEmail}
          onGoToLogin={handleGoToLoginFromSuccess}
          onNavigate={navigate}
        />
      )}

      {activeView === 'client-login' && (
        <ClientLogin
          key={loginPrefillEmail || 'login-default'}
          initialEmail={loginPrefillEmail}
          onLoginSuccess={handleClientLoginSuccess}
          onNavigate={navigate}
          onOpenOtpForEmail={handleOpenOtpForEmail}
          onForgotPassword={handleOpenForgotPassword}
        />
      )}

      {activeView === 'client-forgot-password' && (
        <ForgotPassword
          key={forgotPasswordPrefillEmail || 'forgot-default'}
          initialEmail={forgotPasswordPrefillEmail}
          onNavigate={navigate}
          onResetCompleteGoToLogin={handleGoToLoginFromReset}
          showToast={showToast}
        />
      )}

      {activeView === 'client-account' && (
        <AccountHome
          user={currentUser}
          onLogout={handleClientLogout}
          onNavigate={navigate}
        />
      )}

      {activeView !== 'admin-layout' && (
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      )}
    </>
  );
}
