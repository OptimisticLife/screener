import React from 'react';
import Icon from './Icon.jsx';

export function Button({
  variant = 'secondary',
  size = 'md',
  iconOnly = false,
  icon,
  children,
  className = '',
  type = 'button',
  ...props
}) {
  const classes = [
    'ds-btn',
    `ds-btn-${variant}`,
    size === 'sm' ? 'ds-btn-sm' : '',
    iconOnly ? 'ds-btn-icon' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...props}>
      {icon && <Icon name={icon} size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  );
}

export function Input({ label, icon, className = '', ...props }) {
  return (
    <label className="ds-field">
      {label && <span className="ds-caption">{label}</span>}
      <span className="ds-input-wrap">
        {icon && (
          <span className="ds-input-icon">
            <Icon name={icon} size={15} />
          </span>
        )}
        <input
          className={`ds-input ${icon ? 'ds-input-with-icon' : ''} ${className}`.trim()}
          {...props}
        />
      </span>
    </label>
  );
}

export function Select({ label, children, className = '', ...props }) {
  return (
    <label className="ds-field">
      {label && <span className="ds-caption">{label}</span>}
      <select className={`ds-select ${className}`.trim()} {...props}>
        {children}
      </select>
    </label>
  );
}

export function Card({ children, className = '', ...props }) {
  return (
    <div className={`ds-card ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}

export function Badge({ tone = 'neutral', icon, children, className = '', ...props }) {
  return (
    <span className={`ds-badge ds-badge-${tone} ${className}`.trim()} {...props}>
      {icon && <Icon name={icon} size={12} />}
      {children}
    </span>
  );
}

export function SegmentedControl({ options = [], value, onChange, className = '' }) {
  return (
    <div className={`ds-seg ${className}`.trim()} role="tablist">
      {options.map((opt) => {
        const val = typeof opt === 'object' ? opt.value : opt;
        const label = typeof opt === 'object' ? opt.label : opt;
        return (
          <button
            key={val}
            type="button"
            role="tab"
            aria-selected={value === val}
            className={`ds-seg-item ${value === val ? 'active' : ''}`}
            onClick={() => onChange(val)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function Skeleton({ width = '100%', height = 16, className = '', style = {} }) {
  return (
    <div
      className={`ds-skeleton ${className}`.trim()}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

export function BottomSheet({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;

  return (
    <div className="ds-sheet-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="ds-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="ds-sheet-handle" />
        <div className="ds-sheet-header">
          <h3 className="ds-h3">{title}</h3>
          <Button variant="ghost" size="sm" iconOnly icon="x" onClick={onClose} aria-label="Close" />
        </div>
        <div className="ds-sheet-body">{children}</div>
      </div>
    </div>
  );
}
