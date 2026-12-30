'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { PetImage } from '@/components/ui/PetImage';
import PetCarnetPanel from '@/components/carnet/PetCarnetPanel';
import AddPetModal from '@/components/pets/AddPetModal';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
  type ConsultationRecord,
  type PetRecord,
  type PrescriptionRecord,
  type PromotionRecord,
} from '@/lib/operations/types';
import {
  Dog,
  CalendarPlus,
  Stethoscope,
  Scissors,
  MapPin,
  Clock,
  ChevronRight,
  Navigation,
  Pill,
  FileText,
  ShoppingBag,
  Loader2,
  Home,
  Building2,
  Sparkles,
  Plus,
  Search,
} from 'lucide-react';

export default function ClientPetsPage() {
  const { profile, feed, feedLoading, refreshFeed, refreshNotifications } = useOperations();
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [promotions, setPromotions] = useState<PromotionRecord[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddPet, setShowAddPet] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [p, c, pr, promo] = await Promise.all([
          api.fetchPets(),
          api.fetchConsultations(),
          api.fetchPrescriptions(),
          api.fetchPromotions(),
        ]);
        if (!active) return;
        setPets(p);
        setConsultations(c);
        setPrescriptions(pr);
        setPromotions(promo.filter((item) => item.is_active).slice(0, 2));
        setSelectedPetId((prev) => prev ?? p[0]?.id ?? null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudieron cargar tus datos.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const selectedPet = useMemo(
    () => pets.find((p) => p.id === selectedPetId) ?? pets[0] ?? null,
    [pets, selectedPetId]
  );

  const activeAppointments = useMemo(
    () => feed.filter((a) => ACTIVE_STATUSES.includes(a.status)),
    [feed]
  );

  const nextAppointment = activeAppointments[0] ?? null;

  const petConsultations = useMemo(
    () => (selectedPet ? consultations.filter((c) => c.pet_id === selectedPet.id) : []),
    [consultations, selectedPet]
  );

  const petPrescriptions = useMemo(
    () => (selectedPet ? prescriptions.filter((p) => p.pet_id === selectedPet.id) : []),
    [prescriptions, selectedPet]
  );

  const firstName = (profile?.full_name ?? '').split(' ')[0] || 'hola';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-ink-500">
        <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
        <p className="text-xs font-black uppercase tracking-wider">Cargando tu panel...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rappi-card text-center py-10 px-4">
        <p className="font-black text-rose-700">{error}</p>
        <Button3D variant="naranja" size="sm" className="mt-4" onClick={() => window.location.reload()}>
          Reintentar
        </Button3D>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Saludo estilo Rappi */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">
            Vet3D · domicilio y sucursal
          </p>
          <h1 className="text-2xl font-black text-ink-900 tracking-tight">Hola, {firstName} 👋</h1>
          <p className="text-xs text-ink-500 font-semibold mt-0.5">
            {pets.length > 0
              ? `${pets.length} mascota${pets.length > 1 ? 's' : ''} registrada${pets.length > 1 ? 's' : ''}`
              : 'Aún no tienes mascotas registradas'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddPet(true)}
          className="w-11 h-11 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-brand active:scale-95 transition shrink-0"
          title="Agregar mascota"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Buscador estilo Rappi */}
      <Link
        href="/client/request-service"
        className="flex items-center gap-3 rounded-2xl bg-white border border-line px-4 py-3.5 shadow-card text-ink-500"
      >
        <Search className="w-4 h-4 text-ink-400 shrink-0" />
        <span className="text-xs font-bold">
          ¿Qué necesita tu mascota hoy? <span className="text-ink-400 font-semibold">Consulta, vacuna, estética…</span>
        </span>
      </Link>

      {showAddPet && profile && (
        <AddPetModal
          open={showAddPet}
          ownerId={profile.id}
          onClose={() => setShowAddPet(false)}
          onCreated={(created) => {
            setPets((prev) => [created, ...prev]);
            setSelectedPetId(created.id);
            setShowAddPet(false);
          }}
        />
      )}

      {/* Tarjeta principal estilo pedido en curso */}
      {feedLoading ? (
        <div className="rounded-3xl bg-white border border-line p-5 flex items-center justify-center gap-2 text-ink-400 text-xs font-bold shadow-card">
          <Loader2 className="w-4 h-4 animate-spin" /> Cargando tus servicios...
        </div>
      ) : nextAppointment ? (
        <Link
          href={`/client/tracking/${nextAppointment.id}`}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-500 to-brand-400 p-4 text-white shadow-brand block"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur px-2.5 py-1 text-[9px] font-black uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {nextAppointment.location_type === 'home_visit' ? 'Visita a domicilio' : 'Cita en sucursal'}
            </span>
            <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-black uppercase text-brand-600">
              {APPOINTMENT_STATUS_LABELS[nextAppointment.status]}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <PetImage
              src={nextAppointment.pet_photo}
              alt={nextAppointment.pet_name ?? 'Mascota'}
              className="w-14 h-14 rounded-2xl border-2 border-white/40"
              iconClassName="w-6 h-6 text-white"
              fallbackClassName="bg-white/20"
            />
            <div className="min-w-0 flex-1">
              <p className="text-base font-black leading-tight truncate">
                {nextAppointment.pet_name ?? 'Mascota'} · {nextAppointment.service_summary ?? 'Servicio'}
              </p>
              <p className="text-[11px] font-bold text-white/85 flex items-center gap-1 mt-0.5">
                <Clock className="w-3 h-3 shrink-0" />
                {api.formatDateLong(nextAppointment.scheduled_date)} · {api.formatTime(nextAppointment.scheduled_start_time)}
              </p>
              <p className="text-[11px] font-bold text-white/85 flex items-center gap-1 mt-0.5 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                {nextAppointment.location_type === 'home_visit'
                  ? nextAppointment.address || 'Visita a domicilio'
                  : nextAppointment.branch_name || 'Sucursal'}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/15 backdrop-blur px-3 py-2.5">
            <span className="text-[11px] font-black">Sigue el recorrido en vivo</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-black">
              Ver seguimiento <ChevronRight className="w-4 h-4" />
            </span>
          </div>
        </Link>
      ) : (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-500 to-brand-400 p-4 text-white shadow-brand">
          <p className="text-[10px] font-black uppercase tracking-widest text-white/75">Tu veterinaria a un tap</p>
          <h2 className="text-xl font-black leading-tight mt-1">
            Agenda una consulta, vacuna o estética para tu mascota
          </h2>
          <p className="text-[11px] font-semibold text-white/85 mt-1">
            Te recogemos en casa o te esperamos en la sucursal más cercana.
          </p>
          <Link
            href="/client/request-service"
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-black text-brand-600 shadow-lg active:scale-95 transition"
          >
            <CalendarPlus className="w-4 h-4" /> Pedir cita
          </Link>
        </div>
      )}

      {/* Accesos rápidos estilo categorías Rappi */}
      {selectedPet && (
        <div className="grid grid-cols-3 gap-2.5">
          <Link
            href={`/client/request-service?petId=${selectedPet.id}&service=home_visit`}
            className="bg-white rounded-2xl border border-line p-3 flex flex-col items-center gap-2 text-center shadow-card hover:border-brand-200 transition"
          >
            <span className="w-10 h-10 rounded-full bg-brand-50 text-brand-500 flex items-center justify-center">
              <Home className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-black text-ink-800 leading-tight">Visita a domicilio</span>
          </Link>
          <Link
            href={`/client/request-service?petId=${selectedPet.id}&service=clinic`}
            className="bg-white rounded-2xl border border-line p-3 flex flex-col items-center gap-2 text-center shadow-card hover:border-brand-200 transition"
          >
            <span className="w-10 h-10 rounded-full bg-mint-50 text-mint-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-black text-ink-800 leading-tight">Cita en sucursal</span>
          </Link>
          <Link
            href={`/client/request-service?petId=${selectedPet.id}&service=grooming`}
            className="bg-white rounded-2xl border border-line p-3 flex flex-col items-center gap-2 text-center shadow-card hover:border-brand-200 transition"
          >
            <span className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Scissors className="w-5 h-5" />
            </span>
            <span className="text-[10px] font-black text-ink-800 leading-tight">Estética y baño</span>
          </Link>
        </div>
      )}

      {/* Mascotas */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-ink-900">Mis mascotas</h2>
          <button
            type="button"
            onClick={() => setShowAddPet(true)}
            className="text-[10px] font-black uppercase tracking-wide text-brand-500"
          >
            + Agregar
          </button>
        </div>

        {pets.length === 0 ? (
          <div className="rappi-card text-center py-8 px-4">
            <Dog className="w-10 h-10 mx-auto text-brand-300" />
            <p className="mt-3 font-black text-ink-800">Todavía no registras una mascota</p>
            <p className="text-xs text-ink-500 font-semibold mt-1">
              Agrega a tu primera mascota para poder agendar servicios.
            </p>
            <div className="mt-4 flex justify-center">
              <Button3D variant="naranja" size="sm" onClick={() => setShowAddPet(true)} icon={<Plus className="w-4 h-4" />}>
                Registrar mascota
              </Button3D>
            </div>
          </div>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {pets.map((pet) => {
              const isSelected = selectedPet?.id === pet.id;
              return (
                <button
                  key={pet.id}
                  onClick={() => setSelectedPetId(pet.id)}
                  className={`shrink-0 w-28 rounded-2xl p-2.5 border text-left transition-all ${
                    isSelected
                      ? 'bg-brand-50 border-brand-500 shadow-brand'
                      : 'bg-white border-line shadow-card'
                  }`}
                >
                  <PetImage
                    src={pet.photo_url}
                    alt={pet.name}
                    className="w-full aspect-square rounded-xl mb-2"
                    iconClassName={`w-9 h-9 ${isSelected ? 'text-brand-500' : 'text-ink-300'}`}
                    fallbackClassName={isSelected ? 'bg-brand-100' : 'bg-ink-50'}
                  />
                  <p className="font-black text-xs text-ink-900 truncate">{pet.name}</p>
                  <p className="text-[9px] font-bold text-ink-500 truncate">
                    {api.speciesLabel(pet.species)}
                  </p>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAddPet(true)}
              className="shrink-0 w-28 rounded-2xl p-3 border border-dashed border-brand-300 bg-brand-50/50 text-brand-600 flex flex-col items-center justify-center gap-2 min-h-[132px]"
            >
              <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                <Plus className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-black text-center leading-tight">Agregar mascota</span>
            </button>
          </div>
        )}
      </section>

      {/* Promociones */}
      {promotions.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-ink-900">Promociones para ti</h2>
            <span className="text-[10px] font-black uppercase tracking-wide text-brand-500">Ofertas</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {promotions.map((promo) => (
              <div
                key={promo.id}
                className="relative shrink-0 w-[260px] rounded-3xl overflow-hidden bg-ink-900 text-white min-h-[128px] shadow-card"
              >
                {promo.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={promo.image_url}
                    alt={promo.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-50"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900/90 via-ink-900/30 to-transparent" />
                <div className="relative z-10 p-4 flex flex-col gap-1 h-full justify-end min-h-[128px]">
                  {promo.discount_percentage ? (
                    <Badge3D variant="rappi" className="w-fit text-[10px] bg-brand-500 text-white border-0">
                      {promo.discount_percentage}% OFF
                    </Badge3D>
                  ) : null}
                  <p className="font-black text-base leading-tight">{promo.title}</p>
                  <p className="text-[10px] font-semibold text-white/80 line-clamp-2">{promo.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Citas activas */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-500" /> Citas activas
          </h2>
          <button
            onClick={() => void refreshFeed()}
            className="text-[10px] font-black uppercase tracking-wide text-brand-500"
          >
            Actualizar
          </button>
        </div>

        {feedLoading ? (
          <div className="rappi-card p-6 flex items-center justify-center gap-2 text-ink-400 text-xs font-bold">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando citas...
          </div>
        ) : activeAppointments.length === 0 ? (
          <div className="rappi-card text-center py-6 px-4 border-dashed">
            <Sparkles className="w-7 h-7 mx-auto text-brand-300" />
            <p className="text-sm font-black text-ink-700 mt-2">No tienes citas activas</p>
            <p className="text-[11px] text-ink-500 font-semibold">Agenda una consulta, vacuna o estética.</p>
            <Link href="/client/request-service" className="inline-block mt-3">
              <Button3D variant="naranja" size="sm" icon={<CalendarPlus className="w-4 h-4" />}>
                Pedir cita
              </Button3D>
            </Link>
          </div>
        ) : (
          activeAppointments.map((appt) => (
            <div key={appt.id} className="rappi-card p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <PetImage
                    src={appt.pet_photo}
                    alt={appt.pet_name ?? 'Mascota'}
                    className="w-11 h-11 rounded-2xl"
                    iconClassName="w-5 h-5"
                    fallbackClassName="bg-ink-50"
                  />
                  <div className="min-w-0">
                    <p className="font-black text-sm text-ink-900 truncate">
                      {appt.pet_name ?? 'Mascota'} · {appt.service_summary ?? 'Servicio'}
                    </p>
                    <p className="text-[11px] font-bold text-ink-500 flex items-center gap-1 mt-0.5">
                      <CalendarPlus className="w-3 h-3" />
                      {api.formatDateLong(appt.scheduled_date)} · {api.formatTime(appt.scheduled_start_time)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                    APPOINTMENT_STATUS_COLORS[appt.status]
                  }`}
                >
                  {APPOINTMENT_STATUS_LABELS[appt.status]}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] font-bold text-ink-500">
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0 text-brand-500" />
                  {appt.location_type === 'home_visit'
                    ? appt.address || 'Visita a domicilio'
                    : appt.branch_name || 'Sucursal'}
                </span>
                <span className="font-black text-ink-900 shrink-0">{api.formatMoney(appt.estimated_cost)}</span>
              </div>
              <div className="flex gap-2">
                <Link href={`/client/tracking/${appt.id}`} className="flex-1">
                  <Button3D variant="naranja" size="sm" fullWidth icon={<Navigation className="w-4 h-4" />}>
                    Ver seguimiento
                  </Button3D>
                </Link>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Chofer asignado */}
      {nextAppointment?.driver_name && (
        <div className="rounded-3xl bg-ink-900 text-white p-4 flex items-center justify-between gap-3 shadow-float">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-white/60">Chofer asignado</p>
            <p className="font-black text-sm truncate mt-0.5">{nextAppointment.driver_name}</p>
            <p className="text-[11px] font-bold text-white/70 truncate">
              {nextAppointment.driver_vehicle ?? 'Unidad móvil'}
              {nextAppointment.driver_plate ? ` · ${nextAppointment.driver_plate}` : ''}
            </p>
          </div>
          <Link href={`/client/tracking/${nextAppointment.id}`}>
            <Button3D variant="naranja" size="sm">Rastrear</Button3D>
          </Link>
        </div>
      )}

      {/* Carnet de salud */}
      {selectedPet && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand-500" /> Carnet de salud de {selectedPet.name}
          </h2>
          <PetCarnetPanel
            pet={selectedPet}
            ownerName={profile?.full_name ?? null}
            ownerPhone={profile?.phone ?? null}
            canEdit={false}
            onChanged={() => void refreshNotifications()}
          />
        </section>
      )}

      {/* Historial clínico */}
      {selectedPet && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-brand-500" /> Historial clínico de {selectedPet.name}
          </h2>

          {petPrescriptions.length > 0 && (
            <div className="rappi-card p-4">
              <p className="text-[10px] font-black uppercase tracking-wider text-mint-600 flex items-center gap-1.5 mb-2">
                <Pill className="w-3.5 h-3.5" /> Recetas vigentes
              </p>
              <div className="flex flex-col gap-2">
                {petPrescriptions.map((rx) => (
                  <div key={rx.id} className="bg-mint-50 rounded-2xl p-3 border border-mint-100">
                    <p className="font-black text-xs text-ink-900">{rx.medication_name}</p>
                    <p className="text-[11px] font-bold text-ink-600">{rx.dosage} · {rx.duration}</p>
                    {rx.instructions && (
                      <p className="text-[10px] font-semibold text-ink-500 mt-0.5">{rx.instructions}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {petConsultations.length === 0 ? (
            <div className="rappi-card p-5 text-center border-dashed">
              <Stethoscope className="w-7 h-7 mx-auto text-ink-300" />
              <p className="text-xs font-bold text-ink-500 mt-2">
                Aún no hay consultas registradas para {selectedPet.name}.
              </p>
            </div>
          ) : (
            petConsultations.map((c) => (
              <div key={c.id} className="rappi-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-black text-xs text-ink-900">{c.reason}</p>
                    <p className="text-[10px] font-bold text-ink-500 mt-0.5">
                      {api.formatDateTime(c.date)}
                      {c.vet_name ? ` · ${c.vet_name}` : ''}
                    </p>
                  </div>
                  <Badge3D variant="slate" className="text-[9px] shrink-0">{api.formatMoney(c.cost)}</Badge3D>
                </div>
                <p className="text-[11px] font-semibold text-ink-600 mt-2">
                  <span className="font-black text-ink-800">Diagnóstico:</span> {c.diagnosis}
                </p>
                {(c.weight || c.temperature) && (
                  <p className="text-[10px] font-bold text-ink-500 mt-1">
                    {c.weight ? `Peso ${c.weight} kg` : ''}
                    {c.weight && c.temperature ? ' · ' : ''}
                    {c.temperature ? `Temp ${c.temperature}°C` : ''}
                  </p>
                )}
                {c.notes && <p className="text-[10px] font-semibold text-ink-500 mt-1">{c.notes}</p>}
              </div>
            ))
          )}
        </section>
      )}

      {/* Tienda CTA */}
      <Link
        href="/client/shop"
        className="rounded-3xl bg-gradient-to-r from-ink-900 to-ink-800 text-white p-4 flex items-center justify-between shadow-float"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand-500 flex items-center justify-center shadow-brand">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <p className="font-black text-sm">Tienda Paws</p>
            <p className="text-[11px] font-semibold text-white/70">Alimentos, medicamentos y accesorios</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-white/60" />
      </Link>
    </div>
  );
}
