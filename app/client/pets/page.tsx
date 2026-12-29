'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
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
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-pawsBlue-500" />
        <p className="text-xs font-black uppercase tracking-wider">Cargando tu panel...</p>
      </div>
    );
  }

  if (error) {
    return (
      <Card3D interactive={false} className="bg-rose-50 border-2 border-rose-200 text-center py-10">
        <p className="font-black text-rose-700">{error}</p>
        <Button3D variant="outline" size="sm" className="mt-4" onClick={() => window.location.reload()}>
          Reintentar
        </Button3D>
      </Card3D>
    );
  }

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Greeting */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-black uppercase tracking-wider text-pawsBlue-500">Panel del cliente</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Hola, {firstName} 👋</h1>
          <p className="text-xs text-slate-500 font-semibold mt-0.5">
            {pets.length > 0
              ? `${pets.length} mascota${pets.length > 1 ? 's' : ''} registrada${pets.length > 1 ? 's' : ''}`
              : 'Aún no tienes mascotas registradas'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button3D
            variant="blue"
            size="sm"
            onClick={() => setShowAddPet(true)}
            icon={<Plus className="w-4 h-4" />}
          >
            Agregar mascota
          </Button3D>
          <Link
            href="/client/request-service"
            className="w-11 h-11 rounded-2xl bg-pawsBlue-500 text-white flex items-center justify-center shadow-btn-paws"
            title="Agendar cita"
          >
            <CalendarPlus className="w-5 h-5" />
          </Link>
        </div>
      </div>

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

      {/* Pets */}
      {pets.length === 0 ? (
        <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 text-center py-8">
          <Dog className="w-10 h-10 mx-auto text-pawsBlue-400" />
          <p className="mt-3 font-black text-slate-800">Todavía no registras una mascota</p>
          <p className="text-xs text-slate-500 font-semibold mt-1">
            Agrega a tu primera mascota para poder agendar servicios.
          </p>
          <div className="mt-4 flex justify-center">
            <Button3D
              variant="blue"
              size="sm"
              onClick={() => setShowAddPet(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              Registrar mascota
            </Button3D>
          </div>
        </Card3D>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {pets.map((pet) => {
            const isSelected = selectedPet?.id === pet.id;
            return (
              <button
                key={pet.id}
                onClick={() => setSelectedPetId(pet.id)}
                className={`w-full rounded-3xl p-3 border-2 text-left transition-all ${
                  isSelected
                    ? 'bg-pawsBlue-500 text-white border-pawsBlue-600 shadow-btn-paws'
                    : 'bg-white text-slate-800 border-slate-100 hover:border-pawsBlue-200'
                }`}
              >
                <PetImage
                  src={pet.photo_url}
                  alt={pet.name}
                  className="w-full aspect-square rounded-2xl mb-2.5"
                  iconClassName={`w-12 h-12 ${isSelected ? 'text-white' : 'text-pawsBlue-400'}`}
                  fallbackClassName={isSelected ? 'bg-white/20' : 'bg-pawsBlue-50'}
                />
                <p className="font-black text-sm truncate">{pet.name}</p>
                <p className={`text-[10px] font-bold truncate ${isSelected ? 'text-sky-100' : 'text-slate-500'}`}>
                  {api.speciesLabel(pet.species)}{pet.breed ? ` · ${pet.breed}` : ''}
                </p>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowAddPet(true)}
            className="w-full rounded-3xl p-3 border-2 border-dashed border-pawsBlue-300 bg-pawsBlue-50/50 text-pawsBlue-700 flex flex-col items-center justify-center gap-2 min-h-[150px] hover:bg-pawsBlue-50 transition-all"
          >
            <span className="w-11 h-11 rounded-2xl bg-white border border-pawsBlue-200 flex items-center justify-center shadow-sm">
              <Plus className="w-5 h-5" />
            </span>
            <span className="text-xs font-black">Agregar mascota</span>
          </button>
        </div>
      )}

      {/* Quick actions */}
      {selectedPet && (
        <div className="grid grid-cols-3 gap-2">
          <Link
            href={`/client/request-service?petId=${selectedPet.id}&service=home_visit`}
            className="bg-white rounded-2xl p-3 border-2 border-slate-100 flex flex-col items-center gap-1.5 text-center hover:border-pawsBlue-300 transition"
          >
            <Home className="w-5 h-5 text-pawsBlue-500" />
            <span className="text-[10px] font-black text-slate-700 leading-tight">Visita a domicilio</span>
          </Link>
          <Link
            href={`/client/request-service?petId=${selectedPet.id}&service=clinic`}
            className="bg-white rounded-2xl p-3 border-2 border-slate-100 flex flex-col items-center gap-1.5 text-center hover:border-pawsBlue-300 transition"
          >
            <Building2 className="w-5 h-5 text-emerald-500" />
            <span className="text-[10px] font-black text-slate-700 leading-tight">Cita en sucursal</span>
          </Link>
          <Link
            href={`/client/request-service?petId=${selectedPet.id}&service=grooming`}
            className="bg-white rounded-2xl p-3 border-2 border-slate-100 flex flex-col items-center gap-1.5 text-center hover:border-pawsBlue-300 transition"
          >
            <Scissors className="w-5 h-5 text-amber-500" />
            <span className="text-[10px] font-black text-slate-700 leading-tight">Estética y baño</span>
          </Link>
        </div>
      )}

      {/* Active appointments */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-pawsBlue-500" /> Citas activas
          </h2>
          <button
            onClick={() => void refreshFeed()}
            className="text-[10px] font-black uppercase text-pawsBlue-500 hover:underline"
          >
            Actualizar
          </button>
        </div>

        {feedLoading ? (
          <div className="bg-white rounded-3xl p-6 flex items-center justify-center gap-2 text-slate-400 text-xs font-bold">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando citas...
          </div>
        ) : activeAppointments.length === 0 ? (
          <Card3D interactive={false} className="bg-white border-2 border-dashed border-pawsBlue-100 text-center py-6">
            <Sparkles className="w-7 h-7 mx-auto text-pawsBlue-400" />
            <p className="text-sm font-black text-slate-700 mt-2">No tienes citas activas</p>
            <p className="text-[11px] text-slate-500 font-semibold">Agenda una consulta, vacuna o estética.</p>
            <Link href="/client/request-service" className="inline-block mt-3">
              <Button3D variant="blue" size="sm" icon={<CalendarPlus className="w-4 h-4" />}>
                Pedir cita
              </Button3D>
            </Link>
          </Card3D>
        ) : (
          activeAppointments.map((appt) => (
            <Card3D
              key={appt.id}
              interactive={false}
              className="bg-white border-2 border-pawsBlue-100 p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <PetImage
                    src={appt.pet_photo}
                    alt={appt.pet_name ?? 'Mascota'}
                    className="w-11 h-11 rounded-2xl"
                    iconClassName="w-5 h-5"
                  />
                  <div className="min-w-0">
                    <p className="font-black text-sm text-slate-900 truncate">
                      {appt.pet_name ?? 'Mascota'} · {appt.service_summary ?? 'Servicio'}
                    </p>
                    <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mt-0.5">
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
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span className="flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {appt.location_type === 'home_visit'
                    ? appt.address || 'Visita a domicilio'
                    : appt.branch_name || 'Sucursal'}
                </span>
                <span className="font-black text-slate-800 shrink-0">{api.formatMoney(appt.estimated_cost)}</span>
              </div>
              <div className="flex gap-2">
                <Link href={`/client/tracking/${appt.id}`} className="flex-1">
                  <Button3D variant="blue" size="sm" fullWidth icon={<Navigation className="w-4 h-4" />}>
                    Ver seguimiento
                  </Button3D>
                </Link>
              </div>
            </Card3D>
          ))
        )}
      </section>

      {/* Next visit summary */}
      {nextAppointment?.driver_name && (
        <Card3D interactive={false} className="bg-gradient-to-r from-pawsBlue-600 to-skyCyan-500 text-white border-0 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-sky-100">Chofer asignado</p>
          <div className="flex items-center justify-between mt-2">
            <div>
              <p className="font-black text-sm">{nextAppointment.driver_name}</p>
              <p className="text-[11px] font-bold text-sky-100">
                {nextAppointment.driver_vehicle ?? 'Unidad móvil'}{nextAppointment.driver_plate ? ` · ${nextAppointment.driver_plate}` : ''}
              </p>
            </div>
            <Link href={`/client/tracking/${nextAppointment.id}`}>
              <Button3D variant="outline" size="sm">Rastrear</Button3D>
            </Link>
          </div>
        </Card3D>
      )}

      {/* Promotions */}
      {promotions.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-black text-slate-900">Promociones para ti</h2>
          <div className="flex flex-col gap-2.5">
            {promotions.map((promo) => (
              <div key={promo.id} className="relative rounded-3xl overflow-hidden bg-slate-900 text-white min-h-[110px]">
                {promo.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={promo.image_url} alt={promo.title} className="absolute inset-0 w-full h-full object-cover opacity-45" />
                )}
                <div className="relative z-10 p-4 flex flex-col gap-1">
                  {promo.discount_percentage ? (
                    <Badge3D variant="amber" className="w-fit text-[10px]">{promo.discount_percentage}% OFF</Badge3D>
                  ) : null}
                  <p className="font-black text-base leading-tight">{promo.title}</p>
                  <p className="text-[11px] font-semibold text-slate-200 line-clamp-2">{promo.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Health carnet of selected pet */}
      {selectedPet && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-pawsBlue-500" /> Carnet de salud de {selectedPet.name}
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

      {/* Clinical history of selected pet */}
      {selectedPet && (
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-pawsBlue-500" /> Historial clínico de {selectedPet.name}
          </h2>

          {petPrescriptions.length > 0 && (
            <Card3D interactive={false} className="bg-white border-2 border-emerald-100 p-4">
              <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600 flex items-center gap-1.5 mb-2">
                <Pill className="w-3.5 h-3.5" /> Recetas vigentes
              </p>
              <div className="flex flex-col gap-2">
                {petPrescriptions.map((rx) => (
                  <div key={rx.id} className="bg-emerald-50/60 rounded-2xl p-3 border border-emerald-100">
                    <p className="font-black text-xs text-slate-900">{rx.medication_name}</p>
                    <p className="text-[11px] font-bold text-slate-600">{rx.dosage} · {rx.duration}</p>
                    {rx.instructions && <p className="text-[10px] font-semibold text-slate-500 mt-0.5">{rx.instructions}</p>}
                  </div>
                ))}
              </div>
            </Card3D>
          )}

          {petConsultations.length === 0 ? (
            <div className="bg-white rounded-3xl p-5 text-center border-2 border-dashed border-slate-100">
              <Stethoscope className="w-7 h-7 mx-auto text-slate-300" />
              <p className="text-xs font-bold text-slate-500 mt-2">Aún no hay consultas registradas para {selectedPet.name}.</p>
            </div>
          ) : (
            petConsultations.map((c) => (
              <Card3D key={c.id} interactive={false} className="bg-white border-2 border-slate-100 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-black text-xs text-slate-900">{c.reason}</p>
                    <p className="text-[10px] font-bold text-slate-500 mt-0.5">
                      {api.formatDateTime(c.date)}{c.vet_name ? ` · ${c.vet_name}` : ''}
                    </p>
                  </div>
                  <Badge3D variant="slate" className="text-[9px] shrink-0">{api.formatMoney(c.cost)}</Badge3D>
                </div>
                <p className="text-[11px] font-semibold text-slate-600 mt-2">
                  <span className="font-black text-slate-800">Diagnóstico:</span> {c.diagnosis}
                </p>
                {(c.weight || c.temperature) && (
                  <p className="text-[10px] font-bold text-slate-500 mt-1">
                    {c.weight ? `Peso ${c.weight} kg` : ''}{c.weight && c.temperature ? ' · ' : ''}{c.temperature ? `Temp ${c.temperature}°C` : ''}
                  </p>
                )}
                {c.notes && <p className="text-[10px] font-semibold text-slate-500 mt-1">{c.notes}</p>}
              </Card3D>
            ))
          )}
        </section>
      )}

      {/* Shop CTA */}
      <Link href="/client/shop" className="bg-slate-900 text-white rounded-3xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <p className="font-black text-sm">Tienda Paws</p>
            <p className="text-[11px] font-semibold text-slate-300">Alimentos, medicamentos y accesorios</p>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-300" />
      </Link>
    </div>
  );
}
