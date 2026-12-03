import React from 'react';
import Icon from './Icon.jsx';

/**
 * Reusable Elevated Pill Card (Inspired by Dribbble Exchange UI)
 */
export function PillExchangeCard({
  icon,
  badgeText,
  sublabel,
  title,
  dropdown = false,
  symbol = '₹',
  value,
  isInput = false,
  inputValue,
  onInputChange,
  inputPlaceholder = '0.00',
  step = '0.05',
  type = 'number',
  unitText,
  badgeBg = '#EFF6FF',
  badgeColor = '#2563EB',
  className = '',
  style = {}
}) {
  return (
    <div className={`exchange-pill-card ${className}`} style={style}>
      <div className="exchange-pill-left">
        {icon && (
          <div className="exchange-icon-badge" style={{ background: badgeBg, color: badgeColor }}>
            {typeof icon === 'string' ? icon : icon}
          </div>
        )}
        <div className="exchange-label-stack">
          {sublabel && <span className="exchange-sublabel">{sublabel}</span>}
          <span className="exchange-title">
            {title}
            {dropdown && (
              <Icon name="chevron-down" size={12} style={{ color: 'var(--text-tertiary)', marginLeft: 2 }} />
            )}
          </span>
        </div>
      </div>

      <div className="exchange-pill-right">
        {symbol && <span className="exchange-currency-symbol">{symbol}</span>}
        {isInput ? (
          <input
            type={type}
            className="exchange-input-amount"
            value={inputValue}
            onChange={onInputChange}
            placeholder={inputPlaceholder}
            step={step}
          />
        ) : (
          <span className="exchange-amount-display">{value}</span>
        )}
        {unitText && (
          <span style={{ fontSize: '0.80rem', color: 'var(--text-tertiary)', fontWeight: 600, marginLeft: 3 }}>
            {unitText}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Signature Midnight Navy Pill CTA Button
 */
export function MidnightCTA({
  text = 'Confirm',
  icon = 'arrow-right',
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  style = {}
}) {
  return (
    <button
      type={type}
      className={`btn-midnight-pill ${className}`}
      onClick={onClick}
      disabled={disabled}
      style={style}
    >
      <span>{text}</span>
      {icon && <Icon name={icon} size={15} style={{ strokeWidth: 2.2 }} />}
    </button>
  );
}

/**
 * Modern Capsule Segmented Slider
 */
export function CapsuleSlider({
  options = [],
  value,
  onChange,
  className = '',
  style = {}
}) {
  return (
    <div className={`apple-capsule-slider ${className}`} style={style}>
      {options.map((opt) => {
        const val = typeof opt === 'object' ? opt.value : opt;
        const label = typeof opt === 'object' ? opt.label : opt;
        const isActive = value === val;
        return (
          <button
            key={val}
            type="button"
            className={`capsule-slide-item ${isActive ? 'active' : ''}`}
            onClick={() => onChange(val)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
