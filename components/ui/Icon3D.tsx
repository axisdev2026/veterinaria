'use client';

import React from 'react';
import { motion } from 'framer-motion';

export interface Icon3DProps {
  type: 'domicilio' | 'consulta' | 'bano' | 'farmacia' | 'mascota';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Icon3D: React.FC<Icon3DProps> = ({ type, size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  };

  return (
    <motion.div
      whileHover={{ scale: 1.1, rotateY: 10, rotateX: -5 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
      className={`relative flex items-center justify-center shrink-0 cursor-pointer select-none ${sizeClasses[size]} ${className}`}
    >
      {/* 3D Domicilio (Scooter / Delivery Car) */}
      {type === 'domicilio' && (
        <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-rappi-600 via-rappi-500 to-amber-400 p-0.5 shadow-btn-rappi-3d flex items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-3xl pointer-events-none" />
          <svg className="w-2/3 h-2/3 text-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] transform group-hover:translate-x-0.5 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v7c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" />
            <circle cx="17" cy="17" r="2" />
            <path d="M5 9h4" />
          </svg>
        </div>
      )}

      {/* 3D Consulta (Stethoscope & Medical Cross) */}
      {type === 'consulta' && (
        <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-emerald-600 via-vetGreen-500 to-teal-300 p-0.5 shadow-btn-green-3d flex items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-3xl pointer-events-none" />
          <svg className="w-2/3 h-2/3 text-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] transform group-hover:rotate-6 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4.8 2.3A.3.3 0 0 0 5 2.5h2a.3.3 0 0 0 .2-.2V1.3A.3.3 0 0 0 7 1H5a.3.3 0 0 0-.2.3v1z" />
            <path d="M11 2h2a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" />
            <path d="M6 3v5a4 4 0 0 0 8 0V3" />
            <path d="M10 12v3a4 4 0 0 0 4 4h1" />
            <circle cx="18" cy="19" r="2" fill="currentColor" />
          </svg>
        </div>
      )}

      {/* 3D Baño & Corte (Soap Bubbles & Grooming Tub) */}
      {type === 'bano' && (
        <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-sky-600 via-sky-500 to-cyan-300 p-0.5 shadow-[0_5px_0_0_#0284c7,0_8px_20px_rgba(14,165,233,0.3)] flex items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-3xl pointer-events-none" />
          <svg className="w-2/3 h-2/3 text-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] transform group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-2.12 0 1.5 1.5 0 0 0 0 2.12L7 8" />
            <path d="M12 9 9.5 6.5a1.5 1.5 0 0 0-2.12 0 1.5 1.5 0 0 0 0 2.12L10 11" />
            <path d="M15 12l-2.5-2.5a1.5 1.5 0 0 0-2.12 0 1.5 1.5 0 0 0 0 2.12L13 14" />
            <path d="M2 17a5 5 0 0 0 10 0" />
            <path d="M12 17a5 5 0 0 0 10 0" />
          </svg>
        </div>
      )}

      {/* 3D Farmacia (Pills & Medicine Capsule) */}
      {type === 'farmacia' && (
        <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-300 p-0.5 shadow-[0_5px_0_0_#b45309,0_8px_20px_rgba(245,158,11,0.3)] flex items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-3xl pointer-events-none" />
          <svg className="w-2/3 h-2/3 text-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] transform group-hover:rotate-12 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
            <path d="m8.5 8.5 7 7" />
          </svg>
        </div>
      )}

      {/* 3D Mascota (Paw Badge) */}
      {type === 'mascota' && (
        <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-rose-600 via-rose-500 to-pink-300 p-0.5 shadow-[0_5px_0_0_#be123c,0_8px_20px_rgba(244,63,94,0.3)] flex items-center justify-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-3xl pointer-events-none" />
          <svg className="w-2/3 h-2/3 text-white drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] transform group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="4" r="2" fill="currentColor" />
            <circle cx="18" cy="8" r="2" fill="currentColor" />
            <circle cx="4" cy="9" r="2" fill="currentColor" />
            <circle cx="7" cy="5" r="2" fill="currentColor" />
            <path d="M12 10c-3.5 0-6 2.5-6 5.5 0 2.8 2 4.5 5 4.5s5-1.7 5-4.5c0-3-2.5-5.5-4-5.5z" fill="currentColor" />
          </svg>
        </div>
      )}
    </motion.div>
  );
};
