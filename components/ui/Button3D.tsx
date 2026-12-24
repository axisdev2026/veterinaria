'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Button3DProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'brand' | 'blue' | 'amber' | 'rose' | 'glass' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button3D: React.FC<Button3DProps> = ({
  children,
  variant = 'brand',
  size = 'md',
  icon,
  fullWidth = false,
  className,
  ...props
}) => {
  const variantStyles = {
    brand: 'bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-3d-brand border-b-2 border-brand-800 hover:brightness-105',
    blue: 'bg-gradient-to-b from-vetBlue-500 to-vetBlue-600 text-white shadow-3d-blue border-b-2 border-vetBlue-700 hover:brightness-105',
    amber: 'bg-gradient-to-b from-amber-400 to-amber-500 text-amber-950 shadow-3d-amber border-b-2 border-amber-700 hover:brightness-105',
    rose: 'bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-3d-rose border-b-2 border-rose-800 hover:brightness-105',
    glass: 'bg-white/80 backdrop-blur-md text-slate-800 shadow-3d-md border border-white/60 hover:bg-white/90',
    dark: 'bg-gradient-to-b from-slate-800 to-slate-900 text-white shadow-3d-lg border-b-2 border-slate-950 hover:brightness-110',
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs font-semibold rounded-xl gap-1.5',
    md: 'px-5 py-2.5 text-sm font-bold rounded-2xl gap-2',
    lg: 'px-7 py-3.5 text-base font-extrabold rounded-2xl gap-2.5',
  };

  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ y: 3, scale: 0.98 }}
      className={twMerge(
        clsx(
          'btn-3d inline-flex items-center justify-center cursor-pointer select-none transition-all duration-150 active:shadow-none',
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
