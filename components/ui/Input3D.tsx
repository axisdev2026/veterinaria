'use client';

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Input3DProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  error?: string;
}

export const Input3D = React.forwardRef<HTMLInputElement, Input3DProps>(
  ({ label, icon, error, className, ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-[11px] font-black text-ink-400 tracking-wider uppercase flex items-center gap-1">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3.5 text-ink-400 pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={twMerge(
              clsx(
                'w-full py-3.5 px-4 rounded-2xl bg-ink-50 text-ink-900 placeholder-ink-400 font-bold text-sm border border-line transition-all duration-200 outline-none focus:bg-white focus:border-brand-500 focus:ring-4 focus:ring-brand-100/40',
                icon ? 'pl-11' : '',
                error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15' : '',
                className
              )
            )}
            {...props}
          />
        </div>
        {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}
      </div>
    );
  }
);

Input3D.displayName = 'Input3D';
