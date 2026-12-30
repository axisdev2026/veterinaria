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
import {
  SERVICE_CATEGORY_LABELS,
  type PetRecord,
  type RecurringFrequency,
  type SavedAddress,
  type WaitlistEntry,
} from '@/lib/operations/types';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import { useToast } from '@/components/ui/client/Toast';
import { ServiceIcon3D, type ServiceIconKind } from '@/components/ui/client/ServiceIcon3D';
import { hapticSuccess } from '@/lib/native/haptics';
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
  Repeat,
  BellPlus,
  Siren,
  Bookmark,
  X,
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

interface BookingMemory {
  petId?: string;
  branchId?: string;
  paymentMethod?: 'cash' | 'card' | 'online';
  locationType?: 'home_visit' | 'clinic';
}

function readMemory(): BookingMemory {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem('vet3d:lastBooking');
    return raw ? (JSON.parse(raw) as BookingMemory) : {};
  } catch {
    return {};
  }
}

function RequestServiceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { profile, branches, services, staff, catalogLoading, createNewAppointment } = useOperations();

  const urlService = searchParams.get('service');
  const urlCategory = searchParams.get('category');
  const initialCategory =
    urlCategory || (urlService === 'grooming' ? 'grooming' : urlService === 'vaccine' ? 'vaccine' : 'all');

  const [step, setStep] = useState(1);
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [loadingPets, setLoadingPets] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const memory = useMemo(() => readMemory(), []);

  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [locationType, setLocationType] = useState<'home_visit' | 'clinic'>(
    urlService === 'home_visit' || memory.locationType === 'home_visit' ? 'home_visit' : 'clinic'
  );
  const [branchId, setBranchId] = useState<string>('');
  const [addressInfo, setAddressInfo] = useState<DireccionCompleta>(() => ({
    formatted_address: '',
  }));
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [slotsVersion, setSlotsVersion] = useState(0);
  const [selectedVetId, setSelectedVetId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'online'>(memory.paymentMethod ?? 'cash');
  const [notes, setNotes] = useState('');
  const [recurring, setRecurring] = useState<RecurringFrequency | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [waitlistSaving, setWaitlistSaving] = useState(false);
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
        const [p, addresses, wait] = await Promise.all([
          api.fetchPets(),
          api.fetchSavedAddresses().catch(() => [] as SavedAddress[]),
          api.fetchMyWaitlist().catch(() => [] as WaitlistEntry[]),
        ]);
        if (!active) return;
        setPets(p);
        setSavedAddresses(addresses);
        setWaitlist(wait.filter((w) => w.status === 'waiting' || w.status === 'notified'));
        const fromUrl = searchParams.get('petId');
        const remembered = memory.petId;
        if (fromUrl && p.some((pet) => pet.id === fromUrl)) {
          setSelectedPetId(fromUrl);
        } else if (remembered && p.some((pet) => pet.id === remembered)) {
          setSelectedPetId(remembered);
        } else if (p.length === 1) {
          setSelectedPetId(p[0].id);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudieron cargar tus datos.');
      } finally {
        if (active) setLoadingPets(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [searchParams, memory.petId]);

  useEffect(() => {
    if (branches.length > 0 && !branchId) {
      const remembered = branches.find((b) => b.id === memory.branchId);
      setBranchId(remembered?.id ?? branches[0].id);
    }
  }, [branches, branchId, memory.branchId]);

  useEffect(() => {
    if (!addressInfo.formatted_address && profile?.address) {
      setAddressInfo({
        formatted_address: profile.address,
        lat: profile.lat ?? undefined,
        lng: profile.lng ?? undefined,
      });
    }
  }, [profile, addressInfo.formatted_address]);

  useEffect(() => {
    if (!selectedAddressId && savedAddresses.length > 0 && !addressInfo.formatted_address) {
      const def = savedAddresses.find((a) => a.is_default) ?? savedAddresses[0];
      setSelectedAddressId(def.id);
      setAddressInfo({
        formatted_address: def.address,
        lat: def.lat ?? undefined,
        lng: def.lng ?? undefined,
      });
    }
  }, [savedAddresses, selectedAddressId, addressInfo.formatted_address]);

  const selectedPet = pets.find((p) => p.id === selectedPetId) ?? null;
  const selectedBranch = branches.find((b) => b.id === branchId) ?? null;
  const vets = staff.filter((s) => s.role === 'vet');
  const selectedVet = vets.find((v) => v.id === selectedVetId) ?? null;

  const categories = useMemo(() => {
    const set = new Set<string>();
    services.forEach((s) => set.add(s.category));
    return Array.from(set);
  }, [services]);

  const visibleServices = useMemo(
    () => (categoryFilter === 'all' ? services : services.filter((s) => s.category === categoryFilter)),
    [services, categoryFilter]
  );

  const chosenServices = useMemo(
    () => services.filter((s) => selectedServices.includes(s.id)),
    [services, selectedServices]
  );

  const subtotalServices = chosenServices.reduce((sum, s) => sum + Number(s.base_price), 0);
  const taxServices = chosenServices.reduce(
    (sum, s) => sum + (s.has_tax ? Number(s.base_price) * (Number(s.tax_rate) / 100) : 0),
    0
  );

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

  // Horarios disponibles reales según sucursal, fecha, duración, veterinario y citas existentes.
  useEffect(() => {
    if (step !== 2 || !branchId || !selectedDate || chosenServices.length === 0) {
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
  }, [step, branchId, selectedDate, totalDuration, selectedVetId, locationType, chosenServices.length, slotsVersion]);

  const canContinue = (() => {
    if (step === 1) {
      if (!selectedPetId || !branchId) return false;
      if (locationType === 'home_visit') {
        return Boolean(
          addressInfo.formatted_address &&
            typeof addressInfo.lat === 'number' &&
            typeof addressInfo.lng === 'number'
        );
      }
      return true;
    }
    if (step === 2) {
      return selectedServices.length > 0 && Boolean(selectedDate && selectedTime && !slotsLoading);
    }
    if (step === 3) return Boolean(selectedPetId && branchId && selectedTime && chosenServices.length > 0);
    return false;
  })();

  const handleJoinWaitlist = async () => {
    if (!branchId || waitlistSaving) return;
    setWaitlistSaving(true);
    try {
      await api.joinWaitlist({
        branchId,
        petId: selectedPetId,
        serviceId: selectedServices[0] ?? null,
        preferredDate: selectedDate,
        preferredTimeStart: '09:00',
        preferredTimeEnd: '18:00',
        notes: notes.trim() || null,
      });
      const wait = await api.fetchMyWaitlist();
      setWaitlist(wait.filter((w) => w.status === 'waiting' || w.status === 'notified'));
      await hapticSuccess();
      toast.success('Estás en la lista de espera', 'Te avisaremos cuando se libere un horario.');
    } catch (err) {
      toast.error('No se pudo unir a la lista', err instanceof Error ? err.message : undefined);
    } finally {
      setWaitlistSaving(false);
    }
  };

  const handleCancelWaitlist = async (id: string) => {
    try {
      await api.cancelWaitlistEntry(id);
      setWaitlist((prev) => prev.filter((w) => w.id !== id));
      toast.info('Solicitud de lista de espera cancelada');
    } catch (err) {
      toast.error('No se pudo cancelar', err instanceof Error ? err.message : undefined);
    }
  };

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
      if (recurring) {
        try {
          await api.createRecurringFromAppointment(appointmentId, recurring);
          toast.success('Cita recurrente activada', 'Puedes pausarla desde “Citas recurrentes”.');
        } catch {
          toast.info('Cita creada', 'No se pudo activar la recurrencia; puedes hacerlo después.');
        }
      }
      try {
        window.localStorage.setItem(
          'vet3d:lastBooking',
          JSON.stringify({
            petId: selectedPetId,
            branchId,
            paymentMethod,
            locationType,
          } satisfies BookingMemory)
        );
      } catch {
        // Sin almacenamiento local.
      }
      await hapticSuccess();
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
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-ink-500">
        <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
        <p className="text-xs font-bold uppercase tracking-wider">Cargando catálogo...</p>
      </div>
    );
  }

  if (pets.length === 0) {
    return (
      <Card3D interactive={false} className="bg-white border-2 border-brand-100 text-center py-10">
        <Dog className="w-10 h-10 mx-auto text-brand-400" />
        <p className="mt-3 font-bold text-ink-800">Primero registra a tu mascota</p>
        <Link href="/onboarding" className="inline-block mt-4">
          <Button3D variant="naranja" size="sm">Registrar mascota</Button3D>
        </Link>
      </Card3D>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/client/pets" className="w-10 h-10 rounded-full bg-white border border-line shadow-card flex items-center justify-center text-ink-700">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500">Nueva cita</p>
          <h1 className="text-xl font-bold text-ink-900 leading-tight tracking-tight">
            {step === 1 && 'Mascota y ubicación'}
            {step === 2 && 'Servicio, fecha y hora'}
            {step === 3 && 'Confirma y elige tu pago'}
          </h1>
        </div>
      </div>

      {/* Progress 3 pasos */}
      <div className="flex items-center gap-1.5">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex-1 flex flex-col gap-1">
            <div className={`h-1.5 rounded-full transition-all ${n <= step ? 'bg-brand-500' : 'bg-ink-100'}`} />
            <span className={`text-[8.5px] font-bold uppercase tracking-wide ${n <= step ? 'text-brand-600' : 'text-ink-400'}`}>
              {n === 1 ? 'Mascota' : n === 2 ? 'Horario' : 'Pago'}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {/* Step 1: Pet + modality + branch/address */}
      {step === 1 && (
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 mb-2">¿Para quién es la cita?</p>
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {pets.map((pet) => {
                const active = selectedPetId === pet.id;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => setSelectedPetId(pet.id)}
                    className={`shrink-0 w-28 rounded-2xl p-2.5 border-2 text-left transition-all ${
                      active ? 'bg-brand-50 border-brand-500' : 'bg-white border-line'
                    }`}
                  >
                    <PetImage
                      src={pet.photo_url}
                      alt={pet.name}
                      className="w-full aspect-square rounded-xl mb-1.5"
                      iconClassName={`w-8 h-8 ${active ? 'text-brand-500' : 'text-ink-300'}`}
                      fallbackClassName={active ? 'bg-brand-100' : 'bg-ink-50'}
                    />
                    <p className="font-bold text-xs text-ink-900 truncate">{pet.name}</p>
                    <p className="text-[9px] font-bold text-ink-500 truncate">{api.speciesLabel(pet.species)}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 mb-2">Modalidad</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLocationType('clinic')}
                className={`p-4 rounded-3xl border-2 flex flex-col items-center gap-2 text-center transition-all ${
                  locationType === 'clinic' ? 'bg-mint-50 border-mint-500 text-mint-800' : 'bg-white border-line text-ink-600'
                }`}
              >
                <ServiceIcon3D kind="clinic" size="sm" />
                <span className="text-xs font-bold">En sucursal</span>
                <span className="text-[9px] font-bold text-ink-400">Tú llevas a tu mascota</span>
              </button>
              <button
                type="button"
                onClick={() => setLocationType('home_visit')}
                className={`p-4 rounded-3xl border-2 flex flex-col items-center gap-2 text-center transition-all ${
                  locationType === 'home_visit' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white border-line text-ink-600'
                }`}
              >
                <ServiceIcon3D kind="home_visit" size="sm" />
                <span className="text-xs font-bold">A domicilio</span>
                <span className="text-[9px] font-bold text-ink-400">Recogemos y regresamos</span>
              </button>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400 mb-2 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" /> Sucursal
            </p>
            <div className="flex flex-col gap-2">
              {branches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBranchId(b.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition-all ${
                    branchId === b.id ? 'bg-brand-50 border-brand-500' : 'bg-white border-line'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-xs text-ink-900">{b.name}</p>
                    {branchId === b.id && <CheckCircle2 className="w-4 h-4 text-brand-500 shrink-0" />}
                  </div>
                  <p className="text-[10px] font-semibold text-ink-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" /> {b.address}
                  </p>
                  <p className="text-[10px] font-bold text-mint-600 flex items-center gap-1 mt-1">
                    <Clock className="w-3 h-3 shrink-0" /> {api.branchHoursLabel(b)}
                    {b.working_days?.length ? ` · ${b.working_days.length} día(s) por semana` : ''}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {locationType === 'home_visit' && (
            <div className="bg-white rounded-3xl p-3 border-2 border-line">
              {savedAddresses.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(addr.id);
                        setAddressInfo({
                          formatted_address: addr.address,
                          lat: addr.lat ?? undefined,
                          lng: addr.lng ?? undefined,
                        });
                      }}
                      className={`shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-bold transition ${
                        selectedAddressId === addr.id
                          ? 'bg-brand-500 border-brand-500 text-white'
                          : 'bg-white border-line text-ink-600'
                      }`}
                    >
                      <Bookmark className="w-3 h-3" />
                      {addr.label}
                    </button>
                  ))}
                </div>
              )}
              <BuscadorDireccionMaps
                valor={addressInfo}
                onChange={(value) => {
                  setSelectedAddressId(null);
                  setAddressInfo(value);
                }}
                centroInicial={
                  selectedBranch?.lat && selectedBranch?.lng
                    ? { lat: selectedBranch.lat, lng: selectedBranch.lng }
                    : { lat: 19.3824, lng: -99.1762 }
                }
                label="Dirección donde recogeremos a tu mascota"
                alturaMapa={220}
              />
              <p className="text-[10px] font-bold text-ink-500 mt-2 flex items-center gap-1">
                <Navigation className="w-3 h-3" /> Busca tu dirección o toca el mapa para fijar el pin exacto.
              </p>
              {selectedBranch && (
                <div className="mt-3 bg-brand-50 border border-brand-100 rounded-2xl p-3 text-[10px] font-bold text-ink-600 flex flex-col gap-1">
                  {!selectedBranchHasHomeRates ? (
                    <span>Esta sucursal no tiene cargo por visita a domicilio configurado.</span>
                  ) : homeVisit.mode === 'fixed' ? (
                    <>
                      <span className="flex justify-between gap-2">
                        <span>Precio fijo por visita</span>
                        <span className="text-ink-900">{api.formatMoney(homeVisit.fee)}</span>
                      </span>
                      <span className="flex justify-between gap-2 pt-1 border-t border-brand-100 text-xs">
                        <span>Cargo por domicilio + IVA</span>
                        <span className="text-brand-700 font-bold">{api.formatMoney(homeFee + homeFeeTax)}</span>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="flex justify-between gap-2">
                        <span>Precio base (incluye {homeVisit.kmIncluded} km)</span>
                        <span className="text-ink-900">{api.formatMoney(homeVisit.baseFee)}</span>
                      </span>
                      {homeDistance.km !== null && (
                        <span className="flex justify-between gap-2">
                          <span>Distancia {homeDistance.source === 'osrm' ? 'en ruta' : 'estimada'}{homeDistance.loading ? '…' : ''}</span>
                          <span className="text-ink-900">{homeDistance.km.toFixed(2)} km</span>
                        </span>
                      )}
                      {homeVisit.extraKm > 0 && (
                        <span className="flex justify-between gap-2">
                          <span>{homeVisit.extraKm} km extra × {api.formatMoney(homeVisit.perExtraKm)}</span>
                          <span className="text-ink-900">{api.formatMoney(homeVisit.extraKm * homeVisit.perExtraKm)}</span>
                        </span>
                      )}
                      <span className="flex justify-between gap-2 pt-1 border-t border-brand-100 text-xs">
                        <span>Cargo por domicilio + IVA</span>
                        <span className="text-brand-700 font-bold">{api.formatMoney(homeFee + homeFeeTax)}</span>
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {waitlist.length > 0 && (
            <div className="rappi-card p-3.5 flex flex-col gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
                <BellPlus className="w-3.5 h-3.5" /> Lista de espera
              </p>
              {waitlist.map((w) => {
                const branch = branches.find((b) => b.id === w.branch_id);
                return (
                  <div key={w.id} className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-100 rounded-2xl px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-ink-800 truncate">{branch?.name || 'Sucursal'}</p>
                      <p className="text-[9.5px] font-bold text-ink-500">
                        {w.preferred_date ? api.formatDateShort(w.preferred_date) : 'Cualquier fecha'} · {w.status === 'notified' ? '¡Horario disponible!' : 'Esperando cupo'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCancelWaitlist(w.id)}
                      className="w-7 h-7 rounded-lg bg-white border border-amber-200 text-amber-700 flex items-center justify-center shrink-0"
                      title="Cancelar solicitud"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Services + date/time + vet */}
      {step === 2 && (
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 mb-2">Categorías</p>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`shrink-0 px-3.5 py-2 rounded-full text-[10px] font-bold border transition ${
                  categoryFilter === 'all' ? 'bg-brand-500 text-white border-brand-500 shadow-brand' : 'bg-white text-ink-600 border-line'
                }`}
              >
                Todos
              </button>
              {categories.map((cat) => {
                const catIcon: ServiceIconKind =
                  cat === 'grooming'
                    ? 'grooming'
                    : cat === 'vaccine'
                    ? 'vaccine'
                    : cat === 'de-worming'
                    ? 'deworming'
                    : 'clinic';
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`shrink-0 inline-flex items-center gap-1.5 pl-1.5 pr-3.5 py-1.5 rounded-full text-[10px] font-bold border transition ${
                      categoryFilter === cat ? 'bg-brand-500 text-white border-brand-500 shadow-brand' : 'bg-white text-ink-600 border-line'
                    }`}
                  >
                    <ServiceIcon3D kind={catIcon} size="xs" />
                    {SERVICE_CATEGORY_LABELS[cat] ?? cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {services.length === 0 && (
              <Card3D interactive={false} className="bg-white border-2 border-dashed border-brand-200 text-center py-8">
                <AlertCircle className="w-8 h-8 mx-auto text-brand-300" />
                <p className="mt-2 font-bold text-sm text-ink-800">La clínica aún no ha publicado servicios</p>
              </Card3D>
            )}
            {visibleServices.map((svc) => {
              const selected = selectedServices.includes(svc.id);
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => toggleService(svc.id)}
                  className={`flex items-center gap-3 p-3.5 rounded-3xl border-2 text-left transition-all ${
                    selected ? 'bg-brand-50 border-brand-500' : 'bg-white border-line'
                  }`}
                >
                  <div className="w-11 h-11 rounded-2xl bg-ink-50 flex items-center justify-center text-xl shrink-0">
                    {svc.icon || '🐾'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-ink-900">{svc.title}</p>
                    <p className="text-[10px] font-semibold text-ink-500 line-clamp-2">{svc.description}</p>
                    <p className="text-[10px] font-bold text-brand-600 mt-1">
                      {api.formatMoney(svc.base_price)} · {svc.duration_minutes} min
                      {svc.category ? ` · ${SERVICE_CATEGORY_LABELS[svc.category] ?? svc.category}` : ''}
                    </p>
                  </div>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${selected ? 'bg-brand-500 border-brand-500' : 'border-ink-300'}`}>
                    {selected && <CheckCircle2 className="w-4 h-4 text-white" />}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedServices.length > 0 && (
            <>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink-400 flex items-center gap-1 mb-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Fecha
                </label>
                <input
                  type="date"
                  min={todayISO()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-2xl border-2 border-line bg-white p-3 text-xs font-bold text-ink-800 outline-none focus:border-brand-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Horarios disponibles
                  </label>
                  {selectedBranch && (
                    <span className="text-[9px] font-bold text-mint-600">
                      {api.branchHoursLabel(selectedBranch)} · {totalDuration} min
                    </span>
                  )}
                </div>

                {slotsLoading ? (
                  <div className="flex items-center justify-center gap-2 bg-white border-2 border-line rounded-2xl py-5 text-ink-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-[10px] font-bold uppercase">Buscando horarios libres...</span>
                  </div>
                ) : slotsError ? (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-[11px] font-bold">
                    {slotsError}
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-3 text-[11px] font-bold flex flex-col gap-2">
                    <span>
                      No hay horarios disponibles para esta fecha{selectedVet ? ` con ${selectedVet.full_name}` : ''}. Prueba otro día o únete a la lista de espera.
                    </span>
                    <Button3D
                      variant="outline"
                      size="sm"
                      disabled={waitlistSaving}
                      onClick={() => void handleJoinWaitlist()}
                      icon={waitlistSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellPlus className="w-3.5 h-3.5" />}
                    >
                      Unirme a la lista de espera
                    </Button3D>
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {availableSlots.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTime(t)}
                        className={`py-2.5 rounded-2xl border-2 text-[11px] font-bold transition ${
                          selectedTime === t
                            ? 'bg-brand-500 border-brand-500 text-white shadow-brand'
                            : 'bg-white border-line text-ink-700 hover:border-brand-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
                {selectedTime && !slotsLoading && (
                  <p className="text-[10px] font-bold text-ink-500 mt-1.5">
                    Horario elegido: <span className="text-brand-600">{selectedTime} a {addMinutesToTime(selectedTime, totalDuration)} h</span>
                  </p>
                )}
              </div>

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 flex items-center gap-1.5 mb-2">
                  <Stethoscope className="w-3.5 h-3.5" /> Médico veterinario (opcional)
                </p>
                {vets.length === 0 ? (
                  <div className="bg-ink-50 border border-line rounded-2xl p-3 text-[11px] font-bold text-ink-500 flex items-center gap-2">
                    <UserCircle className="w-4 h-4" /> La clínica asignará al veterinario disponible.
                  </div>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setSelectedVetId('')}
                      className={`shrink-0 px-3 py-2.5 rounded-2xl border-2 text-[11px] font-bold transition ${
                        selectedVetId === '' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white border-line text-ink-600'
                      }`}
                    >
                      Cualquiera disponible
                    </button>
                    {vets.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVetId(v.id)}
                        className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-2xl border-2 transition ${
                          selectedVetId === v.id ? 'bg-brand-50 border-brand-500' : 'bg-white border-line'
                        }`}
                      >
                        {v.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={v.avatar_url} alt={v.full_name} className="w-7 h-7 rounded-full object-cover" />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-brand-100 flex items-center justify-center">
                            <Stethoscope className="w-3.5 h-3.5 text-brand-500" />
                          </div>
                        )}
                        <div className="text-left">
                          <p className="text-[11px] font-bold text-ink-800">{v.full_name}</p>
                          <p className="text-[9px] font-bold text-ink-400">{api.roleLabel(v.role)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Step 3: Confirm + payment + recurring */}
      {step === 3 && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-ink-400 block mb-1.5">
              Notas para el equipo (opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Ej. Mi mascota es nerviosa, tiene alergia a..., etc."
              className="w-full rounded-2xl border-2 border-line bg-white p-3 text-xs font-semibold text-ink-800 outline-none focus:border-brand-400 resize-none"
            />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 flex items-center gap-1.5 mb-2">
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
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 text-[10px] font-bold transition ${
                    paymentMethod === id ? 'bg-mint-50 border-mint-500 text-mint-800' : 'bg-white border-line text-ink-500'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {label}
                </button>
              ))}
            </div>
            {paymentMethod === 'online' && (
              <p className="text-[10px] font-semibold text-ink-500 mt-2 bg-mint-50 border border-mint-100 rounded-xl px-3 py-2">
                Podrás pagar en línea y descargar tu comprobante desde el seguimiento de la cita.
              </p>
            )}
          </div>

          <div className="rappi-card p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-ink-900 flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-brand-500" /> Repetir automáticamente
                </p>
                <p className="text-[10px] font-semibold text-ink-500 mt-0.5">
                  Programa esta misma cita de forma periódica.
                </p>
              </div>
              <Badge3D variant="slate" className="text-[9px]">Opcional</Badge3D>
            </div>
            <div className="flex gap-2 mt-3">
              {([
                { value: '', label: 'No repetir' },
                { value: 'weekly', label: 'Semanal' },
                { value: 'biweekly', label: 'Quincenal' },
                { value: 'monthly', label: 'Mensual' },
              ] as const).map((opt) => (
                <button
                  key={opt.value || 'none'}
                  type="button"
                  onClick={() => setRecurring(opt.value as RecurringFrequency | '')}
                  className={`flex-1 rounded-xl border px-2 py-2 text-[9.5px] font-bold transition ${
                    recurring === opt.value ? 'bg-brand-500 border-brand-500 text-white' : 'bg-white border-line text-ink-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <Link
            href="/client/urgent"
            className="flex items-center gap-3 rounded-2xl bg-rose-50 border border-rose-100 px-3.5 py-3"
          >
            <ServiceIcon3D kind="urgent" size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-rose-700">¿Es una urgencia?</p>
              <p className="text-[10px] font-semibold text-rose-600">Solicita atención 24h inmediata.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-rose-400 ml-auto shrink-0" />
          </Link>
        </div>
      )}

      {/* Summary */}
      <Card3D interactive={false} className="bg-white border border-line p-4 shadow-card">
        <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500 mb-2">Resumen de tu cita</p>
        <div className="flex flex-col gap-1.5 text-[11px] font-bold text-ink-600">
          {selectedPet && (
            <div className="flex justify-between gap-2">
              <span>Mascota</span>
              <span className="text-ink-900 font-bold">{selectedPet.name}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span>Modalidad</span>
            <span className="text-ink-900 font-bold">
              {locationType === 'home_visit' ? 'Visita a domicilio' : 'En sucursal'}
            </span>
          </div>
          {selectedBranch && (
            <div className="flex justify-between gap-2">
              <span>Sucursal</span>
              <span className="text-ink-900 font-bold text-right">{selectedBranch.name}</span>
            </div>
          )}
          {chosenServices.length > 0 && (
            <div className="flex flex-col gap-1 pt-1 border-t border-line">
              {chosenServices.map((s) => (
                <div key={s.id} className="flex justify-between gap-2">
                  <span>{s.title}</span>
                  <span className="text-ink-900">{api.formatMoney(s.base_price)}</span>
                </div>
              ))}
            </div>
          )}
          {locationType === 'home_visit' && chosenServices.length > 0 && (
            <div className="flex flex-col gap-1 pt-1 border-t border-line">
              {homeVisit.mode === 'distance' && homeVisit.distanceKm !== null && (
                <div className="flex justify-between gap-2">
                  <span>Distancia {homeDistance.source === 'osrm' ? 'en ruta' : 'estimada'}</span>
                  <span className="text-ink-900">{homeVisit.distanceKm.toFixed(2)} km</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span>Visita a domicilio</span>
                <span className="text-ink-900">{api.formatMoney(homeFee)}</span>
              </div>
              {homeFeeTax > 0 && (
                <div className="flex justify-between gap-2">
                  <span>IVA visita a domicilio</span>
                  <span className="text-ink-900">{api.formatMoney(homeFeeTax)}</span>
                </div>
              )}
            </div>
          )}
          {selectedVet && (
            <div className="flex justify-between gap-2">
              <span>Veterinario</span>
              <span className="text-ink-900 font-bold">{selectedVet.full_name}</span>
            </div>
          )}
          {selectedDate && selectedTime && (
            <div className="flex justify-between gap-2">
              <span>Fecha y hora</span>
              <span className="text-ink-900 font-bold text-right">
                {api.formatDateShort(selectedDate)} · {selectedTime} h
              </span>
            </div>
          )}
          {chosenServices.length > 0 && (
            <>
              <div className="flex justify-between gap-2 pt-1 border-t border-line">
                <span>IVA total</span>
                <span className="text-ink-900">{api.formatMoney(totalTax)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Total estimado (IVA incluido)</span>
                <span className="text-brand-600 font-bold text-sm">{api.formatMoney(totalEstimated)}</span>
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
        {step < 3 ? (
          <Button3D
            variant="naranja"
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
            variant="naranja"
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
        <Link href="/client/pets" className="text-center text-[11px] font-bold text-ink-400">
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
            <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
          </div>
        }
      >
        <RequestServiceContent />
      </Suspense>
    </GoogleMapsProvider>
  );
}
