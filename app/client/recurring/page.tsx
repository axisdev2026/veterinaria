'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button3D, Badge3D } from '@/components/ui/client';
import { SkeletonCard } from '@/components/ui/client/Skeleton';
import { useToast } from '@/components/ui/client/Toast';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  RECURRING_FREQUENCY_LABELS,
  type PetRecord,
  type RecurringRule,
} from '@/lib/operations/types';
import {
  ArrowLeft,
  Repeat,
  CalendarClock,
  Power,
  Trash2,
  Loader2,
  MapPin,
  Clock,
  CalendarPlus,
} from 'lucide-react';

const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function ClientRecurringPage() {
  const toast = useToast();
  const { branches } = useOperations();
  const [rules, setRules] = useState<RecurringRule[]>([]);
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      try {
        await api.processMyRecurringAppointments();
      } catch {
        // El proceso es opcional.
      }
      const [r, p] = await Promise.all([
        api.fetchRecurringRules().catch(() => [] as RecurringRule[]),
        api.fetchPets().catch(() => [] as PetRecord[]),
      ]);
      setRules(r);
      setPets(p);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggle = async (rule: RecurringRule) => {
    setBusyId(rule.id);
    try {
      await api.setRecurringActive(rule.id, !rule.is_active);
      setRules((prev) => prev.map((r) => (r.id === rule.id ? { ...r, is_active: !rule.is_active } : r)));
      toast.info(rule.is_active ? 'Recurrencia pausada' : 'Recurrencia reactivada');
    } catch (err) {
      toast.error('No se pudo actualizar', err instanceof Error ? err.message : undefined);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (rule: RecurringRule) => {
    if (!window.confirm('¿Eliminar esta cita recurrente?')) return;
    setBusyId(rule.id);
    try {
      await api.deleteRecurringRule(rule.id);
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      toast.info('Cita recurrente eliminada');
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof Error ? err.message : undefined);
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={load}>
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/client/profile"
            className="w-10 h-10 rounded-full bg-white border border-line shadow-card flex items-center justify-center text-ink-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Agenda inteligente</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight">Citas recurrentes</h1>
          </div>
          <Link href="/client/request-service">
            <Button3D variant="soft" size="sm" icon={<CalendarPlus className="w-3.5 h-3.5" />}>
              Agendar
            </Button3D>
          </Link>
        </div>

        {rules.length === 0 ? (
          <div className="rappi-card p-8 text-center border-dashed">
            <Repeat className="w-10 h-10 mx-auto text-ink-300" />
            <p className="text-sm font-black text-ink-800 mt-3">Sin citas recurrentes</p>
            <p className="text-[11px] font-semibold text-ink-500 mt-1">
              Al agendar una cita o al completarla puedes activar la repetición automática.
            </p>
            <Link href="/client/request-service" className="inline-block mt-4">
              <Button3D variant="naranja" size="sm">Agendar cita</Button3D>
            </Link>
          </div>
        ) : (
          rules.map((rule) => {
            const pet = pets.find((p) => p.id === rule.pet_id);
            const branch = branches.find((b) => b.id === rule.branch_id);
            return (
              <div key={rule.id} className="rappi-card p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-ink-900 truncate">
                      {pet?.name ?? 'Mascota'}
                    </p>
                    <p className="text-[10.5px] font-bold text-ink-500 flex items-center gap-1 mt-0.5">
                      <CalendarClock className="w-3.5 h-3.5 text-brand-500" />
                      {RECURRING_FREQUENCY_LABELS[rule.frequency]} · {WEEKDAYS[rule.weekday] ?? ''}{' '}
                      {api.formatTime(rule.start_time)}
                    </p>
                    <p className="text-[10px] font-semibold text-ink-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-ink-400 shrink-0" />
                      {rule.location_type === 'home_visit'
                        ? rule.address || 'Visita a domicilio'
                        : branch?.name || 'Sucursal'}
                    </p>
                  </div>
                  <Badge3D variant={rule.is_active ? 'green' : 'slate'} className="text-[9px] shrink-0">
                    {rule.is_active ? 'Activa' : 'Pausada'}
                  </Badge3D>
                </div>
                <div className="flex items-center justify-between gap-2 bg-ink-50 rounded-2xl px-3 py-2">
                  <span className="text-[10px] font-black text-ink-600 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand-500" /> Próxima:{' '}
                    {api.formatDateLong(rule.next_run_date)}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button3D
                    variant="outline"
                    size="sm"
                    fullWidth
                    disabled={busyId === rule.id}
                    onClick={() => void toggle(rule)}
                    icon={
                      busyId === rule.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Power className="w-4 h-4" />
                      )
                    }
                  >
                    {rule.is_active ? 'Pausar' : 'Reactivar'}
                  </Button3D>
                  <Button3D
                    variant="outline"
                    size="sm"
                    fullWidth
                    disabled={busyId === rule.id}
                    onClick={() => void remove(rule)}
                    className="text-rose-600 border-rose-200"
                    icon={<Trash2 className="w-4 h-4" />}
                  >
                    Eliminar
                  </Button3D>
                </div>
              </div>
            );
          })
        )}
      </div>
    </PullToRefresh>
  );
}
