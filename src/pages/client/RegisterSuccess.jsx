import { IconArrowLeft, IconCheck } from '../../components/icons';

export default function RegisterSuccess({
  email = '',
  onGoToLogin,
  onNavigate,
}) {
  const handleGoToLogin = () => {
    if (onGoToLogin) {
      onGoToLogin();
    } else if (onNavigate) {
      onNavigate('/login');
    }
  };

  return (
    <div className="auth-split-shell">
      {/* Left Real-Photo Editorial Panel */}
      <aside
        className="auth-split-media"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.28) 45%, rgba(15, 23, 42, 0.82) 100%), url(/images/venues/badminton-2.jpg)',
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
            Your account is ready.
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: '14.5px',
              color: '#e2e8f0',
              lineHeight: 1.55,
            }}
          >
            Sign in with your verified email and password to browse courts and
            manage your bookings.
          </p>
        </div>
      </aside>

      {/* Right Light Clean Confirmation Panel */}
      <main className="auth-split-panel">
        {/* Top Navigation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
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

          <button
            type="button"
            onClick={handleGoToLogin}
            style={{
              fontSize: '13.5px',
              fontWeight: '600',
              color: '#059669',
              padding: '6px 0',
            }}
          >
            Log in
          </button>
        </div>

        {/* Centered Success Content */}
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
            {/* Success Check Badge */}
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

            <h1
              style={{
                margin: '0 0 8px 0',
                fontSize: '26px',
                fontWeight: '700',
                color: '#0f172a',
                letterSpacing: '-0.4px',
              }}
            >
              Registration successful
            </h1>
            <p
              style={{
                margin: '0 0 22px 0',
                fontSize: '14px',
                color: '#64748b',
                lineHeight: 1.55,
              }}
            >
              Your email has been verified and your SportSlot account is ready to
              use.
            </p>

            {/* Verified Email Summary */}
            {email && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  marginBottom: '24px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '11.5px',
                      color: '#64748b',
                      marginBottom: '2px',
                    }}
                  >
                    Verified email
                  </div>
                  <div
                    style={{
                      fontSize: '13.5px',
                      fontWeight: '600',
                      color: '#0f172a',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {email}
                  </div>
                </div>
                <span
                  style={{
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 9px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: '600',
                    backgroundColor: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#047857',
                  }}
                >
                  <IconCheck size={12} color="#059669" />
                  Verified
                </span>
              </div>
            )}

            {/* Action Buttons */}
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
        </div>
      </main>
    </div>
  );
}
