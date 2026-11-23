import React from 'react';
import { IconBarChart, IconShield, IconFileText, IconUsers } from '../../components/icons';

export default function Dashboard({ user, onNavigateTab }) {
  const displayName = user?.profile?.full_name || user?.username || 'Administrator';

  return (
    <div>
      {/* Welcome banner */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '24px 28px',
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '20px',
              fontWeight: '700',
              color: '#0f172a',
              margin: '0 0 6px 0',
            }}
          >
            Xin chào, {displayName}!
          </h2>
          <p
            style={{
              fontSize: '14px',
              color: '#64748b',
              margin: 0,
            }}
          >
            Hệ thống Quản trị SportSlot đã sẵn sàng và đang hoạt động an toàn.
          </p>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#ecfdf5',
            color: '#059669',
            padding: '8px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            border: '1px solid #bbf7d0',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#059669',
            }}
          />
          Hệ thống trực tuyến (Live)
        </div>
      </div>

      {/* Quick Action Navigation Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '20px',
          marginBottom: '28px',
        }}
      >
        {/* Card 1: Vai trò & Quyền */}
        <div
          onClick={() => onNavigateTab && onNavigateTab('roles')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '22px 24px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#059669';
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.08)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.05)';
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: '#ecfdf5',
              color: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <IconShield size={22} />
          </div>
          <h3
            style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#0f172a',
              margin: '0 0 6px 0',
            }}
          >
            Vai trò & Quyền hạn
          </h3>
          <p
            style={{
              fontSize: '13.5px',
              color: '#64748b',
              lineHeight: 1.4,
              margin: 0,
            }}
          >
            Cấu hình phân quyền chi tiết, tạo vai trò mới và kiểm soát quyền truy cập kỹ thuật.
          </p>
        </div>

        {/* Card 2: Quản trị Điều khoản */}
        <div
          onClick={() => onNavigateTab && onNavigateTab('terms')}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '22px 24px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#0284c7';
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.08)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#e2e8f0';
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0, 0, 0, 0.05)';
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              backgroundColor: '#f0f9ff',
              color: '#0284c7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
            }}
          >
            <IconFileText size={22} />
          </div>
          <h3
            style={{
              fontSize: '16px',
              fontWeight: '600',
              color: '#0f172a',
              margin: '0 0 6px 0',
            }}
          >
            Điều khoản Dịch vụ
          </h3>
          <p
            style={{
              fontSize: '13.5px',
              color: '#64748b',
              lineHeight: 1.4,
              margin: 0,
            }}
          >
            Quản trị các phiên bản quy chế hoạt động, dự thảo chính sách và kích hoạt áp dụng.
          </p>
        </div>
      </div>
    </div>
  );
}
