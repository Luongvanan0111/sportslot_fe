import { useState } from 'react';
import { authService } from '../../services/auth.service';
import {
  INVALID_EMAIL_FORMAT_MSG,
  validateInternationalEmail,
} from '../../utils/emailValidation';
import {
  IconAlertCircle,
  IconArrowLeft,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
} from '../../components/icons';

export default function ClientLogin({
  initialEmail = '',
  onLoginSuccess,
  onNavigate,
  onOpenOtpForEmail,
  onForgotPassword,
}) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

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
    setUnverifiedEmail('');

    try {
      const data = await authService.login(cleanEmail, password);
      const user = data.user;

      setPassword('');

      if (onLoginSuccess) {
        onLoginSuccess(user);
      }
    } catch (err) {
      if (err.errorCode === 'ACCOUNT_UNVERIFIED') {
        setUnverifiedEmail(err.details?.email || cleanEmail);
      }
      if (err.message === INVALID_EMAIL_FORMAT_MSG) {
        setEmailError(INVALID_EMAIL_FORMAT_MSG);
        setErrorMsg('');
      } else {
        setErrorMsg(err.message || 'Email or password incorrect.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-shell">
      {/* Left Real-Photo Editorial Panel */}
      <aside
        className="auth-split-media"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.3) 45%, rgba(15, 23, 42, 0.82) 100%), url(/images/venues/badminton-1.jpg)',
        }}
      >
        <button
          type="button"
          onClick={() => onNavigate && onNavigate('/')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            padding: 0,
            color: '#ffffff',
            alignSelf: 'flex-start',
          }}
        >
          <span
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '9px',
              backgroundColor: '#059669',
              color: '#ffffff',
              fontSize: '20px',
              fontWeight: '800',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            S
          </span>
          <span style={{ fontSize: '19px', fontWeight: '700', letterSpacing: '-0.3px' }}>
            SportSlot
          </span>
        </button>

        <div style={{ maxWidth: '400px' }}>
          <h2
            style={{
              margin: '0 0 10px 0',
              fontSize: '26px',
              fontWeight: '700',
              lineHeight: 1.25,
              letterSpacing: '-0.3px',
            }}
          >
            Book your next court without the phone calls.
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '14.5px',
              color: '#e2e8f0',
              lineHeight: 1.55,
            }}
          >
            Check open slots across badminton, pickleball, football, tennis, and
            basketball venues near you.
          </p>
        </div>
      </aside>

      {/* Right Light Clean Form Panel */}
      <main className="auth-split-panel">
        {/* Top Back Navigation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('/')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: '#475569',
              fontSize: '13.5px',
              fontWeight: '600',
              padding: '6px 0',
            }}
          >
            <IconArrowLeft size={16} />
            Back to Home
          </button>
        </div>

        {/* Centered Light Form */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '28px 0',
          }}
        >
          <div style={{ width: '100%', maxWidth: '390px' }}>
            <div style={{ marginBottom: '26px' }}>
              <h1
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '26px',
                  fontWeight: '700',
                  color: '#0f172a',
                  letterSpacing: '-0.4px',
                }}
              >
                Log in to SportSlot
              </h1>
              <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>
                Enter your email and password to access your account.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '12px 14px',
                  marginBottom: '18px',
                  color: '#991b1b',
                  fontSize: '13.5px',
                  lineHeight: 1.45,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <IconAlertCircle
                    size={18}
                    color="#dc2626"
                    style={{ flexShrink: 0, marginTop: '1px' }}
                  />
                  <div style={{ flex: 1, wordBreak: 'break-word' }}>{errorMsg}</div>
                </div>

                {unverifiedEmail && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenOtpForEmail && onOpenOtpForEmail(unverifiedEmail)
                    }
                    style={{
                      alignSelf: 'flex-start',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      backgroundColor: '#059669',
                      color: '#ffffff',
                      fontSize: '12.5px',
                      fontWeight: '600',
                    }}
                  >
                    Verify email with OTP
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {/* Email */}
              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="client-email"
                  style={{
                    display: 'block',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    color: '#334155',
                    marginBottom: '6px',
                  }}
                >
                  Email
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '12px',
                      color: '#94a3b8',
                      display: 'flex',
                      pointerEvents: 'none',
                    }}
                  >
                    <IconMail size={17} />
                  </span>
                  <input
                    id="client-email"
                    type="email"
                    className="auth-light-input"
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
                    onBlur={() => {
                      if (email.trim()) {
                        setEmailError(validateInternationalEmail(email));
                      }
                    }}
                    placeholder="Enter your email"
                    maxLength={254}
                    autoComplete="email"
                    disabled={loading}
                    aria-invalid={Boolean(emailError)}
                    style={{
                      paddingLeft: '38px',
                      paddingRight: '12px',
                      borderColor: emailError ? '#dc2626' : undefined,
                    }}
                  />
                </div>
                {emailError && (
                  <p
                    role="alert"
                    style={{
                      margin: '6px 0 0 0',
                      fontSize: '12.5px',
                      color: '#dc2626',
                      lineHeight: 1.4,
                    }}
                  >
                    {emailError}
                  </p>
                )}
              </div>

              {/* Password */}
              <div style={{ marginBottom: '22px' }}>
                <label
                  htmlFor="client-password"
                  style={{
                    display: 'block',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    color: '#334155',
                    marginBottom: '6px',
                  }}
                >
                  Password
                </label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '12px',
                      color: '#94a3b8',
                      display: 'flex',
                      pointerEvents: 'none',
                    }}
                  >
                    <IconLock size={17} />
                  </span>
                  <input
                    id="client-password"
                    type={showPassword ? 'text' : 'password'}
                    className="auth-light-input"
                    value={password}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setPassword(nextVal);
                      if (passwordError && nextVal) {
                        setPasswordError('');
                      }
                    }}
                    placeholder="Enter your password"
                    maxLength={72}
                    autoComplete="current-password"
                    disabled={loading}
                    aria-invalid={Boolean(passwordError)}
                    style={{
                      paddingLeft: '38px',
                      paddingRight: '40px',
                      borderColor: passwordError ? '#dc2626' : undefined,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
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

                {/* Inline Password Error (trái) & Forgot Password Link (phải) */}
                <div
                  style={{
                    marginTop: '6px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: '12px',
                  }}
                >
                  {passwordError ? (
                    <p
                      role="alert"
                      style={{
                        margin: 0,
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.4,
                      }}
                    >
                      {passwordError}
                    </p>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      const clean = email.trim().toLowerCase();
                      if (onForgotPassword) {
                        onForgotPassword(clean);
                      } else if (onNavigate) {
                        onNavigate('/forgot-password');
                      }
                    }}
                    style={{
                      color: '#059669',
                      fontSize: '13px',
                      fontWeight: '600',
                      padding: 0,
                      flexShrink: 0,
                      cursor: loading ? 'not-allowed' : 'pointer',
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              {/* Submit */}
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
                    Logging in...
                  </>
                ) : (
                  'Log in'
                )}
              </button>
            </form>

            <div
              style={{
                marginTop: '24px',
                paddingTop: '18px',
                borderTop: '1px solid #e2e8f0',
                textAlign: 'center',
                fontSize: '13.5px',
                color: '#64748b',
              }}
            >
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('/register')}
                style={{
                  color: '#059669',
                  fontWeight: '600',
                  fontSize: '13.5px',
                  padding: 0,
                }}
              >
                Sign up
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
