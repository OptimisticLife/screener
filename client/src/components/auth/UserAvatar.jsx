import React from 'react';
import { cn } from '../../lib/utils.js';

export function getInitials(name = '') {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function UserAvatar({ user, size = 'md', className }) {
  const dims =
    size === 'lg'
      ? 'h-16 w-16 text-[18px]'
      : size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : 'h-9 w-9 text-[12px]';

  if (user?.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.displayName || 'Profile'}
        className={cn(
          dims,
          'shrink-0 rounded-full object-cover border border-[rgba(24,17,16,0.10)] bg-subtle',
          className
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        dims,
        'shrink-0 rounded-full flex items-center justify-center bg-accent-soft text-accent font-normal tracking-tight border border-[rgba(143,74,50,0.18)] select-none',
        className
      )}
    >
      {getInitials(user?.displayName || user?.email)}
    </div>
  );
}
