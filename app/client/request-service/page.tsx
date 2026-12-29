'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { PetImage } from '@/components/ui/PetImage';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  calculateHomeVisit,
  drivingDistanceKm,
  estimatedDrivingKm,
  HOME_VISIT_TAX_RATE,
  roundMoney,
  type HomeVisitDistanceSource,
} from '@/lib/operations/homeVisit';
import type { PetRecord } from '@/lib/operations/types';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Dog,
  Home,
  Loader2,
  MapPin,
  Navigation,
  Stethoscope,
  UserCircle,
  Banknote,
  CreditCard,
  Wallet,
  AlertCircle,
} from 'lucide-react';

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function todayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function RequestServiceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, branches, services, staff, catalogLoading, createNewAppointment } = useOperations();

  const [step, setStep] = useState(1);
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [loadingPets, setLoadingPets] = useState(true);

  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [locationType, setLocationType] = useState<'home_visit' | 'clinic'>(() => {
    const svc = searchParams.get('service');
    return svc === 'home_visit' ? 'home_visit' : 'clinic';
  });
  const [branchId, setBranchId] = useState<string>('');
  const [addressInfo, setAddressInfo] = useState<DireccionCompleta>(() => ({
    formatted_address: '',
  }));
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);
  const [selectedVetId, setSelectedVetId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'online'>('cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [homeDistance, setHomeDistance] = useState<{
    km: number | null;
    source: HomeVisitDistanceSource | null;
    loading: boolean;
  }>({ km: null, source: null, loading: false });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await api.fetchPets();
        if (!active) return;
        setPets(p);
        const fromUrl = searchParams.get('petId');
        if (fromUrl && p.some((pet) => pet.id === fromUrl)) {
          setSelectedPetId(fromUrl);
          setStep(2);
        } else if (p.length === 1) {
          setSelectedPetId(p[0].id);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudieron cargar tus mascotas.');
      } finally {
        if (active) setLoadingPets(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    if (branches.length > 0 && !branchId) setBranchId(branches[0].id);
  }, [branches, branchId]);

  useEffect(() => {
    if (profile?.address && !addressInfo.formatted_address) {
      setAddressInfo({
        formatted_address: profile.address,
        lat: profile.lat ?? undefined,
        lng: profile.lng ?? undefined,
      });
    }
  }, [profile, addressInfo.formatted_address]);

  const selectedPet = pets.find((p) => p.id === selectedPetId) ?? null;
  const selectedBranch = branches.find((b) => b.id === branchId) ?? null;
  const vets = staff.filter((s) => s.role === 'vet');
  const selectedVet = vets.find((v) => v.id === selectedVetId) ?? null;

  const chosenServices = useMemo(
    () => services.filter((s) => selectedServices.includes(s.id)),
    [services, selectedServices]
  );

  const subtotalServices = chosenServices.reduce((sum, s) => sum + Number(s.base_price), 0);
  const taxServices = chosenServices.reduce(
    (sum, s) => sum + (s.has_tax ? Number(s.base_price) * (Number(s.tax_rate) / 100) : 0),
    0
  );
  // Distancia real de manejo (OSRM) con respaldo en línea recta + 30%, igual que BOXEE.
  useEffect(() => {
    if (locationType !== 'home_visit' || !selectedBranch) {
      setHomeDistance({ km: null, source: null, loading: false });
      return;
    }
    if (selectedBranch.home_visit_mode !== 'distance') {
      setHomeDistance({ km: null, source: null, loading: false });
      return;
    }
    const origin = { lat: selectedBranch.lat, lng: selectedBranch.lng };
    const destination = { lat: addressInfo.lat, lng: addressInfo.lng };
    const estimate = estimatedDrivingKm(origin, destination);
    if (estimate === null) {
      setHomeDistance({ km: null, source: null, loading: false });
      return;
    }
    let active = true;
    setHomeDistance({ km: estimate, source: 'estimate', loading: true });
    drivingDistanceKm(origin, destination).then((result) => {
      if (!active) return;
      setHomeDistance({ km: result.km, source: result.source, loading: false });
    });
    return () => {
      active = false;
    };
  }, [
    locationType,
    selectedBranch?.id,
    selectedBranch?.lat,
    selectedBranch?.lng,
    selectedBranch?.home_visit_mode,
    addressInfo.lat,
    addressInfo.lng,
  ]);

  // Tarifa de domicilio configurada por la clínica (fija o por distancia tipo BOXEE).
  const homeVisit = useMemo(
    () => calculateHomeVisit(selectedBranch, homeDistance.km),
    [selectedBranch, homeDistance.km]
  );
  const homeFee = locationType === 'home_visit' ? homeVisit.fee : 0;
  const rawHomeFeeTax = locationType === 'home_visit' ? homeFee * HOME_VISIT_TAX_RATE : 0;
  const homeFeeTax = roundMoney(rawHomeFeeTax);
  const totalTax = roundMoney(taxServices + rawHomeFeeTax);
  const totalEstimated = roundMoney(subtotalServices + homeFee + taxServices + rawHomeFeeTax);
  const totalDuration = chosenServices.reduce((sum, s) => sum + (s.duration_minutes || 30), 0) || 30;
  const selectedBranchHasHomeRates = homeVisit.hasRate;

  const toggleService = (id: string) => {
    setSelectedServices((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Horarios disponibles reales según sucursal, fecha, duración, veterinario y citas existentes
  useEffect(() => {
    if (step !== 4 || !branchId || !selectedDate) {
      setAvailableSlots([]);
      setSlotsLoading(false);
      setSlotsError(null);
      return;
    }
    let active = true;
    setSlotsLoading(true);
    setSlotsError(null);
    api
      .fetchAvailableSlots({
        branchId,
        date: selectedDate,
        durationMinutes: totalDuration,
        staffId: selectedVetId || null,
        locationType,
      })
      .then((list) => {
        if (!active) return;
        setAvailableSlots(list);
        setSelectedTime((prev) => (prev && list.includes(prev) ? prev : list[0] ?? ''));
      })
      .catch((err) => {
        if (!active) return;
        setAvailableSlots([]);
        setSelectedTime('');
        setSlotsError(err instanceof Error ? err.message : 'No se pudieron consultar los horarios disponibles.');
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [step, branchId, selectedDate, totalDuration, selectedVetId, locationType, slotsVersion]);

  const canContinue = (() => {
    if (step === 1) return Boolean(selectedPetId);
    if (step === 2) {
      if (!branchId) return false;
      if (locationType === 'home_visit') {
        return Boolean(
          addressInfo.formatted_address &&
            typeof addressInfo.lat === 'number' &&
            typeof addressInfo.lng === 'number'
        );
      }
      return true;
    }
    if (step === 3) return selectedServices.length > 0;
    if (step === 4) return Boolean(selectedDate && selectedTime && !slotsLoading);
    return false;
  })();

  const handleSubmit = async () => {
    if (!selectedPetId || !branchId || selectedServices.length === 0 || !selectedTime) return;
    setSubmitting(true);
    setError(null);
    try {
      const appointmentId = await createNewAppointment({
        petId: selectedPetId,
        branchId,
        serviceIds: selectedServices,
        locationType,
        address:
          locationType === 'home_visit'
            ? addressInfo.formatted_address ?? profile?.address ?? null
            : selectedBranch?.address ?? null,
        lat: locationType === 'home_visit' ? addressInfo.lat ?? null : selectedBranch?.lat ?? null,
        lng: locationType === 'home_visit' ? addressInfo.lng ?? null : selectedBranch?.lng ?? null,
        distanceKm: locationType === 'home_visit' ? homeVisit.distanceKm : null,
        scheduledDate: selectedDate,
        startTime: `${selectedTime}:00`,
        endTime: `${addMinutesToTime(selectedTime, totalDuration)}:00`,
        notes: notes.trim() || null,
        paymentMethod,
        assignedStaffId: selectedVetId || null,
      });
      router.push(`/client/tracking/${appointmentId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cita. Intenta de nuevo.');
      setSlotsVersion((v) => v + 1);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPets || catalogLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-pawsBlue-500" />
        <p className="text-xs font-black uppercase tracking-wider">Cargando catálogo...</p>
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 text-center py-10">
        <Dog className="w-10 h-10 mx-auto text-pawsBlue-400" />
        <p className="mt-3 font-black text-slate-800">Primero registra a tu mascota</p>
        <Link href="/onboarding" className="inline-block mt-4">
          <Button3D variant="blue" size="sm">Registrar mascota</Button3D>
        </Link>
      </Card3D>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/client/pets" className="w-9 h-9 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-slate-600">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Nueva cita</p>
          <h1 className="text-xl font-black text-slate-900 leading-tight">
            {step === 1 && '¿Para quién es la cita?'}
            {step === 2 && 'Modalidad y ubicación'}
            {step === 3 && 'Elige los servicios'}
            {step === 4 && 'Fecha, hora y pago'}
          </h1>
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className={`h-1.5 flex-1 rounded-full transition-all ${n <= step ? 'bg-pawsBlue-500' : 'bg-slate-200'}`}
          />
        ))}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {/* Step 1: Pet */}
      {step === 1 && (
        <div className="flex flex-col gap-2.5">
          {pets.map((pet) => (
            <button
              key={pet.id}
              onClick={() => setSelectedPetId(pet.id)}
              className={`flex items-center gap-3 p-3 rounded-3xl border-2 text-left transition-all ${
                selectedPetId === pet.id ? 'bg-pawsBlue-50 border-pawsBlue-500' : 'bg-white border-slate-100'
              }`}
            >
              <PetImage
                src={pet.photo_url}
                alt={pet.name}
                className="w-14 h-14 rounded-2xl"
                iconClassName="w-6 h-6 text-pawsBlue-500"
                fallbackClassName="bg-pawsBlue-100"
              />
              <div className="flex-1 min-w-0">
                <p className="font-black text-sm text-slate-900">{pet.name}</p>
                <p className="text-[11px] font-bold text-slate-500">
                  {api.speciesLabel(pet.species)}{pet.breed ? ` · ${pet.breed}` : ''}
                </p>
              </div>
              {selectedPetId === pet.id && <CheckCircle2 className="w-5 h-5 text-pawsBlue-500" />}
            </button>
          ))}
        </div>
      )}

      {/* Step 2: Modality */}
      {step === 2 && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setLocationType('clinic')}
              className={`p-4 rounded-3xl border-2 flex flex-col items-center gap-2 text-center transition-all ${
                locationType === 'clinic' ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'bg-white border-slate-100 text-slate-600'
              }`}
            >
              <Building2 className="w-6 h-6" />
              <span className="text-xs font-black">En sucursal</span>
            </button>
            <button
              onClick={() => setLocationType('home_visit')}
              className={`p-4 rounded-3xl border-2 flex flex-col items-center gap-2 text-center transition-all ${
                locationType === 'home_visit' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-white border-slate-100 text-slate-600'
              }`}
            >
              <Home className="w-6 h-6" />
              <span className="text-xs font-black">A domicilio</span>
            </button>
          </div>

          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" /> Sucursal
            </p>
            <div className="flex flex-col gap-2">
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setBranchId(b.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition-all ${
                    branchId === b.id ? 'bg-pawsBlue-50 border-pawsBlue-500' : 'bg-white border-slate-100'
                  }`}
                >
                  <p className="font-black text-xs text-slate-900">{b.name}</p>
                  <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" /> {b.address}
                  </p>
                  <p className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3 shrink-0" /> Horario {api.branchHoursLabel(b)} · {b.working_days?.length ?? 0} día(s) por semana
                  </p>
                </button>
              ))}
            </div>
          </div>

          {locationType === 'home_visit' && (
            <div className="bg-white rounded-3xl p-3 border-2 border-slate-100">
              <BuscadorDireccionMaps
                valor={addressInfo}
                onChange={setAddressInfo}
                centroInicial={
                  selectedBranch?.lat && selectedBranch?.lng
                    ? { lat: selectedBranch.lat, lng: selectedBranch.lng }
                    : { lat: 19.3824, lng: -99.1762 }
                }
                label="Dirección donde recogeremos a tu mascota"
                alturaMapa={220}
              />
              {locationType === 'home_visit' && (
                <p className="text-[10px] font-bold text-slate-500 mt-2 flex items-center gap-1">
                  <Navigation className="w-3 h-3" /> Busca tu dirección o toca el mapa para fijar el pin exacto.
                </p>
              )}
              {locationType === 'home_visit' && selectedBranch && (
                <div className="mt-3 bg-pawsBlue-50 border border-pawsBlue-100 rounded-2xl p-3 text-[10px] font-bold text-slate-600 flex flex-col gap-1">
                  {!selectedBranchHasHomeRates ? (
                    <span>Esta sucursal no tiene cargo por visita a domicilio configurado.</span>
                  ) : homeVisit.mode === 'fixed' ? (
                    <>
                      <span className="flex justify-between gap-2">
                        <span>Precio fijo por visita</span>
                        <span className="text-slate-900">{api.formatMoney(homeVisit.fee)}</span>
                      </span>
                      <span className="flex justify-between gap-2 pt-1 border-t border-pawsBlue-100 text-xs">
                        <span>Cargo por domicilio + IVA</span>
                        <span className="text-pawsBlue-700 font-black">
                          {api.formatMoney(homeFee + homeFeeTax)}
                        </span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="flex justify-between gap-2">
                        <span>Precio base (incluye {homeVisit.kmIncluded} km)</span>
                        <span className="text-slate-900">{api.formatMoney(homeVisit.baseFee)}</span>
                      </span>
                      {homeDistance.km !== null && (
                        <span className="flex justify-between gap-2">
                          <span>
                            Distancia {homeDistance.source === 'osrm' ? 'en ruta' : 'estimada'}
                            {homeDistance.loading ? '…' : ''}
                          </span>
                          <span className="text-slate-900">{homeDistance.km.toFixed(2)} km</span>
                        </span>
                      )}
                      {homeVisit.extraKm > 0 && (
                        <span className="flex justify-between gap-2">
                          <span>
                            {homeVisit.extraKm} km extra × {api.formatMoney(homeVisit.perExtraKm)}
                          </span>
                          <span className="text-slate-900">
                            {api.formatMoney(homeVisit.extraKm * homeVisit.perExtraKm)}
                          </span>
                        </span>
                      )}
                      {homeVisit.capped && homeVisit.cap > 0 && (
                        <span className="flex justify-between gap-2 text-emerald-700">
                          <span>Tope máximo aplicado</span>
                          <span>{api.formatMoney(homeVisit.cap)}</span>
                        </span>
                      )}
                      <span className="flex justify-between gap-2 pt-1 border-t border-pawsBlue-100 text-xs">
                        <span>Cargo por domicilio + IVA</span>
                        <span className="text-pawsBlue-700 font-black">
                          {api.formatMoney(homeFee + homeFeeTax)}
                        </span>
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Step 3: Services */}
      {step === 3 && (
        <div className="flex flex-col gap-2.5">
          {services.length === 0 && (
            <Card3D interactive={false} className="bg-white border-2 border-dashed border-pawsBlue-200 text-center py-8">
              <AlertCircle className="w-8 h-8 mx-auto text-pawsBlue-300" />
              <p className="mt-2 font-black text-sm text-slate-800">La clínica aún no ha publicado servicios</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">
                Pide al personal de la veterinaria que configure el catálogo y sus precios en “Servicios y precios”.
              </p>
            </Card3D>
          )}
          {services.map((svc) => {
            const selected = selectedServices.includes(svc.id);
            return (
              <button
                key={svc.id}
                onClick={() => toggleService(svc.id)}
                className={`flex items-center gap-3 p-3.5 rounded-3xl border-2 text-left transition-all ${
                  selected ? 'bg-pawsBlue-50 border-pawsBlue-500' : 'bg-white border-slate-100'
                }`}
              >
                <div className="w-11 h-11 rounded-2xl bg-slate-50 flex items-center justify-center text-xl shrink-0">
                  {svc.icon || '🐾'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-sm text-slate-900">{svc.title}</p>
                  <p className="text-[10px] font-semibold text-slate-500 line-clamp-2">{svc.description}</p>
                  <p className="text-[10px] font-black text-pawsBlue-600 mt-1">
                    {api.formatMoney(svc.base_price)} · {svc.duration_minutes} min
                  </p>
                </div>
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${selected ? 'bg-pawsBlue-500 border-pawsBlue-500' : 'border-slate-300'}`}>
                  {selected && <CheckCircle2 className="w-4 h-4 text-white" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Step 4: Date, time, vet, payment */}
      {step === 4 && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1.5">
              <Calendar className="w-3.5 h-3.5" /> Fecha
            </label>
            <input
              type="date"
              min={todayISO()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-3 text-xs font-black text-slate-800 outline-none focus:border-pawsBlue-400"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Horarios disponibles
              </label>
              {selectedBranch && (
                <span className="text-[9px] font-black text-emerald-600">
                  {api.branchHoursLabel(selectedBranch)} · duración {totalDuration} min
                </span>
              )}
            </div>

            {slotsLoading ? (
              <div className="flex items-center justify-center gap-2 bg-white border-2 border-slate-100 rounded-2xl py-5 text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-[10px] font-black uppercase">Buscando horarios libres...</span>
              </div>
            ) : slotsError ? (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-[11px] font-bold">
                {slotsError}
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-3 text-[11px] font-bold">
                No hay horarios disponibles para esta fecha{selectedVet ? ` con ${selectedVet.full_name}` : ''}. Prueba otro día, sucursal u otro veterinario.
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {availableSlots.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTime(t)}
                    className={`py-2.5 rounded-2xl border-2 text-[11px] font-black transition ${
                      selectedTime === t
                        ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white shadow-btn-paws'
                        : 'bg-white border-slate-100 text-slate-700 hover:border-pawsBlue-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            {selectedTime && !slotsLoading && (
              <p className="text-[10px] font-bold text-slate-500 mt-1.5">
                Horario elegido: <span className="text-pawsBlue-600">{selectedTime} a {addMinutesToTime(selectedTime, totalDuration)} h</span>
              </p>
            )}
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
              <Stethoscope className="w-3.5 h-3.5" /> Médico veterinario (opcional)
            </p>
            {vets.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 text-[11px] font-bold text-slate-500 flex items-center gap-2">
                <UserCircle className="w-4 h-4" /> La clínica asignará al veterinario disponible.
              </div>
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  onClick={() => setSelectedVetId('')}
                  className={`shrink-0 px-3 py-2.5 rounded-2xl border-2 text-[11px] font-black transition ${
                    selectedVetId === '' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-white border-slate-100 text-slate-600'
                  }`}
                >
                  Cualquiera disponible
                </button>
                {vets.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVetId(v.id)}
                    className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-2xl border-2 transition ${
                      selectedVetId === v.id ? 'bg-pawsBlue-50 border-pawsBlue-500' : 'bg-white border-slate-100'
                    }`}
                  >
                    {v.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={v.avatar_url} alt={v.full_name} className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-pawsBlue-100 flex items-center justify-center">
                        <Stethoscope className="w-3.5 h-3.5 text-pawsBlue-500" />
                      </div>
                    )}
                    <div className="text-left">
                      <p className="text-[11px] font-black text-slate-800">{v.full_name}</p>
                      <p className="text-[9px] font-bold text-slate-400">{api.roleLabel(v.role)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">
              Notas para el equipo (opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Ej. Mi mascota es nerviosa, tiene alergia a..., etc."
              className="w-full rounded-2xl border-2 border-slate-100 bg-white p-3 text-xs font-semibold text-slate-800 outline-none focus:border-pawsBlue-400 resize-none"
            />
          </div>

          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-2">
              <Wallet className="w-3.5 h-3.5" /> Método de pago
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'cash', label: 'Efectivo', icon: Banknote },
                { id: 'card', label: 'Tarjeta', icon: CreditCard },
                { id: 'online', label: 'En línea', icon: Wallet },
              ] as const).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setPaymentMethod(id)}
                  className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 text-[10px] font-black transition ${
                    paymentMethod === id ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'bg-white border-slate-100 text-slate-500'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Summary */}
      <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-4">
        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Resumen de tu cita</p>
        <div className="flex flex-col gap-1.5 text-[11px] font-bold text-slate-600">
          {selectedPet && (
            <div className="flex justify-between gap-2">
              <span>Mascota</span>
              <span className="text-slate-900 font-black">{selectedPet.name}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span>Modalidad</span>
            <span className="text-slate-900 font-black">
              {locationType === 'home_visit' ? 'Visita a domicilio' : 'En sucursal'}
            </span>
          </div>
          {selectedBranch && (
            <div className="flex justify-between gap-2">
              <span>Sucursal</span>
              <span className="text-slate-900 font-black text-right">{selectedBranch.name}</span>
            </div>
          )}
          {chosenServices.length > 0 && (
            <div className="flex flex-col gap-1 pt-1 border-t border-slate-100">
              {chosenServices.map((s) => (
                <div key={s.id} className="flex justify-between gap-2">
                  <span>{s.title}</span>
                  <span className="text-slate-900">{api.formatMoney(s.base_price)}</span>
                </div>
              ))}
            </div>
          )}
          {locationType === 'home_visit' && (
            <div className="flex flex-col gap-1 pt-1 border-t border-slate-100">
              {homeVisit.mode === 'distance' && homeVisit.distanceKm !== null && (
                <div className="flex justify-between gap-2">
                  <span>
                    Distancia {homeDistance.source === 'osrm' ? 'en ruta' : 'estimada'}
                  </span>
                  <span className="text-slate-900">{homeVisit.distanceKm.toFixed(2)} km</span>
                </div>
              )}
              {homeVisit.mode === 'distance' && homeVisit.extraKm > 0 && (
                <div className="flex justify-between gap-2">
                  <span>
                    {homeVisit.extraKm} km extra × {api.formatMoney(homeVisit.perExtraKm)}
                  </span>
                  <span className="text-slate-900">
                    {api.formatMoney(homeVisit.extraKm * homeVisit.perExtraKm)}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span>
                  Visita a domicilio{homeVisit.mode === 'fixed' ? ' (precio fijo)' : ' (base + km extra)'}
                </span>
                <span className="text-slate-900">{api.formatMoney(homeFee)}</span>
              </div>
              {homeFeeTax > 0 && (
                <div className="flex justify-between gap-2">
                  <span>IVA visita a domicilio</span>
                  <span className="text-slate-900">{api.formatMoney(homeFeeTax)}</span>
                </div>
              )}
            </div>
          )}
          {selectedVet && (
            <div className="flex justify-between gap-2">
              <span>Veterinario</span>
              <span className="text-slate-900 font-black">{selectedVet.full_name}</span>
            </div>
          )}
          {selectedDate && selectedTime && (
            <div className="flex justify-between gap-2">
              <span>Fecha y hora</span>
              <span className="text-slate-900 font-black text-right">
                {api.formatDateShort(selectedDate)} · {selectedTime} h
              </span>
            </div>
          )}
          {chosenServices.length > 0 && (
            <>
              <div className="flex justify-between gap-2 pt-1 border-t border-slate-100">
                <span>IVA total</span>
                <span className="text-slate-900">{api.formatMoney(totalTax)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Total estimado (IVA incluido)</span>
                <span className="text-pawsBlue-600 font-black text-sm">{api.formatMoney(totalEstimated)}</span>
              </div>
            </>
          )}
        </div>
      </Card3D>

      {/* Footer actions */}
      <div className="flex gap-2.5">
        {step > 1 && (
          <Button3D variant="outline" size="md" onClick={() => setStep(step - 1)} icon={<ArrowLeft className="w-4 h-4" />}>
            Atrás
          </Button3D>
        )}
        {step < 4 ? (
          <Button3D
            variant="blue"
            size="md"
            fullWidth
            disabled={!canContinue}
            onClick={() => setStep(step + 1)}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            Continuar
          </Button3D>
        ) : (
          <Button3D
            variant="blue"
            size="md"
            fullWidth
            disabled={!canContinue || submitting}
            onClick={handleSubmit}
            icon={submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          >
            {submitting ? 'Confirmando...' : 'Confirmar cita'}
          </Button3D>
        )}
      </div>

      {step === 1 && (
        <Link href="/client/pets" className="text-center text-[11px] font-black text-slate-400">
          Volver al inicio
        </Link>
      )}
    </div>
  );
}

export default function RequestServicePage() {
  return (
    <GoogleMapsProvider>
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-7 h-7 animate-spin text-pawsBlue-500" />
          </div>
        }
      >
        <RequestServiceContent />
      </Suspense>
    </GoogleMapsProvider>
  );
}
