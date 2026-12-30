'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxHeightClass?: string;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxHeightClass = 'max-h-[88dvh]',
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[150] bg-ink-900/60 backdrop-blur-sm flex items-end justify-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-md bg-white rounded-t-[28px] shadow-float flex flex-col overflow-hidden ${maxHeightClass}`}
        role="dialog"
        aria-modal="true"
      >
        <div className="px-4 pt-3 pb-3 border-b border-line bg-white">
          <div className="mx-auto w-10 h-1 rounded-full bg-ink-200 mb-3" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {title && <p className="text-base font-black text-ink-900 leading-tight truncate">{title}</p>}
              {subtitle && <p className="text-[11px] font-semibold text-ink-500 mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-canvas border border-line flex items-center justify-center text-ink-600 shrink-0"
              title="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && (
          <div
            className="px-4 pt-3 border-t border-line bg-white"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
