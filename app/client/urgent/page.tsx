'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button3D, Input3D } from '@/components/ui/client';
import { SkeletonCard } from '@/components/ui/client/Skeleton';
import { useToast } from '@/components/ui/client/Toast';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import { PetImage } from '@/components/ui/PetImage';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { hapticSuccess } from '@/lib/native/haptics';
import {
  URGENT_STATUS_LABELS,
  type PetRecord,
  type UrgentRequest,
} from '@/lib/operations/types';
import {
  ArrowLeft,
  Siren,
  Phone,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  Building2,
  MapPin,
  Dog,
} from 'lucide-react';

export default function ClientUrgentPage() {
  const toast = useToast();
  const { profile, branches } = useOperations();
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [requests, setRequests] = useState<UrgentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [petId, setPetId] = useState<string>('');
  const [branchId, setBranchId] = useState<string>('');
  const [symptoms, setSymptoms] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, reqs] = await Promise.all([
        api.fetchPets().catch(() => [] as PetRecord[]),
        api.fetchMyUrgentRequests().catch(() => [] as UrgentRequest[]),
      ]);
      setPets(p);
      setRequests(reqs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (profile?.phone && !phone) setPhone(profile.phone);
  }, [profile?.phone, phone]);

  useEffect(() => {
    if (pets.length > 0 && !petId) setPetId(pets[0].id);
  }, [pets, petId]);

  const handleSubmit = async () => {
    if (symptoms.trim().length < 5) {
      toast.error('Describe los síntomas de tu mascota');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.createUrgentRequest({
        petId: petId || null,
        branchId: branchId || null,
        symptoms: symptoms.trim(),
        phone: phone.trim() || null,
      });
      setSymptoms('');
      await load();
      await hapticSuccess();
      toast.success('Solicitud de urgencia enviada', 'Un veterinario te contactará lo antes posible.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (!window.confirm('¿Cancelar esta solicitud de urgencia?')) return;
    try {
      await api.cancelUrgentRequest(id);
      await load();
      toast.info('Solicitud cancelada');
    } catch (err) {
      toast.error('No se pudo cancelar', err instanceof Error ? err.message : undefined);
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
            href="/client/pets"
            className="w-10 h-10 rounded-full bg-white border border-line shadow-card flex items-center justify-center text-ink-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-rose-500">Atención inmediata</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight">Urgencia 24h</h1>
          </div>
        </div>

        <div className="rounded-3xl bg-rose-50 border border-rose-100 p-4 flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow">
            <Siren className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-black text-rose-800">¿Tu mascota necesita atención ahora?</p>
            <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
              Envía una solicitud y nuestro equipo veterinario se pondrá en contacto contigo de inmediato.
            </p>
          </div>
        </div>

        <div className="rappi-card p-4 flex flex-col gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-ink-400 mb-2">¿Para quién?</p>
            {pets.length === 0 ? (
              <p className="text-[11px] font-semibold text-ink-500">
                No tienes mascotas registradas. Puedes enviar la solicitud igualmente.
              </p>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {pets.map((pet) => {
                  const active = petId === pet.id;
                  return (
                    <button
                      key={pet.id}
                      type="button"
                      onClick={() => setPetId(pet.id)}
                      className={`shrink-0 w-24 rounded-2xl p-2 border-2 text-left transition ${
                        active ? 'bg-brand-50 border-brand-500' : 'bg-white border-line'
                      }`}
                    >
                      <PetImage
                        src={pet.photo_url}
                        alt={pet.name}
                        className="w-full aspect-square rounded-xl mb-1.5"
                      />
                      <p className="text-[11px] font-black text-ink-900 truncate">{pet.name}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {branches.length > 0 && (
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-ink-400 mb-2">
                Sucursal preferida (opcional)
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setBranchId('')}
                  className={`shrink-0 rounded-full border px-3 py-2 text-[10px] font-black ${
                    !branchId ? 'bg-ink-900 border-ink-900 text-white' : 'bg-white border-line text-ink-600'
                  }`}
                >
                  La más cercana
                </button>
                {branches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBranchId(b.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-black ${
                      branchId === b.id ? 'bg-ink-900 border-ink-900 text-white' : 'bg-white border-line text-ink-600'
                    }`}
                  >
                    <Building2 className="w-3 h-3" /> {b.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] font-bold text-ink-muted block mb-1.5">
              Describe los síntomas
            </label>
            <textarea
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              rows={4}
              placeholder="Ej. Mi perro no puede respirar bien, vomitó varias veces, está decaído..."
              className="w-full rounded-2xl border border-line bg-canvas p-3 text-xs font-semibold text-ink-800 outline-none focus:border-rose-400 focus:bg-white resize-none"
            />
          </div>

          <Input3D
            label="Teléfono de contacto"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Ej. 55 1234 5678"
            icon={<Phone className="w-4 h-4" />}
          />

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
            </div>
          )}

          <Button3D
            variant="rose"
            size="md"
            fullWidth
            disabled={submitting || symptoms.trim().length < 5}
            onClick={() => void handleSubmit()}
            icon={submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Siren className="w-4 h-4" />}
          >
            {submitting ? 'Enviando solicitud...' : 'Solicitar atención urgente'}
          </Button3D>
          <p className="text-[9.5px] font-semibold text-ink-400 text-center">
            Si es una emergencia con riesgo de vida, acude directamente a la sucursal más cercana.
          </p>
        </div>

        {requests.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-500" /> Mis solicitudes
            </h2>
            {requests.map((req) => {
              const pet = pets.find((p) => p.id === req.pet_id);
              const open = req.status === 'open' || req.status === 'contacted';
              return (
                <div key={req.id} className="rappi-card p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-ink-900 flex items-center gap-1.5">
                        <Dog className="w-3.5 h-3.5 text-rose-500" /> {pet?.name ?? 'Mascota'}
                      </p>
                      <p className="text-[10px] font-semibold text-ink-500 mt-0.5">{req.symptoms}</p>
                      <p className="text-[9px] font-bold text-ink-400 mt-1">
                        {api.formatDateTime(req.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[9px] font-black uppercase px-2 py-1 rounded-full border ${
                        req.status === 'resolved'
                          ? 'bg-mint-50 text-mint-700 border-mint-200'
                          : req.status === 'cancelled'
                          ? 'bg-ink-50 text-ink-500 border-line'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {URGENT_STATUS_LABELS[req.status]}
                    </span>
                  </div>
                  {req.status === 'open' || req.status === 'contacted' ? (
                    <button
                      type="button"
                      onClick={() => void handleCancel(req.id)}
                      className="self-start inline-flex items-center gap-1.5 text-[10px] font-black text-rose-600"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancelar solicitud
                    </button>
                  ) : req.status === 'resolved' ? (
                    <p className="text-[10px] font-black text-mint-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Atendida por nuestro equipo
                    </p>
                  ) : null}
                </div>
              );
            })}
          </section>
        )}
      </div>
    </PullToRefresh>
  );
}
