import React, { useState } from 'react';
import {
  IconBarChart,
  IconShield,
  IconFileText,
  IconLogOut,
  IconUser,
} from '../components/icons';
import { authService } from '../services/auth.service';
import Dashboard from '../pages/management/Dashboard';

export default function ManagementLayout({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [loggingOut, setLoggingOut] = useState(false);

  const displayName =
    user?.profile?.full_name || user?.username || 'SportSlot Administrator';
  const email = user?.email || 'admin@sportslot.vn';
  const roleTitle =
    user?.roles && user.roles.length > 0 ? user.roles[0].toUpperCase() : 'ADMIN';

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authService.logout();
      if (onLogout) {
        onLogout();
      }
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setLoggingOut(false);
    }
  };

  const navItems = [
    { id: 'overview', label: 'Tổng quan', icon: IconBarChart, title: 'Tổng quan hệ thống' },
    { id: 'roles', label: 'Vai trò & Quyền', icon: IconShield, title: 'Quản lý Vai trò & Quyền hạn' },
    { id: 'terms', label: 'Điều khoản', icon: IconFileText, title: 'Quản trị Điều khoản Dịch vụ' },
  ];

  const currentTabItem = navItems.find((item) => item.id === activeTab) || navItems[0];

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#f8fafc',
      }}
    >
      {/* Sidebar bên trái (240px) */}
      <aside
        style={{
          width: '240px',
          minWidth: '240px',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderRight: '1px solid #1e293b',
          zIndex: 20,
        }}
      >
        {/* Phần Logo và Menu Điều Hướng */}
        <div>
          {/* Logo SportSlot Admin */}
          <div
            style={{
              height: '64px',
              padding: '0 20px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              borderBottom: '1px solid #1e293b',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                backgroundColor: '#059669',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(5, 150, 105, 0.4)',
              }}
            >
              <span
                style={{
                  fontSize: '18px',
                  fontWeight: '800',
                  color: '#ffffff',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: 1,
                }}
              >
                S
              </span>
            </div>
            <span
              style={{
                fontSize: '16px',
                fontWeight: '700',
                color: '#ffffff',
                letterSpacing: '-0.3px',
              }}
            >
              SportSlot Admin
            </span>
          </div>

          {/* Menu Điều Hướng (3 tab duy nhất) */}
          <nav style={{ padding: '16px 12px' }}>
            <div
              style={{
                fontSize: '11px',
                fontWeight: '600',
                textTransform: 'uppercase',
                color: '#64748b',
                padding: '0 10px 8px 10px',
                letterSpacing: '0.6px',
              }}
            >
              Quản trị chính
            </div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <li key={item.id} style={{ marginBottom: '4px' }}>
                    <button
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: isActive ? '600' : '500',
                        color: isActive ? '#ffffff' : '#94a3b8',
                        backgroundColor: isActive ? '#1e293b' : 'transparent',
                        borderLeft: isActive ? '3px solid #059669' : '3px solid transparent',
                        transition: 'all 0.15s ease',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                          e.currentTarget.style.color = '#e2e8f0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      <Icon
                        size={18}
                        color={isActive ? '#059669' : '#64748b'}
                        style={{ flexShrink: 0 }}
                      />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Phía dưới Sidebar: Card hiển thị profile kèm nút Đăng xuất */}
        <div
          style={{
            padding: '16px',
            borderTop: '1px solid #1e293b',
            backgroundColor: '#0a101f',
          }}
        >
          {/* Profile Card */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              marginBottom: '14px',
            }}
          >
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
                fontWeight: '600',
                fontSize: '15px',
                flexShrink: 0,
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div
                style={{
                  fontSize: '13.5px',
                  fontWeight: '600',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={displayName}
              >
                {displayName}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#64748b',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                title={email}
              >
                {email}
              </div>
            </div>
          </div>

          {/* Nút Đăng xuất full-width đỏ nhạt */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            style={{
              width: '100%',
              height: '38px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              color: '#ef4444',
              borderRadius: '8px',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              fontSize: '13.5px',
              fontWeight: '600',
              transition: 'all 0.2s ease',
              cursor: loggingOut ? 'not-allowed' : 'pointer',
            }}
            onMouseEnter={(e) => {
              if (!loggingOut) {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
              }
            }}
            onMouseLeave={(e) => {
              if (!loggingOut) {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.12)';
              }
            }}
          >
            <IconLogOut size={16} />
            {loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          minHeight: '100vh',
        }}
      >
        {/* Topbar */}
        <header
          style={{
            height: '64px',
            backgroundColor: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
            zIndex: 10,
          }}
        >
          {/* Bên trái: Tiêu đề trang quản trị tương ứng tab đang active */}
          <h1
            style={{
              fontSize: '18px',
              fontWeight: '700',
              color: '#0f172a',
              margin: 0,
            }}
          >
            {currentTabItem.title}
          </h1>

          {/* Bên phải: Badge profile người dùng kèm pill màu xanh Admin */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 12px',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: '#e0f2fe',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '600',
                  fontSize: '13px',
                }}
              >
                {displayName.charAt(0).toUpperCase()}
              </div>
              <span
                style={{
                  fontSize: '13.5px',
                  fontWeight: '600',
                  color: '#1e293b',
                }}
              >
                {displayName}
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  color: '#0284c7',
                  backgroundColor: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.4px',
                }}
              >
                {roleTitle}
              </span>
            </div>
          </div>
        </header>

        {/* Nội dung chính của tab đang chọn */}
        <main
          style={{
            flex: 1,
            backgroundColor: '#f8fafc',
            padding: '24px 28px',
            overflowY: 'auto',
          }}
        >
          {activeTab === 'overview' && (
            <Dashboard user={user} onNavigateTab={setActiveTab} />
          )}

          {activeTab === 'roles' && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '32px',
                textAlign: 'center',
                color: '#64748b',
              }}
            >
              <IconShield size={48} color="#059669" style={{ marginBottom: '16px' }} />
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#0f172a', margin: '0 0 8px 0' }}>
                Phân hệ Quản lý Vai trò & Quyền hạn
              </h2>
              <p style={{ margin: 0, fontSize: '14px' }}>
                Sẵn sàng kết nối API ở Giai đoạn 2 và 3 theo lộ trình tích hợp.
              </p>
            </div>
          )}

          {activeTab === 'terms' && (
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '32px',
                textAlign: 'center',
                color: '#64748b',
              }}
            >
              <IconFileText size={48} color="#0284c7" style={{ marginBottom: '16px' }} />
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#0f172a', margin: '0 0 8px 0' }}>
                Phân hệ Quản trị Điều khoản Dịch vụ
              </h2>
              <p style={{ margin: 0, fontSize: '14px' }}>
                Sẵn sàng kết nối API ở Giai đoạn 2 và 4 theo lộ trình tích hợp.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
