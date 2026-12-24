'use client';

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Badge3DProps {
  children: React.ReactNode;
  variant?: 'emerald' | 'blue' | 'amber' | 'rose' | 'purple' | 'slate';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge3D: React.FC<Badge3DProps> = ({
  children,
  variant = 'emerald',
  icon,
  className,
}) => {
  const variantStyles = {
    emerald: 'bg-emerald-100 text-emerald-800 border-emerald-300 shadow-sm',
    blue: 'bg-sky-100 text-sky-800 border-sky-300 shadow-sm',
    amber: 'bg-amber-100 text-amber-900 border-amber-300 shadow-sm',
    rose: 'bg-rose-100 text-rose-800 border-rose-300 shadow-sm',
    purple: 'bg-purple-100 text-purple-800 border-purple-300 shadow-sm',
    slate: 'bg-slate-100 text-slate-700 border-slate-300 shadow-sm',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transform transition-transform hover:scale-105 select-none',
          variantStyles[variant],
          className
        )
      )}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
