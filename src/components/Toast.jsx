import { IconCheck, IconAlertCircle, IconX } from './icons';

const VARIANT_STYLES = {
  success: {
    bg: '#ecfdf5',
    border: '#bbf7d0',
    text: '#065f46',
    iconBg: '#059669',
    icon: IconCheck,
  },
  danger: {
    bg: '#fef2f2',
    border: '#fecaca',
    text: '#991b1b',
    iconBg: '#ef4444',
    icon: IconAlertCircle,
  },
  warning: {
    bg: '#fffbeb',
    border: '#fde68a',
    text: '#92400e',
    iconBg: '#d97706',
    icon: IconAlertCircle,
  },
  info: {
    bg: '#f0f9ff',
    border: '#bae6fd',
    text: '#075985',
    iconBg: '#0284c7',
    icon: IconAlertCircle,
  },
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        maxWidth: '440px',
        width: 'calc(100vw - 48px)',
        pointerEvents: 'none',
      }}
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
        const Icon = style.icon;
        return (
          <div
            key={toast.id}
            role="status"
            className="toast-enter"
            style={{
              pointerEvents: 'auto',
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: style.bg,
              border: `1px solid ${style.border}`,
              color: style.text,
              borderRadius: '10px',
              padding: '12px 14px',
              boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.14)',
              fontSize: '13.5px',
              fontWeight: '500',
              lineHeight: 1.45,
            }}
          >
            <Icon size={18} color={style.iconBg} style={{ flexShrink: 0 }} />
            <div style={{ flex: 1, wordBreak: 'break-word' }}>{toast.message}</div>
            <button
              type="button"
              onClick={() => onDismiss && onDismiss(toast.id)}
              aria-label="Close notification"
              style={{
                color: style.text,
                opacity: 0.7,
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              <IconX size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
