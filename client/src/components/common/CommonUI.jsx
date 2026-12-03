import React from 'react';
import Icon from './Icon.jsx';

export function Spinner({ size = 'md', text }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
      <div className="spinner" />
      {text && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{text}</div>}
    </div>
  );
}

export function EmptyState({ icon = 'layers', title = 'No Data Found', body, actionButton }) {
  return (
    <div className="empty" style={{ padding: '40px 20px', textAlign: 'center' }}>
      <div className="empty-title" style={{ fontSize: '1rem', fontWeight: 400, color: 'var(--text-primary)', marginBottom: 6 }}>
        {title}
      </div>
      {body && (
        <div className="empty-body" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', maxWidth: 400, margin: '0 auto' }}>
          {body}
        </div>
      )}
      {actionButton && <div style={{ marginTop: 16 }}>{actionButton}</div>}
    </div>
  );
}

export function Modal({ isOpen, onClose, title, icon = 'plus-circle', children, footer }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 style={{ fontSize: '1rem', fontWeight: 400, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--accent)' }}>●</span>
            <span>{title}</span>
          </h3>
          <button type="button" className="btn btn-ghost modal-close-btn" onClick={onClose} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: 16 }}>
          {children}
        </div>
        {footer && <div className="modal-footer" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'flex-end', gap: 8, borderTop: '1px solid var(--border-soft)' }}>{footer}</div>}
      </div>
    </div>
  );
}
