'use client';

import React from 'react';

export type ServiceIconKind =
  | 'home_visit'
  | 'clinic'
  | 'grooming'
  | 'urgent'
  | 'shop'
  | 'tracking'
  | 'vaccine'
  | 'deworming'
  | 'pets';

interface ServiceIcon3DProps {
  kind: ServiceIconKind;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const TILE_STYLES: Record<ServiceIconKind, string> = {
  home_visit:
    'bg-gradient-to-br from-sky-400 via-brand-500 to-brand-700 shadow-[0_8px_18px_-6px_rgba(47,107,255,0.65),inset_0_1px_0_rgba(255,255,255,0.55)]',
  clinic:
    'bg-gradient-to-br from-teal-300 via-emerald-500 to-teal-700 shadow-[0_8px_18px_-6px_rgba(13,148,136,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  grooming:
    'bg-gradient-to-br from-fuchsia-400 via-purple-500 to-violet-700 shadow-[0_8px_18px_-6px_rgba(139,92,246,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  urgent:
    'bg-gradient-to-br from-rose-400 via-red-500 to-rose-700 shadow-[0_8px_18px_-6px_rgba(225,29,72,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  shop:
    'bg-gradient-to-br from-indigo-400 via-violet-500 to-purple-700 shadow-[0_8px_18px_-6px_rgba(109,40,217,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  tracking:
    'bg-gradient-to-br from-cyan-300 via-sky-500 to-blue-700 shadow-[0_8px_18px_-6px_rgba(2,132,199,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  vaccine:
    'bg-gradient-to-br from-cyan-300 via-teal-500 to-emerald-700 shadow-[0_8px_18px_-6px_rgba(5,150,105,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  deworming:
    'bg-gradient-to-br from-lime-300 via-green-500 to-emerald-700 shadow-[0_8px_18px_-6px_rgba(22,163,74,0.6),inset_0_1px_0_rgba(255,255,255,0.55)]',
  pets:
    'bg-gradient-to-br from-brand-300 via-brand-500 to-brand-800 shadow-[0_8px_18px_-6px_rgba(47,107,255,0.65),inset_0_1px_0_rgba(255,255,255,0.55)]',
};

const SIZE_STYLES: Record<NonNullable<ServiceIcon3DProps['size']>, string> = {
  xs: 'w-8 h-8 p-1.5 rounded-xl',
  sm: 'w-10 h-10 p-2 rounded-2xl',
  md: 'w-14 h-14 p-2.5 rounded-[18px]',
  lg: 'w-[68px] h-[68px] p-3 rounded-[22px]',
};

function Glyph({ kind }: { kind: ServiceIconKind }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (kind) {
    case 'home_visit':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(15,40,120,0.35)]">
          <path
            d="M5 14.2 16 5l11 9.2V26a1.5 1.5 0 0 1-1.5 1.5h-6V19h-7v8.5h-6A1.5 1.5 0 0 1 5 26V14.2Z"
            fill="currentColor"
            fillOpacity="0.96"
          />
          <circle cx="16" cy="14.6" r="1.5" fill="#2F6BFF" />
          <circle cx="13.1" cy="12.6" r="1" fill="#2F6BFF" />
          <circle cx="18.9" cy="12.6" r="1" fill="#2F6BFF" />
          <circle cx="11.8" cy="15.2" r="0.9" fill="#2F6BFF" />
          <circle cx="20.2" cy="15.2" r="0.9" fill="#2F6BFF" />
        </svg>
      );
    case 'clinic':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(6,78,59,0.35)]">
          <rect x="6" y="8" width="20" height="19" rx="3" fill="currentColor" fillOpacity="0.96" />
          <rect x="13.4" y="12" width="5.2" height="12" rx="1.2" fill="#0D9488" />
          <rect x="10" y="15.4" width="12" height="5.2" rx="1.2" fill="#0D9488" />
          <path d="M2.5 27.2h27" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'grooming':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(76,29,149,0.35)]" {...common}>
          <circle cx="9" cy="23.5" r="3.4" />
          <circle cx="23" cy="23.5" r="3.4" />
          <path d="M11.4 21 23 7.2M20.6 21 9 7.2" />
          <circle cx="16" cy="15.2" r="2.2" fill="currentColor" stroke="none" />
          <circle cx="24.5" cy="9.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="7.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'urgent':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(136,19,55,0.35)]">
          <path
            d="M16 4.2c1 0 1.8.8 1.8 1.8v13.2a1.8 1.8 0 1 1-3.6 0V6c0-1 .8-1.8 1.8-1.8Z"
            fill="currentColor"
          />
          <circle cx="16" cy="25" r="2.3" fill="currentColor" />
          <path d="M8.4 6.6 6.2 4.2M23.6 6.6l2.2-2.4M5.5 14h-2.8M29.3 14h-2.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'shop':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(59,7,100,0.35)]">
          <path
            d="M7.5 11.5h17l1.4 13.2a2 2 0 0 1-2 2.2H8.1a2 2 0 0 1-2-2.2l1.4-13.2Z"
            fill="currentColor"
            fillOpacity="0.96"
          />
          <path d="M11.6 12V9.4a4.4 4.4 0 0 1 8.8 0V12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <circle cx="13.4" cy="19.2" r="1.2" fill="#6D28D9" />
          <circle cx="18.6" cy="19.2" r="1.2" fill="#6D28D9" />
          <circle cx="16" cy="17.2" r="1.3" fill="#6D28D9" />
        </svg>
      );
    case 'tracking':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(12,74,110,0.35)]">
          <path
            d="M16 4.5c4.8 0 8.4 3.6 8.4 8.2 0 5.7-6.6 12.2-8.4 13.9-1.8-1.7-8.4-8.2-8.4-13.9 0-4.6 3.6-8.2 8.4-8.2Z"
            fill="currentColor"
            fillOpacity="0.96"
          />
          <circle cx="16" cy="12.9" r="3.1" fill="#0284C7" />
        </svg>
      );
    case 'vaccine':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(6,78,59,0.35)]" {...common}>
          <path d="M12.5 19.5 21 11M18.2 7.8l6 6M20.8 5.2l6 6M8 24l-2.6 2.6M10.4 16.6l5 5" />
          <path d="M12.5 19.5 8.2 23.8a2.3 2.3 0 0 1-3.2-3.2l4.3-4.3 3.2 3.2Z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'deworming':
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(6,78,59,0.35)]">
          <path d="M16 4.5 26 8v7.8c0 5.6-4.2 9.4-10 11.7-5.8-2.3-10-6.1-10-11.7V8l10-3.5Z" fill="currentColor" fillOpacity="0.96" />
          <path d="m11.4 16 3.3 3.3 6.1-6.4" fill="none" stroke="#15803D" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 32 32" className="w-full h-full text-white drop-shadow-[0_2px_2px_rgba(15,40,120,0.35)]">
          <ellipse cx="16" cy="20.5" rx="6" ry="5" fill="currentColor" />
          <circle cx="9.2" cy="14.6" r="2.6" fill="currentColor" />
          <circle cx="13.6" cy="10.8" r="2.6" fill="currentColor" />
          <circle cx="18.4" cy="10.8" r="2.6" fill="currentColor" />
          <circle cx="22.8" cy="14.6" r="2.6" fill="currentColor" />
        </svg>
      );
  }
}

export function ServiceIcon3D({ kind, size = 'md', className = '' }: ServiceIcon3DProps) {
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden border border-white/40 ${TILE_STYLES[kind]} ${SIZE_STYLES[size]} ${className}`}
    >
      {/* Brillo superior estilo cristal 3D */}
      <span className="pointer-events-none absolute inset-x-1 top-1 h-[45%] rounded-[inherit] bg-gradient-to-b from-white/45 to-transparent" />
      {/* Reflejo inferior */}
      <span className="pointer-events-none absolute inset-x-2 bottom-1 h-[18%] rounded-full bg-white/15 blur-[2px]" />
      <span className="relative z-10 flex h-full w-full items-center justify-center">
        <Glyph kind={kind} />
      </span>
    </span>
  );
}

export default ServiceIcon3D;
