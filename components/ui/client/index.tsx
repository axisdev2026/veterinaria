'use client';

/**
 * Kit de UI de la app de clientes — lenguaje visual estilo Rappi.
 * API compatible con los componentes compartidos (Button3D, Card3D, Badge3D, Input3D)
 * para que las pantallas del cliente solo cambien el import.
 */

import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/* ─────────────────────────── Button ─────────────────────────── */

export type ClientButtonVariant =
  | 'primary'
  | 'naranja'
  | 'rappi'
  | 'brand'
  | 'blue'
  | 'dark'
  | 'uber'
  | 'outline'
  | 'ghost'
  | 'soft'
  | 'amber'
  | 'green'
  | 'rose'
  | 'purple';

export interface ClientButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: ClientButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button3D: React.FC<ClientButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  fullWidth = false,
  className,
  type = 'button',
  ...props
}) => {
  const variantStyles: Record<ClientButtonVariant, string> = {
    primary: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-brand',
    naranja: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-brand',
    rappi: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-brand',
    brand: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-brand',
    blue: 'bg-brand-500 text-white hover:bg-brand-600 active:bg-brand-700 shadow-brand',
    dark: 'bg-ink-900 text-white hover:bg-ink-800',
    uber: 'bg-ink-900 text-white hover:bg-black',
    outline: 'bg-white text-ink-800 border border-line hover:bg-canvas active:bg-ink-50',
    ghost: 'bg-canvas text-ink-800 hover:bg-line/70 active:bg-line',
    soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 active:bg-brand-100',
    amber: 'bg-amber-400 text-amber-950 hover:bg-amber-500',
    green: 'bg-mint-500 text-white hover:bg-mint-600',
    rose: 'bg-rose-500 text-white hover:bg-rose-600',
    purple: 'bg-[#5E00BE] text-white hover:bg-[#4d009c]',
  };

  const sizeStyles = {
    sm: 'h-9 px-3.5 text-[12.5px] rounded-xl gap-1.5',
    md: 'h-12 px-5 text-[14px] rounded-2xl gap-2',
    lg: 'h-[52px] px-7 text-[15px] rounded-2xl gap-2.5',
  } as const;

  return (
    <button
      type={type}
      className={twMerge(
        clsx(
          'inline-flex items-center justify-center cursor-pointer select-none whitespace-nowrap',
          'font-bold tracking-tight transition-all duration-150 ease-out',
          'active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100',
          variantStyles[variant],
          sizeStyles[size],
          fullWidth ? 'w-full' : '',
          className
        )
      )}
      {...props}
    >
      {icon && <span className="flex items-center shrink-0 [&>svg]:w-[1.1em] [&>svg]:h-[1.1em]">{icon}</span>}
      <span className="truncate">{children}</span>
    </button>
  );
};

/* ─────────────────────────── Card ───────────────────────────── */

export interface ClientCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  interactive?: boolean;
  depth?: 'sm' | 'md' | 'lg';
  glass?: boolean;
}

export const Card3D: React.FC<ClientCardProps> = ({
  children,
  interactive = false,
  className,
  ...props
}) => {
  return (
    <div
      className={twMerge(
        clsx(
          'relative bg-white rounded-card border border-line shadow-card p-5',
          interactive &&
            'cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-soft active:scale-[0.995]'
        ),
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

/* ─────────────────────────── Badge ──────────────────────────── */

export type ClientBadgeVariant =
  | 'blue'
  | 'white'
  | 'amber'
  | 'slate'
  | 'green'
  | 'emerald'
  | 'purple'
  | 'pink'
  | 'rappi';

export interface ClientBadgeProps {
  children: React.ReactNode;
  variant?: ClientBadgeVariant;
  icon?: React.ReactNode;
  className?: string;
}

export const Badge3D: React.FC<ClientBadgeProps> = ({ children, variant = 'blue', icon, className }) => {
  const variantStyles: Record<ClientBadgeVariant, string> = {
    blue: 'bg-brand-50 text-brand-700 border-brand-100',
    rappi: 'bg-brand-50 text-brand-700 border-brand-100',
    white: 'bg-white/90 backdrop-blur text-ink-800 border-line',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    slate: 'bg-canvas text-ink-muted border-line',
    green: 'bg-mint-50 text-mint-700 border-mint-100',
    emerald: 'bg-mint-50 text-mint-700 border-mint-100',
    purple: 'bg-purple-50 text-purple-800 border-purple-200',
    pink: 'bg-pink-50 text-pink-700 border-pink-200',
  };

  return (
    <span
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border tracking-tight select-none',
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

/* ─────────────────────────── Input ──────────────────────────── */

export interface ClientInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  error?: string;
}

export const Input3D = React.forwardRef<HTMLInputElement, ClientInputProps>(
  ({ label, icon, error, className, ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-[11px] font-bold text-ink-muted tracking-tight flex items-center gap-1">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-3.5 text-ink-faint pointer-events-none flex items-center [&>svg]:w-4 [&>svg]:h-4">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={twMerge(
              clsx(
                'w-full h-12 rounded-2xl bg-canvas border border-line px-4 text-[13px] font-semibold text-ink-900 placeholder:text-ink-faint placeholder:font-medium outline-none transition-all duration-150 focus:bg-white focus:border-brand-400 focus:ring-4 focus:ring-brand-50',
                icon ? 'pl-10' : '',
                error ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-50' : '',
                className
              )
            )}
            {...props}
          />
        </div>
        {error && <p className="text-[11px] font-semibold text-rose-600">{error}</p>}
      </div>
    );
  }
);

Input3D.displayName = 'Input3D';
