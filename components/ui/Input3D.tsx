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
          <label className="text-xs font-bold text-slate-700 tracking-wide uppercase flex items-center gap-1">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3.5 text-slate-400 pointer-events-none flex items-center">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={twMerge(
              clsx(
                'w-full py-3 px-4 rounded-2xl bg-white/90 text-slate-800 placeholder-slate-400 font-medium text-sm border-2 border-slate-200 shadow-inset-3d transition-all duration-200 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15',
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
