'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as api from '@/lib/operations/api';
import type { DewormingRecord, PetCarnet, PetRecord, VaccineRecord } from '@/lib/operations/types';
import { downloadPetCarnetPdf } from '@/lib/carnet/pdf';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Syringe,
  Bug,
  Download,
  Plus,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CalendarClock,
  X,
  ShieldCheck,
} from 'lucide-react';

interface PetCarnetPanelProps {
  pet: PetRecord;
  ownerName?: string | null;
  ownerPhone?: string | null;
  canEdit?: boolean;
  /** Tema visual: cliente usa el lenguaje Rappi; admin conserva el panel clásico. */
  tone?: 'client' | 'admin';
  onChanged?: () => void;
}

function todayISO(): string {
  return api.todayLocalISO();
}

function dueState(dateStr: string | null): { label: string; className: string } | null {
  if (!dateStr) return null;
  const today = todayISO();
  if (dateStr < today) {
    return { label: `Vencida · ${api.formatDateShort(dateStr)}`, className: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  const diffDays = Math.round(
    (new Date(`${dateStr}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000
  );
  if (diffDays <= 14) {
    return { label: `Próxima · ${api.formatDateShort(dateStr)}`, className: 'bg-amber-50 text-amber-700 border-amber-200' };
  }
  return { label: api.formatDateShort(dateStr), className: 'bg-mint-50 text-mint-700 border-mint-200' };
}

export default function PetCarnetPanel({
  pet,
  ownerName,
  ownerPhone,
  canEdit = false,
  tone = 'admin',
  onChanged,
}: PetCarnetPanelProps) {
  const [carnet, setCarnet] = useState<PetCarnet>({ vaccines: [], dewormings: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showVaccineForm, setShowVaccineForm] = useState(false);
  const [vaccineName, setVaccineName] = useState('');
  const [vaccineAppliedAt, setVaccineAppliedAt] = useState(todayISO());
  const [vaccineNextDue, setVaccineNextDue] = useState('');
  const [vaccineNotes, setVaccineNotes] = useState('');

  const [showDewormingForm, setShowDewormingForm] = useState(false);
  const [dewormingProduct, setDewormingProduct] = useState('');
  const [dewormingAppliedAt, setDewormingAppliedAt] = useState(todayISO());
  const [dewormingNextDue, setDewormingNextDue] = useState('');
  const [dewormingWeight, setDewormingWeight] = useState('');
  const [dewormingNotes, setDewormingNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;

  const load = useCallback(async () => {
    try {
      const data = await api.fetchPetCarnet(pet.id);
      setCarnet(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el carnet de salud.');
    } finally {
      setLoading(false);
    }
  }, [pet.id]);

  useEffect(() => {
    setLoading(true);
    setSuccess(null);
    setError(null);
    setShowVaccineForm(false);
    setShowDewormingForm(false);
    void load();
  }, [load]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`carnet-${pet.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pet_vaccines', filter: `pet_id=eq.${pet.id}` },
        () => {
          void load();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pet_dewormings', filter: `pet_id=eq.${pet.id}` },
        () => {
          void load();
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [pet.id, load]);

  const nextDue = useMemo(() => {
    const items: { date: string; label: string; kind: 'vacuna' | 'desparasitación' }[] = [];
    carnet.vaccines.forEach((v) => {
      if (v.next_due_date) items.push({ date: v.next_due_date, label: v.name, kind: 'vacuna' });
    });
    carnet.dewormings.forEach((d) => {
      if (d.next_due_date) items.push({ date: d.next_due_date, label: d.product_name, kind: 'desparasitación' });
    });
    items.sort((a, b) => a.date.localeCompare(b.date));
    return items[0] ?? null;
  }, [carnet]);

  const overdueCount = useMemo(() => {
    const today = todayISO();
    const overdueV = carnet.vaccines.filter((v) => v.next_due_date && v.next_due_date < today).length;
    const overdueD = carnet.dewormings.filter((d) => d.next_due_date && d.next_due_date < today).length;
    return overdueV + overdueD;
  }, [carnet]);

  const handleDownload = () => {
    downloadPetCarnetPdf({
      pet,
      ownerName,
      ownerPhone,
      vaccines: carnet.vaccines,
      dewormings: carnet.dewormings,
    });
  };

  const resetVaccineForm = () => {
    setVaccineName('');
    setVaccineAppliedAt(todayISO());
    setVaccineNextDue('');
    setVaccineNotes('');
    setShowVaccineForm(false);
  };

  const resetDewormingForm = () => {
    setDewormingProduct('');
    setDewormingAppliedAt(todayISO());
    setDewormingNextDue('');
    setDewormingWeight('');
    setDewormingNotes('');
    setShowDewormingForm(false);
  };

  const handleSaveVaccine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaccineName.trim()) {
      setError('Escribe el nombre de la vacuna.');
      return;
    }
    if (!vaccineAppliedAt) {
      setError('Selecciona la fecha de aplicación.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.createVaccine({
        petId: pet.id,
        name: vaccineName.trim(),
        appliedAt: vaccineAppliedAt,
        nextDueDate: vaccineNextDue || null,
        notes: vaccineNotes.trim() || null,
      });
      resetVaccineForm();
      setSuccess('Vacuna registrada en el carnet.');
      await load();
      onChangedRef.current?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la vacuna.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDeworming = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dewormingProduct.trim()) {
      setError('Escribe el nombre del producto.');
      return;
    }
    if (!dewormingAppliedAt) {
      setError('Selecciona la fecha de aplicación.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.createDeworming({
        petId: pet.id,
        productName: dewormingProduct.trim(),
        appliedAt: dewormingAppliedAt,
        nextDueDate: dewormingNextDue || null,
        weightKg: dewormingWeight ? Number(dewormingWeight) : null,
        notes: dewormingNotes.trim() || null,
      });
      resetDewormingForm();
      setSuccess('Desparasitación registrada en el carnet.');
      await load();
      onChangedRef.current?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la desparasitación.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (kind: 'vaccine' | 'deworming', id: string) => {
    if (!window.confirm('¿Eliminar este registro del carnet?')) return;
    setDeletingId(id);
    setError(null);
    setSuccess(null);
    try {
      if (kind === 'vaccine') await api.deleteVaccine(id);
      else await api.deleteDeworming(id);
      setSuccess('Registro eliminado.');
      await load();
      onChangedRef.current?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el registro.');
    } finally {
      setDeletingId(null);
    }
  };

  const statusBadge = useMemo(() => {
    if (overdueCount > 0) {
      return { label: `${overdueCount} dosis vencida(s)`, variant: 'pink' as const };
    }
    if (nextDue) {
      return { label: 'Carnet al día', variant: 'green' as const };
    }
    return { label: 'Sin próximas dosis', variant: 'slate' as const };
  }, [overdueCount, nextDue]);

  const renderVaccine = (v: VaccineRecord) => {
    const due = dueState(v.next_due_date);
    return (
      <div key={v.id} className="flex items-start gap-2.5 bg-brand-50/50 border border-brand-100 rounded-2xl p-3">
        <div className="w-8 h-8 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center shrink-0">
          <Syringe className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[11px] font-black text-ink-900">{v.name}</p>
            {due && (
              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${due.className}`}>
                {due.label}
              </span>
            )}
          </div>
          <p className="text-[10px] font-bold text-ink-500 mt-0.5">
            Aplicada: {api.formatDateShort(v.applied_at)}
            {v.vet_name ? ` · ${v.vet_name}` : ''}
          </p>
          {v.notes && <p className="text-[10px] font-semibold text-ink-500 mt-0.5">{v.notes}</p>}
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => void handleDelete('vaccine', v.id)}
            disabled={deletingId === v.id}
            className="w-7 h-7 rounded-lg bg-white border border-rose-100 text-rose-500 flex items-center justify-center shrink-0 disabled:opacity-50"
            title="Eliminar vacuna"
          >
            {deletingId === v.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    );
  };

  const renderDeworming = (d: DewormingRecord) => {
    const due = dueState(d.next_due_date);
    return (
      <div key={d.id} className="flex items-start gap-2.5 bg-mint-50/50 border border-mint-100 rounded-2xl p-3">
        <div className="w-8 h-8 rounded-xl bg-mint-100 text-mint-600 flex items-center justify-center shrink-0">
          <Bug className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[11px] font-black text-ink-900">{d.product_name}</p>
            {due && (
              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${due.className}`}>
                {due.label}
              </span>
            )}
          </div>
          <p className="text-[10px] font-bold text-ink-500 mt-0.5">
            Aplicada: {api.formatDateShort(d.applied_at)}
            {d.weight_kg ? ` · ${d.weight_kg} kg` : ''}
            {d.vet_name ? ` · ${d.vet_name}` : ''}
          </p>
          {d.notes && <p className="text-[10px] font-semibold text-ink-500 mt-0.5">{d.notes}</p>}
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => void handleDelete('deworming', d.id)}
            disabled={deletingId === d.id}
            className="w-7 h-7 rounded-lg bg-white border border-rose-100 text-rose-500 flex items-center justify-center shrink-0 disabled:opacity-50"
            title="Eliminar desparasitación"
          >
            {deletingId === d.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    );
  };

  return (
    <Card3D
      interactive={false}
      className={
        tone === 'client'
          ? 'bg-white border border-line shadow-card p-4'
          : 'bg-white border-2 border-line p-5'
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-black text-ink-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-mint-500" /> Carnet de salud
          </h3>
          <p className="text-[10px] font-semibold text-ink-500 mt-0.5">
            Vacunas y desparasitaciones de {pet.name} con próxima dosis.
          </p>
        </div>
        <Button3D
          variant="naranja"
          size="sm"
          onClick={handleDownload}
          disabled={loading}
          icon={<Download className="w-3.5 h-3.5" />}
        >
          Descargar PDF
        </Button3D>
      </div>

      {error && (
        <div className="mb-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}
      {success && (
        <div className="mb-3 bg-mint-50 border border-mint-200 text-mint-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {success}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Badge3D variant={statusBadge.variant} className="text-[10px]">{statusBadge.label}</Badge3D>
        {nextDue && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-ink-600 bg-ink-50 border border-line rounded-full px-2.5 py-1">
            <CalendarClock className="w-3 h-3 text-brand-500" />
            Próxima dosis: {nextDue.kind} “{nextDue.label}” · {api.formatDateShort(nextDue.date)}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-ink-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-[10px] font-black uppercase">Cargando carnet...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Vaccines */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
                <Syringe className="w-3.5 h-3.5" /> Vacunas ({carnet.vaccines.length})
              </p>
              {canEdit && !showVaccineForm && (
                <button
                  type="button"
                  onClick={() => setShowVaccineForm(true)}
                  className="text-[10px] font-black text-brand-600 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Agregar vacuna
                </button>
              )}
            </div>

            {canEdit && showVaccineForm && (
              <form onSubmit={handleSaveVaccine} className="bg-brand-50/60 border border-brand-100 rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-black uppercase text-brand-700">Nueva vacuna</p>
                  <button type="button" onClick={resetVaccineForm} className="text-ink-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  placeholder="Vacuna (ej. Rabia, Polivalente)"
                  value={vaccineName}
                  onChange={(e) => setVaccineName(e.target.value)}
                  className="w-full rounded-xl border border-line bg-ink-50 px-3 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-[9px] font-black uppercase text-ink-500">
                    Aplicación
                    <input
                      type="date"
                      value={vaccineAppliedAt}
                      max={todayISO()}
                      onChange={(e) => setVaccineAppliedAt(e.target.value)}
                      className="rounded-xl border border-line bg-ink-50 px-2.5 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[9px] font-black uppercase text-ink-500">
                    Próxima dosis
                    <input
                      type="date"
                      value={vaccineNextDue}
                      onChange={(e) => setVaccineNextDue(e.target.value)}
                      className="rounded-xl border border-line bg-ink-50 px-2.5 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                    />
                  </label>
                </div>
                <input
                  placeholder="Notas (opcional)"
                  value={vaccineNotes}
                  onChange={(e) => setVaccineNotes(e.target.value)}
                  className="w-full rounded-xl border border-line bg-ink-50 px-3 py-2 text-[11px] font-semibold text-ink-800 outline-none focus:border-brand-500"
                />
                <Button3D type="submit" variant="naranja" size="sm" disabled={saving} icon={saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}>
                  {saving ? 'Guardando...' : 'Guardar vacuna'}
                </Button3D>
              </form>
            )}

            {carnet.vaccines.length === 0 ? (
              <p className="text-[11px] font-semibold text-ink-400 bg-ink-50 border border-dashed border-line rounded-2xl p-4 text-center">
                Sin vacunas registradas.
              </p>
            ) : (
              carnet.vaccines.map(renderVaccine)
            )}
          </div>

          {/* Dewormings */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-mint-600 flex items-center gap-1.5">
                <Bug className="w-3.5 h-3.5" /> Desparasitaciones ({carnet.dewormings.length})
              </p>
              {canEdit && !showDewormingForm && (
                <button
                  type="button"
                  onClick={() => setShowDewormingForm(true)}
                  className="text-[10px] font-black text-brand-600 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Agregar desparasitación
                </button>
              )}
            </div>

            {canEdit && showDewormingForm && (
              <form onSubmit={handleSaveDeworming} className="bg-mint-50/60 border border-mint-100 rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-black uppercase text-mint-700">Nueva desparasitación</p>
                  <button type="button" onClick={resetDewormingForm} className="text-ink-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  placeholder="Producto (ej. Simparica, Drontal)"
                  value={dewormingProduct}
                  onChange={(e) => setDewormingProduct(e.target.value)}
                  className="w-full rounded-xl border border-line bg-ink-50 px-3 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 text-[9px] font-black uppercase text-ink-500">
                    Aplicación
                    <input
                      type="date"
                      value={dewormingAppliedAt}
                      max={todayISO()}
                      onChange={(e) => setDewormingAppliedAt(e.target.value)}
                      className="rounded-xl border border-line bg-ink-50 px-2.5 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[9px] font-black uppercase text-ink-500">
                    Próxima dosis
                    <input
                      type="date"
                      value={dewormingNextDue}
                      onChange={(e) => setDewormingNextDue(e.target.value)}
                      className="rounded-xl border border-line bg-ink-50 px-2.5 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Peso (kg)"
                    value={dewormingWeight}
                    onChange={(e) => setDewormingWeight(e.target.value)}
                    className="rounded-xl border border-line bg-ink-50 px-3 py-2 text-[11px] font-bold text-ink-800 outline-none focus:border-brand-500"
                  />
                  <input
                    placeholder="Notas (opcional)"
                    value={dewormingNotes}
                    onChange={(e) => setDewormingNotes(e.target.value)}
                    className="rounded-xl border border-line bg-ink-50 px-3 py-2 text-[11px] font-semibold text-ink-800 outline-none focus:border-brand-500"
                  />
                </div>
                <Button3D type="submit" variant="naranja" size="sm" disabled={saving} icon={saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}>
                  {saving ? 'Guardando...' : 'Guardar desparasitación'}
                </Button3D>
              </form>
            )}

            {carnet.dewormings.length === 0 ? (
              <p className="text-[11px] font-semibold text-ink-400 bg-ink-50 border border-dashed border-line rounded-2xl p-4 text-center">
                Sin desparasitaciones registradas.
              </p>
            ) : (
              carnet.dewormings.map(renderDeworming)
            )}
          </div>
        </div>
      )}
    </Card3D>
  );
}
