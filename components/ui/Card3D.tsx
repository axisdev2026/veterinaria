'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Card3DProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: React.ReactNode;
  glass?: boolean;
  depth?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  className?: string;
}

export const Card3D: React.FC<Card3DProps> = ({
  children,
  glass = true,
  depth = 'md',
  interactive = true,
  className,
  ...props
}) => {
  const depthStyles = {
    sm: 'shadow-3d-sm border-slate-200/60',
    md: 'shadow-3d-md border-white/80',
    lg: 'shadow-3d-lg border-white',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={interactive ? { y: -5, scale: 1.01 } : undefined}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={twMerge(
        clsx(
          'rounded-3xl p-5 relative overflow-hidden transition-all duration-200',
          glass ? 'glass-panel' : 'bg-white border',
          depthStyles[depth],
          interactive ? 'card-3d-hover cursor-pointer' : '',
          className
        )
      )}
      {...props}
    >
      {/* Light sheen overlay */}
      <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/30 to-transparent pointer-events-none rounded-t-3xl" />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
};
