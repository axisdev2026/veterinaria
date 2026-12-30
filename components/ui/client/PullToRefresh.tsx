'use client';

import React, { useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
  className?: string;
}

/** Gesto de “jalar para actualizar” para pantallas táctiles y web móvil. */
export function PullToRefresh({ onRefresh, children, className }: PullToRefreshProps) {
  const startY = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const threshold = 70;

  const onTouchStart = (e: React.TouchEvent) => {
    if (refreshing) return;
    if (typeof window !== 'undefined' && window.scrollY > 4) {
      startY.current = null;
      return;
    }
    startY.current = e.touches[0].clientY;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (startY.current == null || refreshing) return;
    const delta = e.touches[0].clientY - startY.current;
    if (delta > 0) {
      setPull(Math.min(100, delta * 0.55));
    } else {
      setPull(0);
    }
  };

  const onTouchEnd = async () => {
    startY.current = null;
    if (pull >= threshold && !refreshing) {
      setRefreshing(true);
      setPull(threshold);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  };

  return (
    <div
      className={className}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={() => void onTouchEnd()}
      onTouchCancel={() => {
        startY.current = null;
        setPull(0);
      }}
    >
      <div
        className="flex items-center justify-center overflow-hidden transition-all"
        style={{ height: pull > 0 ? pull : 0, opacity: pull > 8 ? 1 : 0 }}
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-line px-3 py-1.5 text-[10px] font-black uppercase tracking-wide text-ink-500 shadow-card">
          {refreshing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-500" /> Actualizando…
            </>
          ) : (
            <>
              <RefreshCw className="w-3.5 h-3.5 text-brand-500 rotate-90" />
              {pull >= threshold ? 'Suelta para actualizar' : 'Jala para actualizar'}
            </>
          )}
        </span>
      </div>
      {children}
    </div>
  );
}
