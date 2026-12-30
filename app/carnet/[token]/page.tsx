'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { PetImage } from '@/components/ui/PetImage';
import * as api from '@/lib/operations/api';
import type { SharedPetCarnet } from '@/lib/operations/types';
import {
  AlertCircle,
  Bug,
  Calendar,
  Loader2,
  PawPrint,
  ShieldCheck,
  Syringe,
  UserRound,
  Weight,
} from 'lucide-react';

export default function SharedCarnetPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [data, setData] = useState<SharedPetCarnet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .fetchSharedPetCarnet(token)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(result ? null : 'Este carnet no está disponible.');
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'No se pudo cargar el carnet.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-50">
        <div className="flex flex-col items-center gap-3 text-ink-500">
          <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
          <p className="text-xs font-black uppercase tracking-wider">Cargando carnet...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-ink-50 flex items-center justify-center p-6">
        <div className="rappi-card p-8 text-center max-w-sm">
          <AlertCircle className="w-10 h-10 mx-auto text-ink-300" />
          <p className="font-black text-ink-800 mt-3">{error || 'Carnet no disponible'}</p>
          <p className="text-xs font-semibold text-ink-500 mt-1">
            Solicita un enlace actualizado al dueño de la mascota.
          </p>
        </div>
      </div>
    );
  }

  const pet = data.pet;

  return (
    <div className="min-h-screen bg-ink-50 flex justify-center">
      <div className="w-full max-w-md bg-canvas min-h-screen flex flex-col shadow-2xl">
        <header className="bg-white sticky top-0 z-30 border-b border-line px-4 py-3 pt-safe flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-brand-500 text-white flex items-center justify-center shadow-brand shrink-0">
            <PawPrint className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-widest text-brand-500">Carnet digital Vet3D</p>
            <p className="text-sm font-black text-ink-900 truncate">{pet.name}</p>
          </div>
        </header>

        <main className="px-4 py-4 flex flex-col gap-4 pb-8">
          <div className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-400 text-white p-4 shadow-brand flex items-center gap-4">
            <PetImage
              src={pet.photo_url}
              alt={pet.name}
              className="w-20 h-20 rounded-2xl border-2 border-white/40 shrink-0"
              iconClassName="w-8 h-8 text-white"
              fallbackClassName="bg-white/20"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/75">Mascota</p>
              <h1 className="text-xl font-black leading-tight truncate">{pet.name}</h1>
              <p className="text-[11px] font-bold text-white/85 truncate">
                {api.speciesLabel(pet.species)}
                {pet.breed ? ` · ${pet.breed}` : ''}
                {pet.age ? ` · ${pet.age} año${pet.age === 1 ? '' : 's'}` : ''}
              </p>
              {pet.owner_first_name && (
                <p className="text-[10px] font-bold text-white/80 mt-1 flex items-center gap-1">
                  <UserRound className="w-3 h-3" /> Responsable: {pet.owner_first_name}
                </p>
              )}
            </div>
          </div>

          <div className="rappi-card p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-ink-50 rounded-2xl p-3">
                <p className="text-[9px] font-black uppercase tracking-wider text-ink-400 flex items-center gap-1">
                  <Weight className="w-3 h-3" /> Peso
                </p>
                <p className="text-sm font-black text-ink-900 mt-1">
                  {pet.weight != null ? `${Number(pet.weight).toFixed(1)} kg` : '—'}
                </p>
              </div>
              <div className="bg-ink-50 rounded-2xl p-3">
                <p className="text-[9px] font-black uppercase tracking-wider text-ink-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Nacimiento
                </p>
                <p className="text-sm font-black text-ink-900 mt-1">
                  {pet.birth_date ? api.formatDateShort(pet.birth_date) : '—'}
                </p>
              </div>
            </div>
            {pet.allergies && pet.allergies.length > 0 && (
              <div className="flex items-start gap-2 bg-rose-50 border border-rose-100 rounded-2xl p-3">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-black uppercase text-rose-600">Alergias</p>
                  <p className="text-[11px] font-bold text-rose-700">{pet.allergies.join(', ')}</p>
                </div>
              </div>
            )}
            {pet.medical_notes && (
              <div className="bg-ink-50 rounded-2xl p-3">
                <p className="text-[10px] font-black uppercase text-ink-400">Notas médicas</p>
                <p className="text-[11px] font-semibold text-ink-600 mt-0.5">{pet.medical_notes}</p>
              </div>
            )}
          </div>

          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
              <Syringe className="w-4 h-4 text-brand-500" /> Vacunas
            </h2>
            {data.vaccines.length === 0 ? (
              <div className="rappi-card p-5 text-center border-dashed">
                <Syringe className="w-7 h-7 mx-auto text-ink-300" />
                <p className="text-xs font-bold text-ink-500 mt-2">Sin vacunas registradas.</p>
              </div>
            ) : (
              data.vaccines.map((v) => (
                <div key={v.id} className="rappi-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-black text-xs text-ink-900">{v.name}</p>
                      <p className="text-[10px] font-bold text-ink-500 mt-0.5">
                        Aplicada {api.formatDateShort(v.applied_at)}
                        {v.vet_name ? ` · ${v.vet_name}` : ''}
                      </p>
                      {v.notes && <p className="text-[10px] font-semibold text-ink-500 mt-1">{v.notes}</p>}
                    </div>
                    {v.next_due_date && (
                      <span className="shrink-0 text-[9px] font-black uppercase px-2 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                        Próxima {api.formatDateShort(v.next_due_date)}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
              <Bug className="w-4 h-4 text-brand-500" /> Desparasitaciones
            </h2>
            {data.dewormings.length === 0 ? (
              <div className="rappi-card p-5 text-center border-dashed">
                <ShieldCheck className="w-7 h-7 mx-auto text-ink-300" />
                <p className="text-xs font-bold text-ink-500 mt-2">Sin desparasitaciones registradas.</p>
              </div>
            ) : (
              data.dewormings.map((d) => (
                <div key={d.id} className="rappi-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-black text-xs text-ink-900">{d.product_name}</p>
                      <p className="text-[10px] font-bold text-ink-500 mt-0.5">
                        Aplicada {api.formatDateShort(d.applied_at)}
                        {d.vet_name ? ` · ${d.vet_name}` : ''}
                      </p>
                      {d.notes && <p className="text-[10px] font-semibold text-ink-500 mt-1">{d.notes}</p>}
                    </div>
                    {d.next_due_date && (
                      <span className="shrink-0 text-[9px] font-black uppercase px-2 py-1 rounded-full bg-mint-50 text-mint-700 border border-mint-200">
                        Próxima {api.formatDateShort(d.next_due_date)}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>

          <p className="text-center text-[10px] font-bold text-ink-400">
            Carnet compartido por el cliente · Vet3D
          </p>
        </main>
      </div>
    </div>
  );
}
