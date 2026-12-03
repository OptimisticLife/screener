import React from 'react';
import { useScreener } from '../../context/ScreenerContext.jsx';
import Icon from '../common/Icon.jsx';

export function ToastContainer() {
  const { toasts } = useScreener();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="ds-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => {
        let iconName = 'info';
        if (toast.type === 'success') iconName = 'check-circle-2';
        if (toast.type === 'error') iconName = 'alert-circle';

        return (
          <div key={toast.id} className={`ds-toast ds-toast-${toast.type || 'info'}`}>
            <Icon name={iconName} size={16} />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
}
