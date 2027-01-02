import { useState } from 'react';
import { authService } from '../../services/auth.service';
import { authSession } from '../../services/authSession';
import {
  INVALID_EMAIL_FORMAT_MSG,
  validateInternationalEmail,
} from '../../utils/emailValidation';
import {
  IconLock,
  IconMail,
  IconEye,
  IconEyeOff,
  IconAlertCircle,
} from '../../components/icons';

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const nextEmailError = !cleanEmail
      ? 'Please enter your email address.'
      : validateInternationalEmail(cleanEmail);
    const nextPasswordError = !password ? 'Please enter your password.' : '';

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError || nextPasswordError) {
      setErrorMsg('');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const data = await authService.adminLogin(cleanEmail, password);
      const user = data.user;

      // Xác nhận lại quyền truy cập Admin Site (chặn tài khoản chỉ có role user/owner)
      if (!authSession.canAccessAdminSite(user)) {
        await authService.logout();
        throw new Error('Access denied. Administrator privileges required.');
      }

      setPassword('');
      if (onLoginSuccess) {
        onLoginSuccess(user);
      }
    } catch (err) {
      if (err.message === INVALID_EMAIL_FORMAT_MSG) {
        setEmailError(INVALID_EMAIL_FORMAT_MSG);
        setErrorMsg('');
      } else {
        // Hiển thị trực tiếp thông điệp lỗi tiếng Anh từ Backend
        setErrorMsg(err.message || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0b1329 0%, #0a0f1d 100%)',
        padding: '20px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#0f172a',
          borderRadius: '12px',
          border: '1px solid #1e293b',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
          padding: '36px 32px',
          boxSizing: 'border-box',
          color: '#ffffff',
        }}
      >
        {/* Logo & Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              width: '54px',
              height: '54px',
              backgroundColor: '#059669',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
              boxShadow: '0 10px 15px -3px rgba(5, 150, 105, 0.4)',
            }}
          >
            <span
              style={{
                fontSize: '30px',
                fontWeight: '800',
                color: '#ffffff',
                fontFamily: 'var(--font-sans)',
                letterSpacing: '-1px',
              }}
            >
              S
            </span>
          </div>

          <h1
            style={{
              fontSize: '22px',
              fontWeight: '700',
              margin: '0 0 6px 0',
              color: '#ffffff',
              letterSpacing: '-0.3px',
            }}
          >
            SportSlot Admin Portal
          </h1>
          <p
            style={{
              fontSize: '14px',
              color: '#94a3b8',
              margin: 0,
            }}
          >
            Sign in to the Admin Portal
          </p>
        </div>

        {/* Error Alert (Hiển thị trực tiếp err.message từ backend) */}
        {errorMsg && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid #ef4444',
              borderRadius: '8px',
              padding: '12px 14px',
              marginBottom: '20px',
              color: '#fca5a5',
              fontSize: '13.5px',
              lineHeight: 1.4,
            }}
          >
            <IconAlertCircle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div style={{ flex: 1, wordBreak: 'break-word' }}>{errorMsg}</div>
          </div>
        )}

        {/* Form đăng nhập */}
        <form onSubmit={handleSubmit} noValidate>
          {/* Input Email */}
          <div style={{ marginBottom: '18px' }}>
            <label
              htmlFor="admin-email"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '500',
                color: '#cbd5e1',
                marginBottom: '6px',
              }}
            >
              Email Address
            </label>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: '12px',
                  color: '#64748b',
                  display: 'flex',
                }}
              >
                <IconMail size={17} />
              </span>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setEmail(nextVal);
                  if (emailError) {
                    setEmailError(
                      nextVal.trim() ? validateInternationalEmail(nextVal) : ''
                    );
                  }
                }}
                placeholder="Enter your email"
                maxLength={254}
                autoComplete="email"
                disabled={loading}
                aria-invalid={Boolean(emailError)}
                style={{
                  width: '100%',
                  height: '42px',
                  backgroundColor: '#0b1329',
                  border: `1px solid ${emailError ? '#ef4444' : '#1e293b'}`,
                  borderRadius: '8px',
                  paddingLeft: '38px',
                  paddingRight: '12px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = emailError ? '#ef4444' : '#059669')
                }
                onBlur={(e) => {
                  const nextErr = email.trim()
                    ? validateInternationalEmail(email)
                    : '';
                  setEmailError(nextErr);
                  e.target.style.borderColor = nextErr ? '#ef4444' : '#1e293b';
                }}
              />
            </div>
            {emailError && (
              <p
                role="alert"
                style={{
                  margin: '6px 0 0 0',
                  fontSize: '12.5px',
                  color: '#f87171',
                  lineHeight: 1.4,
                }}
              >
                {emailError}
              </p>
            )}
          </div>

          {/* Input Password */}
          <div style={{ marginBottom: '24px' }}>
            <label
              htmlFor="password"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '500',
                color: '#cbd5e1',
                marginBottom: '6px',
              }}
            >
              Password
            </label>
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: '12px',
                  color: '#64748b',
                  display: 'flex',
                }}
              >
                <IconLock size={17} />
              </span>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  const nextVal = e.target.value;
                  setPassword(nextVal);
                  if (passwordError && nextVal) {
                    setPasswordError('');
                  }
                }}
                placeholder="Enter administrator password"
                autoComplete="current-password"
                disabled={loading}
                aria-invalid={Boolean(passwordError)}
                style={{
                  width: '100%',
                  height: '42px',
                  backgroundColor: '#0b1329',
                  border: `1px solid ${passwordError ? '#ef4444' : '#1e293b'}`,
                  borderRadius: '8px',
                  paddingLeft: '38px',
                  paddingRight: '40px',
                  color: '#ffffff',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = passwordError ? '#ef4444' : '#059669')
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = passwordError ? '#ef4444' : '#1e293b')
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                style={{
                  position: 'absolute',
                  right: '12px',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 0,
                }}
              >
                {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
              </button>
            </div>
            {passwordError && (
              <p
                role="alert"
                style={{
                  margin: '6px 0 0 0',
                  fontSize: '12.5px',
                  color: '#f87171',
                  lineHeight: 1.4,
                }}
              >
                {passwordError}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              height: '44px',
              backgroundColor: loading ? '#047857' : '#059669',
              color: '#ffffff',
              fontSize: '14.5px',
              fontWeight: '600',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'background-color 0.2s, transform 0.1s',
              opacity: loading ? 0.8 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = '#047857';
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.backgroundColor = '#059669';
            }}
          >
            {loading ? (
              <>
                <span
                  className="animate-spin"
                  style={{
                    display: 'inline-block',
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: '#ffffff',
                    borderRadius: '50%',
                  }}
                />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
