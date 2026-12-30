'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useOperations } from '@/lib/operations/OperationsContext';
import type { NotificationItem } from '@/lib/operations/types';
import {
  Bell,
  BellRing,
  CheckCheck,
  CalendarClock,
  Syringe,
  Pill,
  Megaphone,
  Bug,
  Info,
  X,
  ExternalLink,
  Loader2,
} from 'lucide-react';

interface NotificationCenterProps {
  variant?: 'client' | 'admin' | 'driver';
  panelSide?: 'left' | 'right';
}

function kindVisual(kind: string, client = false) {
  if (kind === 'vaccine') return { icon: Syringe, color: 'bg-sky-50 text-sky-600 border-sky-100' };
  if (kind === 'deworming') return { icon: Bug, color: 'bg-emerald-50 text-emerald-600 border-emerald-100' };
  if (kind === 'prescription') return { icon: Pill, color: 'bg-violet-50 text-violet-600 border-violet-100' };
  if (kind === 'appointment') return { icon: CalendarClock, color: 'bg-amber-50 text-amber-600 border-amber-100' };
  return {
    icon: Megaphone,
    color: client
      ? 'bg-brand-50 text-brand-600 border-brand-100'
      : 'bg-pawsBlue-50 text-pawsBlue-600 border-pawsBlue-100',
  };
}

function relativeTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffMin = Math.round((Date.now() - d.getTime()) / 60000);
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `Hace ${diffH} h`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 7) return `Hace ${diffD} d`;
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
}

export default function NotificationCenter({ variant = 'client', panelSide = 'right' }: NotificationCenterProps) {
  const { notifications, reminders, notificationsLoading, markNotificationRead, markAllNotificationsRead } =
    useOperations();
  const [open, setOpen] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read_at).length,
    [notifications]
  );
  const badgeCount = unreadCount + reminders.length;

  const handleItemClick = (item: NotificationItem) => {
    if (item.source === 'notification' && !item.read_at) {
      void markNotificationRead(item.id);
    }
    setOpen(false);
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0 || busyAll) return;
    setBusyAll(true);
    try {
      await markAllNotificationsRead();
    } finally {
      setBusyAll(false);
    }
  };

  const isClient = variant === 'client';

  const btnClass = isClient
    ? 'relative w-10 h-10 rounded-full bg-canvas text-ink-700 hover:bg-line active:scale-95 flex items-center justify-center transition-all'
    : variant === 'driver'
    ? 'relative w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-700 transition-all'
    : 'relative w-9 h-9 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-all';

  const panelClass = isClient
    ? 'absolute top-12 z-[100] w-[min(22rem,calc(100vw-2rem))] max-h-[75vh] overflow-hidden bg-white rounded-2xl shadow-float border border-line flex flex-col'
    : 'absolute top-11 z-[100] w-[min(22rem,calc(100vw-2rem))] max-h-[75vh] overflow-hidden bg-white rounded-3xl shadow-2xl border-2 border-pawsBlue-100 flex flex-col';

  const unreadItemClass = isClient
    ? 'bg-brand-50/80 border-brand-100'
    : 'bg-pawsBlue-50/70 border-pawsBlue-100';
  const unreadDotClass = isClient ? 'bg-brand-500' : 'bg-pawsBlue-500';
  const markAllClass = isClient
    ? 'text-brand-700 bg-brand-50 hover:bg-brand-100'
    : 'text-pawsBlue-600 bg-pawsBlue-50 hover:bg-pawsBlue-100';

  const renderItem = (item: NotificationItem) => {
    const visual = kindVisual(item.kind, isClient);
    const Icon = visual.icon;
    const isUnread = item.source === 'notification' && !item.read_at;
    const clientReminderLink =
      isClient && item.source === 'reminder'
        ? item.kind === 'vaccine'
          ? `/client/request-service?category=vaccine${item.pet_id ? `&petId=${item.pet_id}` : ''}`
          : item.kind === 'deworming'
          ? `/client/request-service?category=de-worming${item.pet_id ? `&petId=${item.pet_id}` : ''}`
          : item.kind === 'prescription'
          ? item.pet_id
            ? `/client/pets/${item.pet_id}`
            : '/client/pets'
          : item.appointment_id
          ? `/client/tracking/${item.appointment_id}`
          : '/client/request-service'
        : null;
    const targetLink = item.link || clientReminderLink;
    const inner = (
      <div
        className={`flex items-start gap-2.5 p-2.5 rounded-2xl border transition ${
          isUnread ? unreadItemClass : 'bg-white border-line hover:bg-canvas'
        }`}
      >
        <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${visual.color}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[11.5px] font-bold text-ink-800 leading-tight">{item.title}</p>
            {isUnread && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${unreadDotClass}`} />}
          </div>
          {item.body && <p className="text-[10px] font-semibold text-slate-600 mt-0.5 leading-snug">{item.body}</p>}
          <p className="text-[9px] font-bold text-slate-400 mt-1">
            {item.source === 'reminder'
              ? item.due_at
                ? `Vence: ${new Date(item.due_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}`
                : 'Recordatorio'
              : relativeTime(item.created_at)}
          </p>
        </div>
        {targetLink && <ExternalLink className="w-3 h-3 text-slate-300 shrink-0 mt-1" />}
      </div>
    );

    if (targetLink) {
      return (
        <Link key={item.id} href={targetLink} onClick={() => handleItemClick(item)} className="block">
          {inner}
        </Link>
      );
    }
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleItemClick(item)}
        className="block w-full text-left"
      >
        {inner}
      </button>
    );
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} className={btnClass} title="Notificaciones y recordatorios">
        {badgeCount > 0 ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
        {badgeCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-white">
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={`${panelClass} ${panelSide === 'left' ? 'left-0' : 'right-0'}`}
        >
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-line bg-canvas/70">
            <div>
              <p className="text-[13px] font-extrabold text-ink-800">Avisos y recordatorios</p>
              <p className="text-[10px] font-semibold text-ink-muted">
                {unreadCount > 0 ? `${unreadCount} sin leer` : 'Todo al día'}
                {reminders.length > 0 ? ` · ${reminders.length} recordatorio(s)` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAll()}
                  disabled={busyAll}
                  className={`text-[10px] font-bold flex items-center gap-1 px-2.5 py-1.5 rounded-full transition disabled:opacity-50 ${markAllClass}`}
                >
                  {busyAll ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCheck className="w-3 h-3" />}
                  Leídas
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-7 h-7 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-y-auto p-3 flex flex-col gap-4">
            {notificationsLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-[10px] font-black uppercase">Cargando avisos...</span>
              </div>
            ) : (
              <>
                {reminders.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-[9px] font-black uppercase tracking-wider text-amber-600 px-1 flex items-center gap-1">
                      <CalendarClock className="w-3 h-3" /> Recordatorios próximos
                    </p>
                    {reminders.map(renderItem)}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 px-1">
                    Avisos del sistema
                  </p>
                  {notifications.length === 0 ? (
                    <div className="text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      <Info className="w-5 h-5 mx-auto text-slate-300" />
                      <p className="text-[11px] font-black text-slate-500 mt-2">Sin avisos por ahora</p>
                      <p className="text-[10px] font-semibold text-slate-400">
                        Aquí verás cambios de citas, vacunas y recordatorios.
                      </p>
                    </div>
                  ) : (
                    notifications.map(renderItem)
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
