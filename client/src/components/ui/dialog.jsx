import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils.js';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({ className, children, title, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgba(24,17,16,0.38)] backdrop-blur-[2px]" />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[calc(100%-24px)] max-w-md -translate-x-1/2 -translate-y-1/2',
          'rounded-[22px] border border-[rgba(24,17,16,0.08)] bg-surface p-5 shadow-[0_20px_50px_rgba(24,17,16,0.14)] outline-none',
          className
        )}
        {...props}
      >
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <DialogPrimitive.Title className="text-base font-normal text-ink">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close className="inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-secondary hover:bg-subtle hover:text-ink cursor-pointer">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
        )}
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
