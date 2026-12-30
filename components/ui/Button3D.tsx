'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Button3DProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'blue' | 'dark' | 'outline' | 'ghost' | 'brand' | 'amber' | 'green' | 'rose' | 'purple' | 'rappi' | 'uber' | 'naranja';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button3D: React.FC<Button3DProps> = ({
  children,
  variant = 'blue',
  size = 'md',
  icon,
  fullWidth = false,
  className,
  ...props
}) => {
  const variantStyles = {
    uber: 'bg-black text-white hover:bg-slate-900 border-0 rounded-full font-black shadow-xl shadow-black/10 active:scale-98 transition-all',
    blue: 'bg-gradient-to-r from-pawsBlue-500 to-pawsBlue-600 text-white shadow-btn-paws border-b-4 border-pawsBlue-800 hover:brightness-105',
    dark: 'bg-slate-900 text-white shadow-md border-b-4 border-slate-950 hover:bg-slate-800',
    outline: 'bg-white text-slate-900 border-2 border-slate-200 shadow-xs hover:bg-slate-50 font-bold',
    ghost: 'bg-slate-100 text-slate-900 hover:bg-slate-200 font-extrabold',
    brand: 'bg-gradient-to-r from-pawsBlue-600 to-skyCyan-600 text-white shadow-btn-paws border-b-4 border-pawsBlue-900 hover:brightness-105',
    amber: 'bg-amber-500 text-white shadow-md border-b-4 border-amber-700 hover:bg-amber-600',
    green: 'bg-emerald-600 text-white shadow-md border-b-4 border-emerald-800 hover:bg-emerald-700',
    rose: 'bg-rose-600 text-white shadow-md border-b-4 border-rose-800 hover:bg-rose-700',
    purple: 'bg-purple-600 text-white shadow-md border-b-4 border-purple-800 hover:bg-purple-700',
    rappi: 'bg-black text-white hover:bg-slate-900 rounded-full font-black shadow-xl shadow-black/10 transition-all',
    naranja:
      'bg-brand-500 text-white hover:bg-brand-600 rounded-full font-black shadow-brand transition-all border-0 active:scale-95',
  };

  const sizeStyles = {
    sm: 'px-4 py-2 text-xs font-bold rounded-2xl gap-2',
    md: 'px-5 py-3 text-sm font-extrabold rounded-2xl gap-2.5',
    lg: 'px-7 py-4 text-base font-black rounded-full gap-3',
  };

  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ y: 2 }}
      className={twMerge(
        clsx(
          'inline-flex items-center justify-center cursor-pointer select-none transition-all duration-150 active:shadow-none tracking-tight',
          variantStyles[variant],
          sizeStyles[size],
          fullWidth ? 'w-full' : '',
          className
        )
      )}
      {...props}
    >
      {icon && <span className="flex items-center shrink-0">{icon}</span>}
      <span>{children}</span>
    </motion.button>
  );
};
