import {
  IconCheck,
  IconLogOut,
  IconMail,
  IconRocket,
  IconShield,
  IconUser,
} from '../../components/icons';

const ROLE_LABELS = {
  user: 'Customer',
  owner: 'Venue Owner',
  admin: 'Administrator',
};

function formatRoleLabel(roleName) {
  const lower = String(roleName || '').toLowerCase();
  if (ROLE_LABELS[lower]) return ROLE_LABELS[lower];
  return lower
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export default function AccountHome({ user, onLogout, onNavigate }) {
  const roles =
    Array.isArray(user?.roles) && user.roles.length > 0
      ? user.roles.map((r) => String(r).toLowerCase())
      : [String(user?.role || 'user').toLowerCase()];
  const isOwner = roles.includes('owner');
  const primaryRole = roles[0] || 'user';
  const primaryRoleLabel = formatRoleLabel(primaryRole);
  const formattedRolesList = roles
    .map((r) => `${r} (${formatRoleLabel(r)})`)
    .join(', ');
  const displayName = user?.profile?.full_name || user?.full_name || user?.username || 'Member';
  const avatarInitial = displayName.charAt(0).toUpperCase();

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        color: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Navbar */}
      <header
        style={{
          height: '64px',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          borderBottom: '1px solid #1e293b',
          padding: '0 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              backgroundColor: '#059669',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '800',
              fontSize: '18px',
            }}
          >
            S
          </div>
          <div>
            <div style={{ fontSize: '16px', fontWeight: '700', lineHeight: 1.2 }}>
              SportSlot
            </div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8' }}>
              My Account
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('/')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid #334155',
              color: '#e2e8f0',
              fontSize: '13.5px',
              fontWeight: '600',
            }}
          >
            Home
          </button>
          <button
            type="button"
            onClick={onLogout}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.28)',
              color: '#fca5a5',
              fontSize: '13.5px',
              fontWeight: '600',
            }}
          >
            <IconLogOut size={16} />
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Account Content */}
      <main
        style={{
          flex: 1,
          maxWidth: '820px',
          width: '100%',
          margin: '32px auto',
          padding: '0 20px',
          boxSizing: 'border-box',
        }}
      >
        {/* Welcome Banner */}
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            border: '1px solid #e2e8f0',
            padding: '28px',
            marginBottom: '20px',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: isOwner ? '#ecfdf5' : '#f0f9ff',
                border: `2px solid ${isOwner ? '#059669' : '#0284c7'}`,
                color: isOwner ? '#059669' : '#0284c7',
                fontSize: '22px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {avatarInitial}
            </div>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: '700' }}>
                  {displayName}
                </h1>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: '600',
                    backgroundColor: '#ecfdf5',
                    border: '1px solid #bbf7d0',
                    color: '#065f46',
                  }}
                >
                  <IconCheck size={13} color="#059669" />
                  Email Verified
                </span>
              </div>
              <div style={{ fontSize: '13.5px', color: '#64748b', marginTop: '4px' }}>
                @{user?.username} &bull; {user?.email}
              </div>
            </div>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: '13px',
              fontWeight: '600',
              backgroundColor: isOwner ? '#ecfdf5' : '#f0f9ff',
              border: `1px solid ${isOwner ? '#bbf7d0' : '#bae6fd'}`,
              color: isOwner ? '#065f46' : '#075985',
            }}
          >
            {isOwner ? <IconRocket size={15} /> : <IconUser size={15} />}
            {primaryRoleLabel}
          </span>
        </div>

        {/* Account Details & Security Card */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '18px',
          }}
        >
          <section
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '15px',
                fontWeight: '700',
                marginBottom: '14px',
              }}
            >
              <IconMail size={18} color="#059669" />
              Account Summary
            </div>
            <dl
              style={{
                margin: 0,
                display: 'grid',
                gridTemplateColumns: 'auto 1fr',
                gap: '10px 14px',
                fontSize: '13.5px',
              }}
            >
              <dt style={{ color: '#64748b' }}>Email</dt>
              <dd style={{ margin: 0, fontWeight: '600', textAlign: 'right' }}>
                {user?.email}
              </dd>

              <dt style={{ color: '#64748b' }}>Username</dt>
              <dd style={{ margin: 0, fontWeight: '600', textAlign: 'right' }}>
                {user?.username}
              </dd>

              <dt style={{ color: '#64748b' }}>Roles</dt>
              <dd style={{ margin: 0, fontWeight: '600', textAlign: 'right' }}>
                {formattedRolesList}
              </dd>

              <dt style={{ color: '#64748b' }}>Status</dt>
              <dd
                style={{
                  margin: 0,
                  fontWeight: '600',
                  color: '#059669',
                  textAlign: 'right',
                }}
              >
                {user?.status || 'activated'}
              </dd>
            </dl>
          </section>

          <section
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '15px',
                fontWeight: '700',
                marginBottom: '12px',
              }}
            >
              <IconShield size={18} color="#0284c7" />
              Account Security
            </div>
            <p
              style={{
                margin: '0 0 10px 0',
                fontSize: '13.5px',
                color: '#475569',
                lineHeight: 1.55,
              }}
            >
              Your account is verified and signed in on SportSlot with assigned role(s):{' '}
              <strong>{roles.join(', ')}</strong>.
            </p>
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: '12.5px',
                color: '#64748b',
              }}
            >
              {isOwner
                ? 'Next milestone: Venue & Court Management dashboards will connect here.'
                : 'Next milestone: Venue Search & Court Booking dashboards will connect here.'}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
