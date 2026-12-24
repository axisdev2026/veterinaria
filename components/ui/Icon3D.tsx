'use client';

import React from 'react';
import { motion } from 'framer-motion';

export interface Icon3DProps {
  type: 'domicilio' | 'consulta' | 'bano' | 'farmacia' | 'mascota' | 'moto' | 'auto' | 'tienda';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const Icon3D: React.FC<Icon3DProps> = ({ type, size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20',
  };

  return (
    <motion.div
      whileHover={{ scale: 1.06, y: -2 }}
      whileTap={{ scale: 0.96 }}
      className={`relative flex items-center justify-center shrink-0 cursor-pointer select-none rounded-2xl ${sizeClasses[size]} ${className}`}
    >
      {/* 3D Domicilio (Boxee Scooter/Car Style) */}
      {type === 'domicilio' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-pawsBlue-600 via-pawsBlue-500 to-sky-400 p-3 shadow-btn-paws flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
          <svg className="w-full h-full text-white drop-shadow-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1 .4-1 1v7c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" fill="white" />
            <circle cx="17" cy="17" r="2" fill="white" />
          </svg>
        </div>
      )}

      {/* 3D Moto (Entrega en moto) */}
      {type === 'moto' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-indigo-600 to-pawsBlue-500 p-3 shadow-btn-paws flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
          <span className="text-2xl drop-shadow-md">🛵</span>
        </div>
      )}

      {/* 3D Auto (Entrega en auto / veterinario) */}
      {type === 'auto' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-pawsBlue-700 to-sky-400 p-3 shadow-btn-paws flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
          <span className="text-2xl drop-shadow-md">🚗</span>
        </div>
      )}

      {/* 3D Consulta (Boxee Storefront/Clinic style) */}
      {type === 'consulta' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 p-3 shadow-[0_4px_0_0_#047857,0_8px_16px_rgba(16,185,129,0.3)] flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
          <span className="text-2xl drop-shadow-md">🏥</span>
        </div>
      )}

      {/* 3D Baño & Corte (Boxee Style Tub & Grooming) */}
      {type === 'bano' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-sky-600 via-blue-500 to-cyan-300 p-3 shadow-[0_4px_0_0_#0284c7,0_8px_16px_rgba(14,165,233,0.3)] flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent pointer-events-none" />
          <span className="text-2xl drop-shadow-md">🧼</span>
        </div>
      )}

      {/* 3D Farmacia */}
      {type === 'farmacia' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-300 p-3 shadow-[0_4px_0_0_#b45309,0_8px_16px_rgba(245,158,11,0.3)] flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-2xl pointer-events-none" />
          <span className="text-2xl drop-shadow-md">💊</span>
        </div>
      )}

      {/* 3D Tienda / Marketplace */}
      {type === 'tienda' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-400 p-3 shadow-[0_4px_0_0_#c2410c,0_8px_16px_rgba(249,115,22,0.3)] flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-2xl pointer-events-none" />
          <span className="text-2xl drop-shadow-md">🏪</span>
        </div>
      )}

      {/* 3D Mascota */}
      {type === 'mascota' && (
        <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-pawsBlue-600 to-sky-400 p-3 shadow-btn-paws flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent rounded-2xl pointer-events-none" />
          <span className="text-2xl drop-shadow-md">🐶</span>
        </div>
      )}
    </motion.div>
  );
};
