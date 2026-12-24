'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Button3DProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: React.ReactNode;
  variant?: 'rappi' | 'green' | 'dark' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button3D: React.FC<Button3DProps> = ({
  children,
  variant = 'rappi',
  size = 'md',
  icon,
  fullWidth = false,
  className,
  ...props
}) => {
  const variantStyles = {
    rappi: 'bg-gradient-to-r from-rappi-500 to-rappi-600 text-white shadow-btn-rappi-3d border-b-4 border-rappi-700 hover:brightness-105',
    green: 'bg-gradient-to-r from-vetGreen-500 to-vetGreen-600 text-white shadow-btn-green-3d border-b-4 border-vetGreen-700 hover:brightness-105',
    dark: 'bg-slate-900 text-white shadow-btn-3d border-b-4 border-slate-950 hover:bg-slate-800',
    outline: 'bg-white text-slate-800 border-2 border-slate-200 shadow-sm hover:bg-slate-50 border-b-4 border-slate-300',
    ghost: 'bg-slate-100 text-slate-700 hover:bg-slate-200 font-bold',
  };

  const sizeStyles = {
    sm: 'px-4 py-2 text-xs font-bold rounded-2xl gap-2',
    md: 'px-5 py-3 text-sm font-extrabold rounded-2xl gap-2.5',
    lg: 'px-7 py-4 text-base font-black rounded-3xl gap-3',
  };

  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ y: 3 }}
      className={twMerge(
        clsx(
          'btn-rappi-3d inline-flex items-center justify-center cursor-pointer select-none transition-all duration-150 active:shadow-none tracking-tight',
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
