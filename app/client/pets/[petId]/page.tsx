'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PetCarnetPanel from '@/components/carnet/PetCarnetPanel';
import { Button3D, Badge3D, Input3D } from '@/components/ui/client';
import { PetImage } from '@/components/ui/PetImage';
import { ServiceIcon3D } from '@/components/ui/client/ServiceIcon3D';
import { SkeletonCard } from '@/components/ui/client/Skeleton';
import { BottomSheet } from '@/components/ui/client/BottomSheet';
import { QrCode } from '@/components/ui/client/QrCode';
import { useToast } from '@/components/ui/client/Toast';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { hapticSuccess } from '@/lib/native/haptics';
import { scheduleMedicationNotification, cancelMedicationNotification, shareOrCopyLink } from '@/lib/native/clientNotify';
import {
  ArrowLeft,
  CalendarPlus,
  Clock,
  Home,
  Scissors,
  Stethoscope,
  Pill,
  FileText,
  AlertCircle,
  Loader2,
  Plus,
  Bell,
  BellOff,
  Trash2,
  Share2,
  QrCode as QrIcon,
  Syringe,
  ShieldCheck,
  Download,
} from 'lucide-react';
import type {
  ConsultationRecord,
  MedicationReminder,
  PetRecord,
  PrescriptionRecord,
} from '@/lib/operations/types';

function todayISO() {
  return api.todayLocalISO();
}

export default function ClientPetDetailPage() {
  const params = useParams<{ petId: string }>();
  const petId = params.petId;
  const { profile, refreshNotifications } = useOperations();
  const toast = useToast();

  const [pet, setPet] = useState<PetRecord | null>(null);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [reminders, setReminders] = useState<MedicationReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [rxFormOpen, setRxFormOpen] = useState(false);
  const [rxPreset, setRxPreset] = useState<PrescriptionRecord | null>(null);
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medTime, setMedTime] = useState('09:00');
  const [medStart, setMedStart] = useState(todayISO());
  const [medEnd, setMedEnd] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, c, pr, meds] = await Promise.all([
        api.fetchPetById(petId),
        api.fetchConsultations(petId),
        api.fetchPrescriptions(petId),
        api.fetchMedicationReminders(petId),
      ]);
      setPet(p);
      setConsultations(c);
      setPrescriptions(pr);
      setReminders(meds);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la mascota.');
    } finally {
      setLoading(false);
    }
  }, [petId]);

  useEffect(() => {
    void load();
  }, [load]);

  const petReminders = useMemo(() => reminders, [reminders]);
  const activeMeds = petReminders.filter((r) => r.active);

  const openReminderForPrescription = (rx: PrescriptionRecord) => {
    setRxPreset(rx);
    setMedName(rx.medication_name);
    setMedDosage(rx.dosage);
    setMedStart(rx.start_date || todayISO());
    setMedEnd(rx.end_date ?? '');
    setMedTime('09:00');
    setRxFormOpen(true);
  };

  const handleCreateReminder = async () => {
    if (!medName.trim()) {
      toast.error('Escribe el nombre del medicamento');
      return;
    }
    setSaving(true);
    try {
      const created = await api.createMedicationReminder({
        petId,
        prescriptionId: rxPreset?.id ?? null,
        medicationName: medName.trim(),
        dosage: medDosage.trim() || null,
        reminderTime: `${medTime}:00`,
        startDate: medStart || todayISO(),
        endDate: medEnd || null,
      });
      await scheduleMedicationNotification(created);
      await hapticSuccess();
      toast.success('Recordatorio programado', `${created.medication_name} a las ${medTime}`);
      setReminders((prev) => [created, ...prev]);
      setRxFormOpen(false);
      setRxPreset(null);
      void refreshNotifications();
    } catch (err) {
      toast.error('No se pudo crear el recordatorio', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const toggleReminder = async (reminder: MedicationReminder) => {
    try {
      const nextActive = !reminder.active;
      await api.updateMedicationReminder(reminder.id, { active: nextActive });
      const updated = { ...reminder, active: nextActive };
      setReminders((prev) => prev.map((r) => (r.id === reminder.id ? updated : r)));
      if (nextActive) await scheduleMedicationNotification(updated);
      else await cancelMedicationNotification(reminder.id);
      toast.info(nextActive ? 'Recordatorio activado' : 'Recordatorio pausado');
    } catch (err) {
      toast.error('No se pudo actualizar', err instanceof Error ? err.message : undefined);
    }
  };

  const deleteReminder = async (reminder: MedicationReminder) => {
    try {
      await api.deleteMedicationReminder(reminder.id);
      await cancelMedicationNotification(reminder.id);
      setReminders((prev) => prev.filter((r) => r.id !== reminder.id));
      toast.info('Recordatorio eliminado');
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof Error ? err.message : undefined);
    }
  };

  const shareCarnet = async () => {
    if (!pet?.share_token) {
      toast.error('El enlace del carnet no está disponible');
      return;
    }
    const url = `${window.location.origin}/carnet/${pet.share_token}`;
    const result = await shareOrCopyLink({
      title: `Carnet de salud de ${pet.name}`,
      text: `Carnet digital de ${pet.name} en Vet3D`,
      url,
    });
    if (result === 'copied') toast.success('Enlace copiado', 'Compártelo con quien cuide a tu mascota');
    else if (result === 'shared') toast.success('Carnet compartido');
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error || !pet) {
    return (
      <div className="rappi-card text-center py-10 px-4">
        <AlertCircle className="w-9 h-9 mx-auto text-rose-400" />
        <p className="font-black text-ink-800 mt-2">{error || 'Mascota no encontrada'}</p>
        <Link href="/client/pets" className="inline-block mt-4">
          <Button3D variant="naranja" size="sm">Volver al inicio</Button3D>
        </Link>
      </div>
    );
  }

  const shareUrl = pet.share_token ? `${typeof window !== 'undefined' ? window.location.origin : ''}/carnet/${pet.share_token}` : '';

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
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Ficha de mascota</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight truncate">{pet.name}</h1>
          </div>
        </div>

        {/* Perfil de la mascota */}
        <div className="rappi-card p-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <PetImage
              src={pet.photo_url}
              alt={pet.name}
              className="w-20 h-20 rounded-2xl border border-line"
              iconClassName="w-8 h-8 text-brand-400"
              fallbackClassName="bg-brand-50"
            />
            <div className="flex-1 min-w-0">
              <p className="text-lg font-black text-ink-900 truncate">{pet.name}</p>
              <p className="text-xs font-bold text-ink-500">
                {api.speciesLabel(pet.species)}
                {pet.breed ? ` · ${pet.breed}` : ''}
                {pet.age ? ` · ${pet.age} año${pet.age === 1 ? '' : 's'}` : ''}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {pet.weight != null && (
                  <Badge3D variant="slate" className="text-[9px]">{Number(pet.weight).toFixed(1)} kg</Badge3D>
                )}
                {pet.height_cm != null && (
                  <Badge3D variant="slate" className="text-[9px]">{pet.height_cm} cm</Badge3D>
                )}
                {pet.birth_date && (
                  <Badge3D variant="slate" className="text-[9px]">
                    Nació {api.formatDateShort(pet.birth_date)}
                  </Badge3D>
                )}
              </div>
            </div>
          </div>
          {(pet.allergies?.length || pet.medical_notes) && (
            <div className="flex flex-col gap-2 pt-3 border-t border-line">
              {pet.allergies && pet.allergies.length > 0 && (
                <div className="flex items-start gap-2 bg-rose-50 border border-rose-100 rounded-2xl p-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <p className="text-[11px] font-bold text-rose-700">
                    Alergias: {pet.allergies.join(', ')}
                  </p>
                </div>
              )}
              {pet.medical_notes && (
                <p className="text-[11px] font-semibold text-ink-600 bg-ink-50 rounded-2xl p-2.5">
                  {pet.medical_notes}
                </p>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button3D variant="naranja" size="sm" onClick={() => setShareOpen(true)} icon={<Share2 className="w-3.5 h-3.5" />}>
              Compartir carnet
            </Button3D>
            <Link href={`/client/request-service?petId=${pet.id}`}>
              <Button3D variant="outline" size="sm" fullWidth icon={<CalendarPlus className="w-3.5 h-3.5" />}>
                Agendar cita
              </Button3D>
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/client/request-service?petId=${pet.id}&service=home_visit`}>
              <Button3D variant="soft" size="sm" fullWidth icon={<ServiceIcon3D kind="home_visit" size="xs" />}>
                Visita a domicilio
              </Button3D>
            </Link>
            <Link href={`/client/request-service?petId=${pet.id}&service=grooming`}>
              <Button3D variant="soft" size="sm" fullWidth icon={<ServiceIcon3D kind="grooming" size="xs" />}>
                Estética y baño
              </Button3D>
            </Link>
          </div>
        </div>

        {/* Carnet */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-500" /> Carnet de salud
          </h2>
          <PetCarnetPanel
            pet={pet}
            ownerName={profile?.full_name ?? null}
            ownerPhone={profile?.phone ?? null}
            canEdit={false}
            tone="client"
            onChanged={() => void refreshNotifications()}
          />
        </section>

        {/* Recetas y recordatorios */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
              <Pill className="w-4 h-4 text-brand-500" /> Recetas y medicamentos
            </h2>
            <button
              type="button"
              onClick={() => {
                setRxPreset(null);
                setMedName('');
                setMedDosage('');
                setMedStart(todayISO());
                setMedEnd('');
                setMedTime('09:00');
                setRxFormOpen(true);
              }}
              className="text-[10px] font-black uppercase tracking-wide text-brand-500 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Nuevo recordatorio
            </button>
          </div>

          {prescriptions.length === 0 && activeMeds.length === 0 ? (
            <div className="rappi-card p-5 text-center border-dashed">
              <Pill className="w-7 h-7 mx-auto text-ink-300" />
              <p className="text-xs font-bold text-ink-500 mt-2">
                Sin recetas vigentes. Puedes crear un recordatorio de medicamento manualmente.
              </p>
            </div>
          ) : (
            <>
              {prescriptions.map((rx) => (
                <div key={rx.id} className="rappi-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-black text-sm text-ink-900">{rx.medication_name}</p>
                      <p className="text-[11px] font-bold text-mint-700">{rx.dosage} · {rx.duration}</p>
                      {rx.instructions && (
                        <p className="text-[10.5px] font-semibold text-ink-500 mt-1">{rx.instructions}</p>
                      )}
                      <p className="text-[9.5px] font-bold text-ink-400 mt-1">
                        {api.formatDateShort(rx.start_date)}
                        {rx.end_date ? ` → ${api.formatDateShort(rx.end_date)}` : ''}
                      </p>
                    </div>
                    <Button3D
                      variant="soft"
                      size="sm"
                      onClick={() => openReminderForPrescription(rx)}
                      icon={<Bell className="w-3.5 h-3.5" />}
                    >
                      Recordar
                    </Button3D>
                  </div>
                </div>
              ))}
            </>
          )}

          {petReminders.length > 0 && (
            <div className="rappi-card p-4 flex flex-col gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-ink-400">Recordatorios en tu dispositivo</p>
              {petReminders.map((r) => (
                <div key={r.id} className="flex items-center gap-3 bg-ink-50 rounded-2xl p-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${r.active ? 'bg-amber-50 text-amber-600' : 'bg-ink-100 text-ink-400'}`}>
                    {r.active ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-black text-ink-900 truncate">{r.medication_name}</p>
                    <p className="text-[10px] font-bold text-ink-500">
                      {r.dosage ? `${r.dosage} · ` : ''}Todos los días a las {api.formatTime(r.reminder_time)}
                    </p>
                    <p className="text-[9px] font-bold text-ink-400">
                      {api.formatDateShort(r.start_date)}
                      {r.end_date ? ` → ${api.formatDateShort(r.end_date)}` : ' · sin fecha de fin'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void toggleReminder(r)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${r.active ? 'bg-white border border-line text-ink-600' : 'bg-mint-500 text-white'}`}
                      title={r.active ? 'Pausar' : 'Activar'}
                    >
                      {r.active ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteReminder(r)}
                      className="w-8 h-8 rounded-xl bg-white border border-line text-rose-500 flex items-center justify-center"
                      title="Eliminar recordatorio"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Historial clínico */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-sm font-black text-ink-900 flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-brand-500" /> Historial clínico
          </h2>
          {consultations.length === 0 ? (
            <div className="rappi-card p-5 text-center border-dashed">
              <Stethoscope className="w-7 h-7 mx-auto text-ink-300" />
              <p className="text-xs font-bold text-ink-500 mt-2">
                Aún no hay consultas registradas para {pet.name}.
              </p>
            </div>
          ) : (
            consultations.map((c) => (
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

        <Link
          href="/client/tracking"
          className="rappi-card p-4 flex items-center justify-between text-xs font-black text-ink-800"
        >
          <span className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-brand-500" /> Ver citas y rastreos de {pet.name}
          </span>
          <CalendarPlus className="w-4 h-4 text-ink-400" />
        </Link>

        {/* Modal compartir carnet */}
        <BottomSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          title={`Carnet de ${pet.name}`}
          subtitle="Comparte el carnet digital con veterinarios o cuidadores"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="p-3 rounded-3xl border border-line bg-white shadow-card">
              <QrCode value={shareUrl} size={190} alt={`QR del carnet de ${pet.name}`} />
            </div>
            <p className="text-[10px] font-bold text-ink-500 text-center break-all px-2">{shareUrl}</p>
            <div className="w-full flex flex-col gap-2 mt-1">
              <Button3D variant="naranja" size="md" fullWidth onClick={() => void shareCarnet()} icon={<Share2 className="w-4 h-4" />}>
                Compartir enlace
              </Button3D>
              <p className="text-[10px] font-semibold text-ink-500 text-center flex items-center justify-center gap-1">
                <QrIcon className="w-3.5 h-3.5" /> Quien tenga el enlace podrá ver vacunas y desparasitaciones.
              </p>
            </div>
          </div>
        </BottomSheet>

        {/* Modal recordatorio */}
        <BottomSheet
          open={rxFormOpen}
          onClose={() => setRxFormOpen(false)}
          title="Recordatorio de medicamento"
          subtitle={rxPreset ? `Receta: ${rxPreset.medication_name}` : 'Te avisaremos todos los días a la hora elegida'}
          footer={
            <Button3D
              variant="naranja"
              size="md"
              fullWidth
              disabled={saving || !medName.trim()}
              onClick={() => void handleCreateReminder()}
              icon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />}
            >
              {saving ? 'Guardando...' : 'Programar recordatorio'}
            </Button3D>
          }
        >
          <div className="flex flex-col gap-3">
            <Input3D
              label="Medicamento"
              value={medName}
              onChange={(e) => setMedName(e.target.value)}
              placeholder="Ej. Meloxicam"
            />
            <Input3D
              label="Dosis"
              value={medDosage}
              onChange={(e) => setMedDosage(e.target.value)}
              placeholder="Ej. 1 tableta cada 24 h"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1.5">Hora diaria</label>
                <input
                  type="time"
                  value={medTime}
                  onChange={(e) => setMedTime(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-line bg-canvas px-4 text-[13px] font-bold text-ink-900 outline-none focus:border-brand-400 focus:bg-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-ink-muted block mb-1.5">Inicio</label>
                <input
                  type="date"
                  value={medStart}
                  onChange={(e) => setMedStart(e.target.value)}
                  className="w-full h-12 rounded-2xl border border-line bg-canvas px-4 text-[13px] font-bold text-ink-900 outline-none focus:border-brand-400 focus:bg-white"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1.5">Fin (opcional)</label>
              <input
                type="date"
                value={medEnd}
                min={medStart}
                onChange={(e) => setMedEnd(e.target.value)}
                className="w-full h-12 rounded-2xl border border-line bg-canvas px-4 text-[13px] font-bold text-ink-900 outline-none focus:border-brand-400 focus:bg-white"
              />
            </div>
          </div>
        </BottomSheet>
      </div>
    </PullToRefresh>
  );
}
