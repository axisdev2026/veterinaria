'use client';

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Badge3DProps {
  children: React.ReactNode;
  variant?: 'blue' | 'white' | 'amber' | 'slate' | 'green' | 'purple' | 'pink' | 'emerald' | 'rappi';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge3D: React.FC<Badge3DProps> = ({
  children,
  variant = 'blue',
  icon,
  className,
}) => {
  const variantStyles = {
    blue: 'bg-pawsBlue-50 text-pawsBlue-600 border-pawsBlue-100 font-extrabold',
    white: 'bg-white/90 backdrop-blur-md text-pawsBlue-800 border-white/60 font-black shadow-sm',
    amber: 'bg-amber-50 text-amber-800 border-amber-200 font-extrabold',
    slate: 'bg-slate-100 text-slate-700 border-slate-200 font-bold',
    green: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-extrabold',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200 font-extrabold',
    purple: 'bg-purple-50 text-purple-800 border-purple-200 font-extrabold',
    pink: 'bg-pink-50 text-pink-800 border-pink-200 font-extrabold',
    rappi: 'bg-orange-50 text-orange-800 border-orange-200 font-extrabold',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border tracking-tight select-none shadow-xs',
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
