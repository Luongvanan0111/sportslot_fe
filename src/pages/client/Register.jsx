import { useState, useEffect, useRef } from 'react';
import { authService } from '../../services/auth.service';
import { termService } from '../../services/term.service';
import {
  INVALID_EMAIL_FORMAT_MSG,
  validateInternationalEmail,
} from '../../utils/emailValidation';
import {
  IconAlertCircle,
  IconArrowLeft,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconFileText,
  IconLock,
  IconMail,
  IconX,
} from '../../components/icons';

const DEFAULT_OTP_EXPIRY_SECONDS = 300;
const DEFAULT_RESEND_COOLDOWN_SECONDS = 60;

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/;

function evaluatePasswordRules(password) {
  return [
    {
      id: 'length',
      label: '8-72 characters',
      valid: password.length >= 8 && password.length <= 72,
    },
    {
      id: 'upper',
      label: 'Uppercase (A-Z)',
      valid: /[A-Z]/.test(password),
    },
    {
      id: 'lower',
      label: 'Lowercase (a-z)',
      valid: /[a-z]/.test(password),
    },
    {
      id: 'digit',
      label: 'Number (0-9)',
      valid: /[0-9]/.test(password),
    },
    {
      id: 'special',
      label: 'Special char (!@#$...)',
      valid: SPECIAL_CHAR_REGEX.test(password),
    },
  ];
}

function formatSeconds(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function Register({
  initialStep = 'form',
  initialEmail = '',
  onNavigate,
  onAccountVerified,
  showToast,
}) {
  const [step, setStep] = useState(
    initialStep === 'otp' && initialEmail ? 'otp' : 'form'
  );

  // Step 1 fields: ONLY email, password, confirm_password, terms_accepted (role defaults to 'user' on BE)
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Terms Modal state
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [activeTerm, setActiveTerm] = useState(null);
  const [termsLoading, setTermsLoading] = useState(false);
  const [termsError, setTermsError] = useState('');

  // Step 2 OTP state
  const [pendingEmail, setPendingEmail] = useState(() =>
    initialStep === 'otp' && initialEmail ? initialEmail.trim().toLowerCase() : ''
  );
  const [cancelToken, setCancelToken] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(
    DEFAULT_OTP_EXPIRY_SECONDS
  );
  const [resendCooldown, setResendCooldown] = useState(
    initialStep === 'otp' ? 0 : DEFAULT_RESEND_COOLDOWN_SECONDS
  );

  // UI state
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingWaitSeconds, setPendingWaitSeconds] = useState(0);

  const otpRefs = useRef([]);

  const passwordRules = evaluatePasswordRules(password);
  const passedRulesCount = passwordRules.filter((r) => r.valid).length;
  const allPasswordRulesValid = passedRulesCount === passwordRules.length;
  const passwordsMatch = Boolean(confirmPassword) && password === confirmPassword;

  useEffect(() => {
    if (step !== 'otp') return undefined;

    const timer = window.setInterval(() => {
      setOtpExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step !== 'form' || pendingWaitSeconds <= 0) return undefined;

    const timer = window.setInterval(() => {
      setPendingWaitSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step, pendingWaitSeconds]);

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const handleOpenTermsModal = async () => {
    setShowTermsModal(true);
    if (activeTerm || termsLoading) return;

    setTermsLoading(true);
    setTermsError('');
    try {
      const res = await termService.getActiveTerm();
      setActiveTerm(res.data || null);
    } catch (err) {
      if (err.status === 404) {
        setActiveTerm({
          title: 'SportSlot Terms of Service & Privacy Policy',
          content:
            'By creating a SportSlot account, you agree to provide accurate registration details, keep your password and one-time verification codes confidential, and comply with SportSlot platform rules.',
        });
      } else {
        setTermsError(err.message || 'Unable to load Terms of Service.');
      }
    } finally {
      setTermsLoading(false);
    }
  };

  const validateRegistrationForm = () => {
    const cleanEmail = email.trim().toLowerCase();
    const nextEmailError = !cleanEmail
      ? 'Please enter your email address.'
      : validateInternationalEmail(cleanEmail);

    let nextPasswordError = '';
    if (!password) {
      nextPasswordError = 'Please enter your password.';
    } else if (password !== password.trim()) {
      nextPasswordError = 'Password cannot start or end with spaces.';
    } else if (!allPasswordRulesValid) {
      nextPasswordError = 'Password does not meet all security requirements.';
    }

    let nextConfirmError = '';
    if (!confirmPassword) {
      nextConfirmError = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      nextConfirmError = 'Password confirmation does not match.';
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmPasswordError(nextConfirmError);

    if (nextEmailError || nextPasswordError || nextConfirmError) {
      setErrorMsg('');
      return null;
    }

    if (!termsAccepted) {
      return 'You must accept the Terms of Service to register.';
    }

    return '';
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setPendingWaitSeconds(0);
    const validationError = validateRegistrationForm();
    if (validationError === null) {
      return;
    }
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();

    try {
      const response = await authService.signUp({
        email: cleanEmail,
        password,
        confirm_password: confirmPassword,
        terms_accepted: true,
      });

      const data = response.data || {};
      setPassword('');
      setConfirmPassword('');
      setPendingEmail(data.email || cleanEmail);
      setCancelToken(data.cancel_token || '');
      setOtpDigits(['', '', '', '', '', '']);
      setOtpError('');
      setOtpExpirySeconds(
        data.otp_expires_in_seconds || DEFAULT_OTP_EXPIRY_SECONDS
      );
      setResendCooldown(
        data.resend_cooldown_seconds ?? DEFAULT_RESEND_COOLDOWN_SECONDS
      );
      setStep('otp');

      if (showToast) {
        showToast(
          response.message ||
            'Registration successful. Please check your email for the 6-digit verification code.',
          'success'
        );
      }
    } catch (err) {
      if (err.errorCode === 'PENDING_VERIFICATION_EXISTS') {
        const retrySec = Number(err.details?.retry_after_seconds);
        if (Number.isFinite(retrySec) && retrySec > 0) {
          setPendingWaitSeconds(Math.ceil(retrySec));
          setEmailError('');
        } else {
          setPendingWaitSeconds(0);
          setEmailError(
            err.message ||
              'This email already has a pending verification. Please check your inbox and try again shortly.'
          );
        }
        setErrorMsg('');
      } else if (
        err.status === 409 ||
        err.message === INVALID_EMAIL_FORMAT_MSG
      ) {
        setPendingWaitSeconds(0);
        setEmailError(err.message || INVALID_EMAIL_FORMAT_MSG);
        setErrorMsg('');
      } else {
        setPendingWaitSeconds(0);
        setErrorMsg(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, rawValue) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (otpError) setOtpError('');
    setErrorMsg('');

    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (!pasted) return;

    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setOtpDigits(next);
    if (otpError) setOtpError('');
    setErrorMsg('');
    const focusIndex = Math.min(pasted.length, 5);
    otpRefs.current[focusIndex]?.focus();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (loading) return;

    const otpCode = otpDigits.join('');
    if (otpCode.length !== 6) {
      setOtpError('Please enter the complete 6-digit verification code.');
      setErrorMsg('');
      return;
    }

    const targetEmail = (pendingEmail || email).trim().toLowerCase();
    setLoading(true);
    setOtpError('');
    setErrorMsg('');

    try {
      const data = await authService.verifyOtp(targetEmail, otpCode);
      setCancelToken('');
      setOtpDigits(['', '', '', '', '', '']);
      setOtpError('');
      if (showToast) {
        showToast(
          'Email verified successfully. Your account is now active.',
          'success'
        );
      }
      if (onAccountVerified) {
        onAccountVerified(data.user);
      }
    } catch (err) {
      if (err.status === 429) {
        setOtpDigits(['', '', '', '', '', '']);
        setOtpError(
          err.message ||
            'Maximum verification attempts exceeded. Please request a new verification code.'
        );
        setErrorMsg('');
      } else if (err.status === 400) {
        setOtpError(
          'Invalid or expired code. Please enter the correct 6-digit verification code.'
        );
        setErrorMsg('');
      } else {
        setErrorMsg(err.message || 'Unable to verify code. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending || resendCooldown > 0) return;

    const targetEmail = (pendingEmail || email).trim().toLowerCase();
    if (!targetEmail) {
      setErrorMsg('Please provide your registered email address.');
      return;
    }

    setResending(true);
    setOtpError('');
    setErrorMsg('');

    try {
      const response = await authService.resendOtp(targetEmail);
      const nextCooldown =
        response.data?.resend_cooldown_seconds ?? DEFAULT_RESEND_COOLDOWN_SECONDS;
      setOtpDigits(['', '', '', '', '', '']);
      setOtpExpirySeconds(DEFAULT_OTP_EXPIRY_SECONDS);
      setResendCooldown(nextCooldown);
      otpRefs.current[0]?.focus();

      if (showToast) {
        showToast(
          response.message ||
            'A new verification code has been sent to your email.',
          'info'
        );
      }
    } catch (err) {
      if (err.status === 429 && err.retryAfter) {
        setResendCooldown(err.retryAfter);
      }
      setErrorMsg(err.message || 'Unable to resend verification code.');
    } finally {
      setResending(false);
    }
  };

  const cancelPendingIfNeeded = async () => {
    const targetEmail = (pendingEmail || email).trim().toLowerCase();
    if (!cancelToken || !targetEmail) return;

    const tokenToCancel = cancelToken;
    setCancelToken('');
    try {
      await authService.cancelRegistration(targetEmail, tokenToCancel);
    } catch {
      // Không chặn thao tác quay lại nếu mạng gián đoạn; bản ghi sẽ tự hết hạn theo TTL
    }
  };

  const handleBackToRegistration = async () => {
    if (loading || cancelling) return;

    const hadCancelToken = Boolean(cancelToken);
    const preservedEmail = (pendingEmail || email).trim().toLowerCase();

    setCancelling(true);
    try {
      await cancelPendingIfNeeded();
    } finally {
      setCancelling(false);
    }

    // Giữ lại địa chỉ email để người dùng sửa nhanh, xóa sạch mật khẩu và OTP cũ
    setEmail(preservedEmail);
    setPassword('');
    setConfirmPassword('');
    setOtpDigits(['', '', '', '', '', '']);
    setOtpError('');
    setErrorMsg('');
    setPendingWaitSeconds(0);
    setStep('form');

    if (hadCancelToken && showToast) {
      showToast(
        'Previous verification code cancelled. You can edit your details and register again.',
        'info'
      );
    }
  };

  const handleNavigateAway = (targetPath) => {
    // Rời sang Home/Log in vẫn giữ nguyên user status='unverified' và OTP còn hiệu lực
    if (cancelling) return;
    if (onNavigate) {
      onNavigate(targetPath);
    }
  };

  const hasEmailError = Boolean(emailError) || pendingWaitSeconds > 0;

  const strengthColor =
    passedRulesCount <= 2
      ? '#dc2626'
      : passedRulesCount <= 4
      ? '#d97706'
      : '#059669';

  return (
    <div className="auth-split-shell">
      {/* Left Real-Photo Editorial Panel */}
      <aside
        className="auth-split-media"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.28) 45%, rgba(15, 23, 42, 0.82) 100%), url(/images/venues/pickleball-1.jpg)',
        }}
      >
        <button
          type="button"
          disabled={cancelling}
          onClick={() => handleNavigateAway('/')}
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
            Create one account to book any court.
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '14.5px',
              color: '#e2e8f0',
              lineHeight: 1.55,
            }}
          >
            Verify your email once with a 6-digit code to activate your account and
            start reserving time slots.
          </p>
        </div>
      </aside>

      {/* Right Light Clean Form Panel */}
      <main className="auth-split-panel">
        {/* Top Navigation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
          }}
        >
          <button
            type="button"
            disabled={cancelling}
            onClick={() => handleNavigateAway('/')}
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
          <div style={{ width: '100%', maxWidth: '400px' }}>
            <div style={{ marginBottom: '24px' }}>
              <h1
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '26px',
                  fontWeight: '700',
                  color: '#0f172a',
                  letterSpacing: '-0.4px',
                }}
              >
                {step === 'form' ? 'Create an account' : 'Verify your email'}
              </h1>
              <p style={{ margin: 0, fontSize: '14px', color: '#64748b' }}>
                {step === 'form'
                  ? 'Sign up with your email and password to get started.'
                  : 'Enter the 6-digit verification code sent to your inbox.'}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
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
                <IconAlertCircle
                  size={18}
                  color="#dc2626"
                  style={{ flexShrink: 0, marginTop: '1px' }}
                />
                <div style={{ flex: 1, wordBreak: 'break-word' }}>{errorMsg}</div>
              </div>
            )}

            {/* ==================== STEP 1: EMAIL + PASSWORD + CONFIRM + TERMS ==================== */}
            {step === 'form' && (
              <form onSubmit={handleRegisterSubmit} noValidate>
                {/* Email */}
                <div style={{ marginBottom: '16px' }}>
                  <label
                    htmlFor="reg-email"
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
                      id="reg-email"
                      type="email"
                      className="auth-light-input"
                      value={email}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setEmail(nextVal);
                        if (pendingWaitSeconds > 0) setPendingWaitSeconds(0);
                        if (emailError) {
                          setEmailError(
                            nextVal.trim() ? validateInternationalEmail(nextVal) : ''
                          );
                        }
                      }}
                      onBlur={() => {
                        if (email.trim() && pendingWaitSeconds === 0) {
                          setEmailError(validateInternationalEmail(email));
                        }
                      }}
                      placeholder="Enter your email"
                      maxLength={254}
                      autoComplete="email"
                      disabled={loading}
                      aria-invalid={hasEmailError}
                      style={{
                        paddingLeft: '38px',
                        paddingRight: '12px',
                        borderColor: hasEmailError ? '#dc2626' : undefined,
                      }}
                    />
                  </div>
                  {pendingWaitSeconds > 0 ? (
                    <p
                      role="alert"
                      style={{
                        margin: '6px 0 0 0',
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.45,
                      }}
                    >
                      This email already has a pending verification. Please check your
                      inbox or try again in{' '}
                      <strong
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: '600',
                        }}
                      >
                        {formatSeconds(pendingWaitSeconds)}
                      </strong>
                      .
                    </p>
                  ) : (
                    emailError && (
                      <p
                        role="alert"
                        style={{
                          margin: '6px 0 0 0',
                          fontSize: '12.5px',
                          color: '#dc2626',
                          lineHeight: 1.45,
                        }}
                      >
                        {emailError}
                      </p>
                    )
                  )}
                </div>

                {/* Password */}
                <div style={{ marginBottom: '12px' }}>
                  <label
                    htmlFor="reg-password"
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
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      className="auth-light-input"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError('');
                      }}
                      placeholder="Create a strong password"
                      maxLength={72}
                      autoComplete="new-password"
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
                  {passwordError && (
                    <p
                      role="alert"
                      style={{
                        margin: '6px 0 0 0',
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.4,
                      }}
                    >
                      {passwordError}
                    </p>
                  )}

                  {/* Compact Light Password Strength Bar & Checklist */}
                  <div style={{ marginTop: '8px' }}>
                    <div
                      style={{
                        height: '4px',
                        borderRadius: '999px',
                        backgroundColor: '#e2e8f0',
                        overflow: 'hidden',
                        marginBottom: '8px',
                      }}
                    >
                      <div
                        style={{
                          width: `${(passedRulesCount / passwordRules.length) * 100}%`,
                          height: '100%',
                          backgroundColor: strengthColor,
                          transition: 'width 0.2s ease, background-color 0.2s ease',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '4px 10px',
                      }}
                    >
                      {passwordRules.map((rule) => (
                        <div
                          key={rule.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '12px',
                            color: rule.valid ? '#059669' : '#64748b',
                          }}
                        >
                          <IconCheck
                            size={12}
                            color={rule.valid ? '#059669' : '#cbd5e1'}
                            style={{ flexShrink: 0 }}
                          />
                          <span>{rule.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Confirm Password */}
                <div style={{ marginBottom: '16px' }}>
                  <label
                    htmlFor="reg-confirm-password"
                    style={{
                      display: 'block',
                      fontSize: '13.5px',
                      fontWeight: '600',
                      color: '#334155',
                      marginBottom: '6px',
                    }}
                  >
                    Confirm Password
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
                      id="reg-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      className="auth-light-input"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (confirmPasswordError) setConfirmPasswordError('');
                      }}
                      placeholder="Re-enter your password"
                      maxLength={72}
                      autoComplete="new-password"
                      disabled={loading}
                      aria-invalid={Boolean(confirmPasswordError)}
                      style={{
                        paddingLeft: '38px',
                        paddingRight: '40px',
                        borderColor: confirmPasswordError
                          ? '#dc2626'
                          : confirmPassword
                          ? passwordsMatch
                            ? '#059669'
                            : '#dc2626'
                          : undefined,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      tabIndex={-1}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                      style={{
                        position: 'absolute',
                        right: '12px',
                        color: '#64748b',
                        display: 'flex',
                        alignItems: 'center',
                        padding: 0,
                      }}
                    >
                      {showConfirmPassword ? (
                        <IconEyeOff size={18} />
                      ) : (
                        <IconEye size={18} />
                      )}
                    </button>
                  </div>
                  {confirmPasswordError && (
                    <p
                      role="alert"
                      style={{
                        margin: '6px 0 0 0',
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.4,
                      }}
                    >
                      {confirmPasswordError}
                    </p>
                  )}
                </div>

                {/* Accept Terms (không cho tick trực tiếp — bắt buộc mở & bấm Accept trong modal) */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={termsAccepted}
                  disabled={loading}
                  onClick={() => {
                    if (!loading) handleOpenTermsModal();
                  }}
                  style={{
                    width: '100%',
                    minHeight: '44px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '11px',
                    marginBottom: '20px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    textAlign: 'left',
                    backgroundColor: termsAccepted ? '#f0fdf4' : '#ffffff',
                    border: `1px solid ${termsAccepted ? '#86efac' : '#cbd5e1'}`,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'border-color 0.15s ease, background-color 0.15s ease',
                    boxSizing: 'border-box',
                  }}
                  onMouseEnter={(e) => {
                    if (!loading && !termsAccepted) {
                      e.currentTarget.style.borderColor = '#94a3b8';
                      e.currentTarget.style.backgroundColor = '#f8fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading && !termsAccepted) {
                      e.currentTarget.style.borderColor = '#cbd5e1';
                      e.currentTarget.style.backgroundColor = '#ffffff';
                    }
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '5px',
                      border: `1.5px solid ${termsAccepted ? '#059669' : '#cbd5e1'}`,
                      backgroundColor: termsAccepted ? '#059669' : '#ffffff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {termsAccepted && <IconCheck size={12} color="#ffffff" />}
                  </span>

                  <span
                    style={{
                      flex: 1,
                      fontSize: '13px',
                      color: '#334155',
                      lineHeight: 1.4,
                    }}
                  >
                    I agree to the{' '}
                    <span
                      style={{
                        color: '#059669',
                        fontWeight: '600',
                        textDecoration: 'underline',
                        textUnderlineOffset: '3px',
                      }}
                    >
                      Terms of Service &amp; Privacy Policy
                    </span>
                  </span>

                  {!termsAccepted && (
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0 }}
                      aria-hidden="true"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  )}
                </button>

                {/* Submit Button (chỉ kích hoạt sau khi user đã Accept Terms) */}
                <button
                  type="submit"
                  disabled={loading || !termsAccepted}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor: !termsAccepted
                      ? '#e2e8f0'
                      : loading
                      ? '#047857'
                      : '#059669',
                    color: !termsAccepted ? '#94a3b8' : '#ffffff',
                    fontSize: '14.5px',
                    fontWeight: '600',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    cursor: loading || !termsAccepted ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    if (!loading && termsAccepted) {
                      e.currentTarget.style.backgroundColor = '#047857';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading && termsAccepted) {
                      e.currentTarget.style.backgroundColor = '#059669';
                    }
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
                      Sending verification code...
                    </>
                  ) : (
                    'Register'
                  )}
                </button>
              </form>
            )}

            {/* ==================== STEP 2: OTP VERIFICATION ==================== */}
            {step === 'otp' && (
              <form onSubmit={handleVerifyOtp} noValidate>
                <div
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '2px' }}>
                    Verification code sent to
                  </div>
                  <div
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#0f172a',
                      wordBreak: 'break-all',
                    }}
                  >
                    {pendingEmail || email}
                  </div>
                </div>

                {/* 6-Digit OTP Input Boxes */}
                <div style={{ marginBottom: '16px' }}>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '13px',
                      fontWeight: '600',
                      color: '#334155',
                      marginBottom: '10px',
                    }}
                  >
                    Enter 6-digit OTP code
                  </label>
                  <div
                    onPaste={handleOtpPaste}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(6, 1fr)',
                      gap: '8px',
                    }}
                  >
                    {otpDigits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          otpRefs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        aria-label={`OTP digit ${index + 1}`}
                        aria-invalid={Boolean(otpError)}
                        disabled={loading}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(index, e)}
                        style={{
                          width: '100%',
                          height: '52px',
                          textAlign: 'center',
                          fontSize: '22px',
                          fontWeight: '700',
                          fontFamily: 'var(--font-mono)',
                          color: '#0f172a',
                          backgroundColor: '#ffffff',
                          border: `1.5px solid ${
                            otpError ? '#dc2626' : digit ? '#059669' : '#cbd5e1'
                          }`,
                          borderRadius: '10px',
                          outline: 'none',
                        }}
                        onFocus={(e) =>
                          (e.target.style.borderColor = otpError
                            ? '#dc2626'
                            : '#059669')
                        }
                        onBlur={(e) =>
                          (e.target.style.borderColor = otpError
                            ? '#dc2626'
                            : digit
                            ? '#059669'
                            : '#cbd5e1')
                        }
                      />
                    ))}
                  </div>
                  {otpError && (
                    <p
                      role="alert"
                      style={{
                        margin: '8px 0 0 0',
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.4,
                      }}
                    >
                      {otpError}
                    </p>
                  )}
                </div>

                {/* Expiry & Resend Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '13px',
                    color: '#64748b',
                    marginBottom: '20px',
                  }}
                >
                  <span>
                    Code expires in{' '}
                    <strong
                      style={{
                        fontFamily: 'var(--font-mono)',
                        color: otpExpirySeconds <= 60 ? '#dc2626' : '#0f172a',
                      }}
                    >
                      {formatSeconds(otpExpirySeconds)}
                    </strong>
                  </span>

                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resending || resendCooldown > 0}
                    style={{
                      color:
                        resending || resendCooldown > 0 ? '#94a3b8' : '#059669',
                      fontWeight: '600',
                      fontSize: '13px',
                      cursor:
                        resending || resendCooldown > 0 ? 'not-allowed' : 'pointer',
                      padding: 0,
                    }}
                  >
                    {resending
                      ? 'Resending...'
                      : resendCooldown > 0
                      ? `Resend in ${resendCooldown}s`
                      : 'Resend code'}
                  </button>
                </div>

                {/* Verify Button */}
                <button
                  type="submit"
                  disabled={loading || cancelling || otpDigits.join('').length !== 6}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor:
                      loading || cancelling || otpDigits.join('').length !== 6
                        ? '#e2e8f0'
                        : '#059669',
                    color:
                      loading || cancelling || otpDigits.join('').length !== 6
                        ? '#94a3b8'
                        : '#ffffff',
                    fontSize: '14.5px',
                    fontWeight: '600',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    marginBottom: '12px',
                    cursor:
                      loading || cancelling || otpDigits.join('').length !== 6
                        ? 'not-allowed'
                        : 'pointer',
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
                      Verifying OTP...
                    </>
                  ) : (
                    'Verify'
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading || cancelling}
                  onClick={handleBackToRegistration}
                  style={{
                    width: '100%',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    color: '#475569',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    opacity: loading || cancelling ? 0.65 : 1,
                    cursor: loading || cancelling ? 'not-allowed' : 'pointer',
                  }}
                >
                  <IconArrowLeft size={15} />
                  {cancelling ? 'Cancelling...' : 'Back to registration'}
                </button>
              </form>
            )}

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
              Already have an account?{' '}
              <button
                type="button"
                disabled={cancelling}
                onClick={() => handleNavigateAway('/login')}
                style={{
                  color: '#059669',
                  fontWeight: '600',
                  fontSize: '13.5px',
                  padding: 0,
                }}
              >
                Log in
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Light Terms of Service Modal */}
      {showTermsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="terms-modal-title"
          onClick={() => setShowTermsModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '560px',
              maxHeight: '82vh',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              color: '#0f172a',
              boxShadow: '0 20px 45px -12px rgba(15, 23, 42, 0.25)',
            }}
          >
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <IconFileText size={18} color="#059669" />
                <h2
                  id="terms-modal-title"
                  style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}
                >
                  {activeTerm?.title || 'Terms of Service & Privacy Policy'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                aria-label="Close Terms modal"
                style={{ color: '#64748b', display: 'flex', padding: '4px' }}
              >
                <IconX size={18} />
              </button>
            </div>

            <div
              style={{
                padding: '18px 20px',
                overflowY: 'auto',
                fontSize: '13.5px',
                color: '#334155',
                lineHeight: 1.65,
                whiteSpace: 'pre-wrap',
              }}
            >
              {termsLoading
                ? 'Loading Terms of Service...'
                : termsError
                ? termsError
                : activeTerm?.content || 'No Terms of Service content available.'}
            </div>

            <div
              style={{
                padding: '14px 20px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '10px',
              }}
            >
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  color: '#334155',
                  fontSize: '13px',
                  fontWeight: '600',
                }}
              >
                Close
              </button>
              <button
                type="button"
                disabled={termsLoading || Boolean(termsError)}
                onClick={() => {
                  setTermsAccepted(true);
                  setErrorMsg('');
                  setShowTermsModal(false);
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  backgroundColor:
                    termsLoading || termsError ? '#cbd5e1' : '#059669',
                  color: termsLoading || termsError ? '#64748b' : '#ffffff',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: termsLoading || termsError ? 'not-allowed' : 'pointer',
                }}
              >
                Accept &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
