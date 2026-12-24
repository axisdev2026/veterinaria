'use client';

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Badge3DProps {
  children: React.ReactNode;
  variant?: 'rappi' | 'green' | 'blue' | 'amber' | 'slate';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge3D: React.FC<Badge3DProps> = ({
  children,
  variant = 'rappi',
  icon,
  className,
}) => {
  const variantStyles = {
    rappi: 'bg-rappi-50 text-rappi-600 border-rappi-100 font-black',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-100 font-extrabold',
    blue: 'bg-sky-50 text-sky-700 border-sky-100 font-extrabold',
    amber: 'bg-amber-50 text-amber-800 border-amber-200 font-extrabold',
    slate: 'bg-slate-100 text-slate-700 border-slate-200 font-bold',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border tracking-tight select-none shadow-sm',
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
