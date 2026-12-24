'use client';

import React from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export interface Card3DProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children: React.ReactNode;
  interactive?: boolean;
  depth?: 'sm' | 'md' | 'lg';
  glass?: boolean;
  className?: string;
}

export const Card3D: React.FC<Card3DProps> = ({
  children,
  interactive = true,
  depth,
  glass,
  className,
  ...props
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={interactive ? { y: -4, scale: 1.01 } : undefined}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={twMerge(
        clsx(
          'rappi-card p-6 relative overflow-hidden',
          interactive ? 'cursor-pointer' : '',
          className
        )
      )}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
};
