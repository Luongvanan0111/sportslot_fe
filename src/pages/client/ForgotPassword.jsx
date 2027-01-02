import { useEffect, useRef, useState } from 'react';
import { authService } from '../../services/auth.service';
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
  IconLock,
  IconMail,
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

export default function ForgotPassword({
  initialEmail = '',
  onNavigate,
  onResetCompleteGoToLogin,
  showToast,
}) {
  // 4 bước: 'email' -> 'otp' -> 'reset' -> 'success'
  const [step, setStep] = useState('email');

  // Step 1: Email
  const [email, setEmail] = useState(initialEmail);

  // Step 2: 6-digit OTP
  const [targetEmail, setTargetEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(
    DEFAULT_OTP_EXPIRY_SECONDS
  );
  const [resendCooldown, setResendCooldown] = useState(
    DEFAULT_RESEND_COOLDOWN_SECONDS
  );

  // Step 3: New Password (kèm single-use reset_token chỉ giữ trong React state)
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // UI state
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailCooldownSeconds, setEmailCooldownSeconds] = useState(0);
  const [otpError, setOtpError] = useState('');
  const [newPasswordError, setNewPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const otpRefs = useRef([]);

  const passwordRules = evaluatePasswordRules(newPassword);
  const passedRulesCount = passwordRules.filter((r) => r.valid).length;
  const allPasswordRulesValid = passedRulesCount === passwordRules.length;
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;

  useEffect(() => {
    if (step !== 'otp') return undefined;

    const timer = window.setInterval(() => {
      setOtpExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step !== 'email' || emailCooldownSeconds <= 0) return undefined;

    const timer = window.setInterval(() => {
      setEmailCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [step, emailCooldownSeconds]);

  useEffect(() => {
    if (step === 'otp') {
      otpRefs.current[0]?.focus();
    }
  }, [step]);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();
    const emailValidationError = !cleanEmail
      ? 'Please enter your email address.'
      : validateInternationalEmail(cleanEmail);
    if (emailValidationError) {
      setEmailError(emailValidationError);
      setErrorMsg('');
      return;
    }
    setEmailError('');
    setEmailCooldownSeconds(0);

    setLoading(true);
    setErrorMsg('');

    try {
      const response = await authService.forgotPassword(cleanEmail);
      const data = response.data || {};
      setTargetEmail(cleanEmail);
      setOtpDigits(['', '', '', '', '', '']);
      setOtpError('');
      setResetToken('');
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
            'If an account with that email exists, a 6-digit password reset code has been sent.',
          'info'
        );
      }
    } catch (err) {
      if (err.status === 429) {
        const retrySec = Number(err.retryAfter);
        if (Number.isFinite(retrySec) && retrySec > 0) {
          setEmailCooldownSeconds(Math.ceil(retrySec));
          setEmailError('');
        } else {
          setEmailCooldownSeconds(0);
          setEmailError(
            err.message ||
              'Please wait a moment before requesting a new verification code.'
          );
        }
        setErrorMsg('');
      } else if (
        err.status === 400 ||
        err.message === INVALID_EMAIL_FORMAT_MSG
      ) {
        setEmailCooldownSeconds(0);
        setEmailError(err.message || INVALID_EMAIL_FORMAT_MSG);
        setErrorMsg('');
      } else {
        setEmailCooldownSeconds(0);
        setErrorMsg(
          err.message || 'Unable to send password reset code. Please try again.'
        );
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

    const activeEmail = (targetEmail || email).trim().toLowerCase();
    setLoading(true);
    setOtpError('');
    setErrorMsg('');

    try {
      const data = await authService.verifyResetOtp(activeEmail, otpCode);
      setResetToken(data.reset_token || '');
      setOtpDigits(['', '', '', '', '', '']);
      setOtpError('');
      setNewPassword('');
      setConfirmPassword('');
      setStep('reset');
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

  const handleResendCode = async () => {
    if (resending || resendCooldown > 0) return;

    const activeEmail = (targetEmail || email).trim().toLowerCase();
    if (!activeEmail) return;

    setResending(true);
    setOtpError('');
    setErrorMsg('');

    try {
      const response = await authService.forgotPassword(activeEmail);
      const data = response.data || {};
      setOtpDigits(['', '', '', '', '', '']);
      setOtpExpirySeconds(
        data.otp_expires_in_seconds || DEFAULT_OTP_EXPIRY_SECONDS
      );
      setResendCooldown(
        data.resend_cooldown_seconds ?? DEFAULT_RESEND_COOLDOWN_SECONDS
      );
      otpRefs.current[0]?.focus();

      if (showToast) {
        showToast(
          response.message || 'A new verification code has been sent.',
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

  const validateNewPassword = () => {
    let nextNewPwdError = '';
    if (!newPassword) {
      nextNewPwdError = 'Please enter a new password.';
    } else if (newPassword !== newPassword.trim()) {
      nextNewPwdError = 'Password cannot start or end with spaces.';
    } else if (!allPasswordRulesValid) {
      nextNewPwdError = 'Password does not meet all security requirements.';
    }

    let nextConfirmError = '';
    if (!confirmPassword) {
      nextConfirmError = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      nextConfirmError = 'Password confirmation does not match.';
    }

    setNewPasswordError(nextNewPwdError);
    setConfirmPasswordError(nextConfirmError);

    return !(nextNewPwdError || nextConfirmError);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (!validateNewPassword()) {
      setErrorMsg('');
      return;
    }

    const activeEmail = (targetEmail || email).trim().toLowerCase();
    setLoading(true);
    setErrorMsg('');

    try {
      await authService.resetPassword({
        email: activeEmail,
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });

      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
      setStep('success');

      if (showToast) {
        showToast('Password updated successfully.', 'success');
      }
    } catch (err) {
      const msg = err.message || 'Unable to reset password. Please try again.';
      if (
        err.status === 400 &&
        msg.toLowerCase().includes('password') &&
        !msg.toLowerCase().includes('session') &&
        !msg.toLowerCase().includes('token')
      ) {
        setNewPasswordError(msg);
        setErrorMsg('');
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoToLogin = () => {
    const activeEmail = (targetEmail || email).trim().toLowerCase();
    if (onResetCompleteGoToLogin) {
      onResetCompleteGoToLogin(activeEmail);
    } else if (onNavigate) {
      onNavigate('/login');
    }
  };

  const strengthColor =
    passedRulesCount <= 2
      ? '#dc2626'
      : passedRulesCount <= 4
      ? '#d97706'
      : '#059669';

  const headingByStep = {
    email: {
      title: 'Forgot your password?',
      subtitle:
        'Enter your email address and we will send you a 6-digit verification code.',
    },
    otp: {
      title: 'Check your email',
      subtitle: 'Enter the 6-digit password reset code sent to your inbox.',
    },
    reset: {
      title: 'Set a new password',
      subtitle: 'Choose a strong password for your SportSlot account.',
    },
    success: {
      title: 'Password reset successful',
      subtitle:
        'Your password has been updated. You can now log in with your new password.',
    },
  };

  const currentHeading = headingByStep[step] || headingByStep.email;

  return (
    <div className="auth-split-shell">
      {/* Left Real-Photo Editorial Panel */}
      <aside
        className="auth-split-media"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.3) 45%, rgba(15, 23, 42, 0.82) 100%), url(/images/venues/tennis-1.jpg)',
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
            Get back on the court in minutes.
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '14.5px',
              color: '#e2e8f0',
              lineHeight: 1.55,
            }}
          >
            Verify your email with a one-time 6-digit code to securely reset your
            password and sign back in.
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
            onClick={() => onNavigate && onNavigate('/login')}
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
            Back to Log in
          </button>
        </div>

        {/* Centered Light Content */}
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
            {step === 'success' && (
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                }}
              >
                <IconCheck size={28} color="#059669" />
              </div>
            )}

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
                {currentHeading.title}
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: '14px',
                  color: '#64748b',
                  lineHeight: 1.55,
                }}
              >
                {currentHeading.subtitle}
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

            {/* ==================== STEP 1: EMAIL ==================== */}
            {step === 'email' && (
              <form onSubmit={handleRequestCode} noValidate>
                <div style={{ marginBottom: '20px' }}>
                  <label
                    htmlFor="forgot-email"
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
                        color: '#94a3b8',
                        display: 'flex',
                        pointerEvents: 'none',
                      }}
                    >
                      <IconMail size={17} />
                    </span>
                    <input
                      id="forgot-email"
                      type="email"
                      className="auth-light-input"
                      value={email}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setEmail(nextVal);
                        if (emailCooldownSeconds > 0) setEmailCooldownSeconds(0);
                        if (emailError) {
                          setEmailError(
                            nextVal.trim() ? validateInternationalEmail(nextVal) : ''
                          );
                        }
                      }}
                      onBlur={() => {
                        if (email.trim() && emailCooldownSeconds === 0) {
                          setEmailError(validateInternationalEmail(email));
                        }
                      }}
                      placeholder="Enter your email"
                      maxLength={254}
                      autoComplete="email"
                      disabled={loading}
                      aria-invalid={Boolean(emailError) || emailCooldownSeconds > 0}
                      style={{
                        paddingLeft: '38px',
                        paddingRight: '12px',
                        borderColor:
                          emailError || emailCooldownSeconds > 0
                            ? '#dc2626'
                            : undefined,
                      }}
                    />
                  </div>
                  {emailCooldownSeconds > 0 ? (
                    <p
                      role="alert"
                      style={{
                        margin: '6px 0 0 0',
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.4,
                      }}
                    >
                      Please wait{' '}
                      <strong
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: '600',
                        }}
                      >
                        {emailCooldownSeconds}
                      </strong>{' '}
                      {emailCooldownSeconds === 1 ? 'second' : 'seconds'} before
                      requesting a new verification code.
                    </p>
                  ) : (
                    emailError && (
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
                    )
                  )}
                </div>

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
                      Sending code...
                    </>
                  ) : (
                    'Send verification code'
                  )}
                </button>
              </form>
            )}

            {/* ==================== STEP 2: VERIFY OTP ==================== */}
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
                    {targetEmail || email}
                  </div>
                </div>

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
                        aria-label={`Reset OTP digit ${index + 1}`}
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
                    onClick={handleResendCode}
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

                <button
                  type="submit"
                  disabled={loading || otpDigits.join('').length !== 6}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor:
                      loading || otpDigits.join('').length !== 6
                        ? '#e2e8f0'
                        : '#059669',
                    color:
                      loading || otpDigits.join('').length !== 6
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
                      loading || otpDigits.join('').length !== 6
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
                      Verifying...
                    </>
                  ) : (
                    'Verify'
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setStep('email');
                    setOtpDigits(['', '', '', '', '', '']);
                    setOtpError('');
                    setEmailCooldownSeconds(0);
                    setErrorMsg('');
                  }}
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
                  }}
                >
                  <IconArrowLeft size={15} />
                  Use a different email
                </button>
              </form>
            )}

            {/* ==================== STEP 3: NEW PASSWORD ==================== */}
            {step === 'reset' && (
              <form onSubmit={handleResetPassword} noValidate>
                <div style={{ marginBottom: '14px' }}>
                  <label
                    htmlFor="reset-new-password"
                    style={{
                      display: 'block',
                      fontSize: '13.5px',
                      fontWeight: '600',
                      color: '#334155',
                      marginBottom: '6px',
                    }}
                  >
                    New Password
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
                        color: '#94a3b8',
                        display: 'flex',
                        pointerEvents: 'none',
                      }}
                    >
                      <IconLock size={17} />
                    </span>
                    <input
                      id="reset-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      className="auth-light-input"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (newPasswordError) setNewPasswordError('');
                      }}
                      placeholder="Create a strong password"
                      maxLength={72}
                      autoComplete="new-password"
                      disabled={loading}
                      aria-invalid={Boolean(newPasswordError)}
                      style={{
                        paddingLeft: '38px',
                        paddingRight: '40px',
                        borderColor: newPasswordError ? '#dc2626' : undefined,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      tabIndex={-1}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        color: '#64748b',
                        display: 'flex',
                        alignItems: 'center',
                        padding: 0,
                      }}
                    >
                      {showNewPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </button>
                  </div>
                  {newPasswordError && (
                    <p
                      role="alert"
                      style={{
                        margin: '6px 0 0 0',
                        fontSize: '12.5px',
                        color: '#dc2626',
                        lineHeight: 1.4,
                      }}
                    >
                      {newPasswordError}
                    </p>
                  )}

                  {/* Password strength checklist */}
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

                <div style={{ marginBottom: '22px' }}>
                  <label
                    htmlFor="reset-confirm-password"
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
                        color: '#94a3b8',
                        display: 'flex',
                        pointerEvents: 'none',
                      }}
                    >
                      <IconLock size={17} />
                    </span>
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      className="auth-light-input"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (confirmPasswordError) setConfirmPasswordError('');
                      }}
                      placeholder="Re-enter your new password"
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
                      Updating password...
                    </>
                  ) : (
                    'Reset password'
                  )}
                </button>
              </form>
            )}

            {/* ==================== STEP 4: SUCCESS ==================== */}
            {step === 'success' && (
              <div>
                <button
                  type="button"
                  onClick={handleGoToLogin}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    fontSize: '14.5px',
                    fontWeight: '600',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '10px',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#047857';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#059669';
                  }}
                >
                  Go to Log in
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/')}
                  style={{
                    width: '100%',
                    height: '40px',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontSize: '13.5px',
                    fontWeight: '600',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  Back to Home
                </button>
              </div>
            )}

            {step !== 'success' && (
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
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate && onNavigate('/login')}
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
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
