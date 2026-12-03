import React from 'react';

/**
 * BreezyTrade brand mark — geometric dual-wing momentum emblem.
 * Inherits currentColor so it adapts cleanly across header and drawer surfaces.
 */
export function BrandLogo({ size = 20, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Upper rising wing / momentum sail */}
      <path
        d="M5 13.5C7.5 8.5 12.2 5.2 19.2 4.5C18.4 9.2 15.6 12.6 10.6 13.5H5Z"
        fill="currentColor"
        opacity="0.92"
      />
      {/* Lower breeze slipstream */}
      <path
        d="M4.5 17.5C7.8 15.3 11.4 14.8 16.5 15.2C14.6 18.1 11.2 19.6 6.2 19.5L4.5 17.5Z"
        fill="currentColor"
        opacity="0.45"
      />
    </svg>
  );
}

export default BrandLogo;
