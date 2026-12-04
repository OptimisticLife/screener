import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(null);

const DEFAULT_TITLES = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Information'
};

const DEFAULT_DURATIONS = {
  success: 4000,
  info: 4500,
  warning: 5000,
  error: 6000
};

let externalNotify = null;
let externalDismiss = null;

function normalizeToastInput(type, input, extra = {}) {
  if (typeof input === 'string') {
    return {
      type,
      title: extra.title || DEFAULT_TITLES[type] || 'Notification',
      description: input,
      duration: extra.duration ?? DEFAULT_DURATIONS[type] ?? 4500,
      action: extra.action || null,
      dedupeKey: extra.id || extra.dedupeKey || `${type}:${input}`
    };
  }

  const opts = input || {};
  const title = opts.title || DEFAULT_TITLES[type] || 'Notification';
  const description = opts.description ?? opts.message ?? '';

  return {
    type,
    title,
    description,
    duration: opts.duration ?? DEFAULT_DURATIONS[type] ?? 4500,
    action: opts.action || null,
    dedupeKey: opts.id || opts.dedupeKey || `${type}:${title}:${description}`
  };
}

/**
 * Global imperative toast API:
 *   toast.success('Saved')
 *   toast.info({ title: 'Removed from watchlist', description: '...', action: { label: 'Undo', onClick } })
 */
export const toast = {
  success: (input, extra) => externalNotify?.(normalizeToastInput('success', input, extra)),
  error: (input, extra) => externalNotify?.(normalizeToastInput('error', input, extra)),
  warning: (input, extra) => externalNotify?.(normalizeToastInput('warning', input, extra)),
  info: (input, extra) => externalNotify?.(normalizeToastInput('info', input, extra)),
  dismiss: (id) => externalDismiss?.(id)
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const clearTimer = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (entry?.timer) {
      clearTimeout(entry.timer);
    }
    timersRef.current.delete(id);
  }, []);

  const dismissToast = useCallback(
    (id) => {
      clearTimer(id);
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
      );
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 210);
    },
    [clearTimer]
  );

  const scheduleDismiss = useCallback(
    (id, remainingMs) => {
      if (!remainingMs || remainingMs <= 0) return;
      clearTimer(id);
      const startedAt = Date.now();
      const timer = setTimeout(() => {
        dismissToast(id);
      }, remainingMs);
      timersRef.current.set(id, { timer, startedAt, remainingMs });
    },
    [clearTimer, dismissToast]
  );

  const pauseToast = useCallback((id) => {
    const entry = timersRef.current.get(id);
    if (!entry) return;
    clearTimeout(entry.timer);
    const elapsed = Date.now() - entry.startedAt;
    const remainingMs = Math.max(400, entry.remainingMs - elapsed);
    timersRef.current.set(id, { timer: null, startedAt: Date.now(), remainingMs });
  }, []);

  const resumeToast = useCallback(
    (id) => {
      const entry = timersRef.current.get(id);
      if (!entry || entry.timer) return;
      scheduleDismiss(id, entry.remainingMs);
    },
    [scheduleDismiss]
  );

  const addToast = useCallback(
    (config) => {
      const id = config.dedupeKey || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextToast = {
        id,
        type: config.type || 'info',
        title: config.title,
        description: config.description,
        action: config.action || null,
        duration: config.duration ?? 4500,
        exiting: false
      };

      setToasts((prev) => {
        const filtered = prev.filter((t) => t.id !== id);
        // Keep max 4 visible toasts to avoid clutter
        return [...filtered.slice(-3), nextToast];
      });

      scheduleDismiss(id, nextToast.duration);
      return id;
    },
    [scheduleDismiss]
  );

  useEffect(() => {
    externalNotify = addToast;
    externalDismiss = dismissToast;
    return () => {
      if (externalNotify === addToast) externalNotify = null;
      if (externalDismiss === dismissToast) externalDismiss = null;
      timersRef.current.forEach((entry) => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
      timersRef.current.clear();
    };
  }, [addToast, dismissToast]);

  return (
    <ToastContext.Provider
      value={{
        toasts,
        addToast,
        dismissToast,
        pauseToast,
        resumeToast,
        toast
      }}
    >
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
