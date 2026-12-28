'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { PetImage } from '@/components/ui/PetImage';
import PetCarnetPanel from '@/components/carnet/PetCarnetPanel';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import type { ConsultationRecord, PetRecord, PrescriptionRecord } from '@/lib/operations/types';
import {
  Dog,
  Search,
  Plus,
  FileText,
  Pill,
  User,
  Phone,
  Weight,
  Thermometer,
  X,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  Loader2,
  Trash2,
  Mail,
  Syringe,
} from 'lucide-react';

const SPECIES_OPTIONS = [
  { value: 'dog', label: 'Perro' },
  { value: 'cat', label: 'Gato' },
  { value: 'bird', label: 'Ave' },
  { value: 'rabbit', label: 'Conejo' },
  { value: 'reptile', label: 'Reptil' },
  { value: 'rodent', label: 'Roedor' },
  { value: 'other', label: 'Otro' },
];

interface RxRow {
  medication_name: string;
  dosage: string;
  duration: string;
  instructions: string;
}

function PetsContent() {
  const searchParams = useSearchParams();
  const { profile, branches, refreshNotifications } = useOperations();
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
  const [owners, setOwners] = useState<api.ProfileDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(searchParams.get('petId'));
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  // Clinical form
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [weight, setWeight] = useState('');
  const [temperature, setTemperature] = useState('');
  const [notes, setNotes] = useState('');
  const [cost, setCost] = useState('');
  const [rxRows, setRxRows] = useState<RxRow[]>([
    { medication_name: '', dosage: '', duration: '', instructions: '' },
  ]);

  // New pet form
  const [showPetForm, setShowPetForm] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [newName, setNewName] = useState('');
  const [newSpecies, setNewSpecies] = useState('dog');
  const [newBreed, setNewBreed] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newWeight, setNewWeight] = useState('');
  const [newAllergies, setNewAllergies] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const canEditClinical = ['admin', 'manager', 'vet'].includes(profile?.role ?? '');

  const loadAll = useCallback(async () => {
    try {
      const [p, c, pr, o] = await Promise.all([
        api.fetchPets(),
        api.fetchConsultations(),
        api.fetchPrescriptions(),
        api.fetchProfilesDirectory(),
      ]);
      setPets(p);
      setConsultations(c);
      setPrescriptions(pr);
      setOwners(o);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los expedientes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const fromUrl = searchParams.get('petId');
    if (fromUrl) setSelectedPetId(fromUrl);
  }, [searchParams]);

  useEffect(() => {
    if (!selectedPetId && pets.length > 0) setSelectedPetId(pets[0].id);
  }, [pets, selectedPetId]);

  const ownerMap = useMemo(() => {
    const map = new Map<string, api.ProfileDirectoryItem>();
    owners.forEach((o) => map.set(o.id, o));
    return map;
  }, [owners]);

  const clients = useMemo(() => owners.filter((o) => o.role === 'client'), [owners]);

  const filteredPets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pets;
    return pets.filter((p) => {
      const owner = ownerMap.get(p.owner_id);
      return (
        p.name.toLowerCase().includes(q) ||
        (owner?.full_name ?? '').toLowerCase().includes(q) ||
        (p.breed ?? '').toLowerCase().includes(q)
      );
    });
  }, [pets, search, ownerMap]);

  const selectedPet = pets.find((p) => p.id === selectedPetId) ?? pets[0] ?? null;
  const selectedOwner = selectedPet ? ownerMap.get(selectedPet.owner_id) : null;
  const petConsultations = selectedPet
    ? consultations.filter((c) => c.pet_id === selectedPet.id)
    : [];
  const petPrescriptions = selectedPet
    ? prescriptions.filter((p) => p.pet_id === selectedPet.id)
    : [];

  const resetForm = () => {
    setReason('');
    setDiagnosis('');
    setWeight('');
    setTemperature('');
    setNotes('');
    setCost('');
    setRxRows([{ medication_name: '', dosage: '', duration: '', instructions: '' }]);
  };

  const updateRxRow = (idx: number, field: keyof RxRow, value: string) => {
    setRxRows((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const handleSaveConsultation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPet) return;
    if (!reason.trim() || !diagnosis.trim()) {
      setError('El motivo y el diagnóstico son obligatorios.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const consultation = await api.createConsultation({
        petId: selectedPet.id,
        branchId: profile?.branch_id ?? branches[0]?.id ?? null,
        reason: reason.trim(),
        diagnosis: diagnosis.trim(),
        weight: weight ? Number(weight) : null,
        temperature: temperature ? Number(temperature) : null,
        notes: notes.trim() || null,
        cost: cost ? Number(cost) : 0,
      });
      const validRows = rxRows.filter(
        (r) => r.medication_name.trim() && r.dosage.trim() && r.duration.trim()
      );
      for (const row of validRows) {
        await api.createPrescription({
          consultationId: consultation.id,
          petId: selectedPet.id,
          medicationName: row.medication_name.trim(),
          dosage: row.dosage.trim(),
          duration: row.duration.trim(),
          instructions: row.instructions.trim() || null,
        });
      }
      resetForm();
      setSuccess('Consulta guardada. El cliente ya puede ver el diagnóstico y la receta.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la consulta.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOwnerId || !newName.trim()) {
      setError('Selecciona un dueño y escribe el nombre de la mascota.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const created = await api.createPet({
        ownerId: newOwnerId,
        name: newName.trim(),
        species: newSpecies,
        breed: newBreed.trim() || null,
        age: newAge ? Number(newAge) : null,
        weight: newWeight ? Number(newWeight) : null,
        allergies: newAllergies.trim()
          ? newAllergies.split(',').map((s) => s.trim()).filter(Boolean)
          : null,
        medicalNotes: newNotes.trim() || null,
      });
      setShowPetForm(false);
      setNewOwnerId('');
      setNewName('');
      setNewBreed('');
      setNewAge('');
      setNewWeight('');
      setNewAllergies('');
      setNewNotes('');
      setSuccess('Mascota registrada.');
      await loadAll();
      setSelectedPetId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la mascota.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-xs font-black uppercase">Cargando expedientes...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Historia clínica real</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Expedientes Clínicos</h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5">
            {pets.length} mascota(s) registrada(s) · diagnósticos y recetas visibles para el cliente.
          </p>
        </div>
        <Button3D variant="blue" size="sm" onClick={() => setShowPetForm(!showPetForm)} icon={<Plus className="w-4 h-4" />}>
          Nueva mascota
        </Button3D>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {success}
        </div>
      )}

      {showPetForm && (
        <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-black text-slate-900">Registrar mascota para un cliente</h2>
            <button onClick={() => setShowPetForm(false)} className="text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleCreatePet} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Dueño</label>
              <select
                value={newOwnerId}
                onChange={(e) => setNewOwnerId(e.target.value)}
                className="w-full mt-1 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800"
              >
                <option value="">Selecciona un cliente...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name} · {c.email}</option>
                ))}
              </select>
            </div>
            <Input3D label="Nombre" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Especie</label>
              <select
                value={newSpecies}
                onChange={(e) => setNewSpecies(e.target.value)}
                className="w-full mt-1 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800"
              >
                {SPECIES_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <Input3D label="Raza" value={newBreed} onChange={(e) => setNewBreed(e.target.value)} />
            <Input3D label="Edad (años)" type="number" value={newAge} onChange={(e) => setNewAge(e.target.value)} />
            <Input3D label="Peso (kg)" type="number" step="0.1" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} />
            <Input3D label="Alergias (separadas por coma)" value={newAllergies} onChange={(e) => setNewAllergies(e.target.value)} />
            <Input3D label="Notas médicas" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} />
            <div className="md:col-span-2 flex justify-end">
              <Button3D type="submit" variant="blue" size="sm" disabled={saving}>
                {saving ? 'Guardando...' : 'Guardar mascota'}
              </Button3D>
            </div>
          </form>
        </Card3D>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pets list */}
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-4 flex flex-col gap-3 lg:max-h-[75vh]">
          <Input3D
            icon={<Search className="w-4 h-4 text-slate-400" />}
            placeholder="Buscar mascota o dueño..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-col gap-2 overflow-y-auto pr-1">
            {filteredPets.length === 0 ? (
              <div className="text-center py-8">
                <Dog className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-black text-slate-600 mt-2">No hay mascotas</p>
                <p className="text-[10px] font-semibold text-slate-400 mt-1">
                  Los clientes crean sus mascotas al completar el onboarding.
                </p>
              </div>
            ) : (
              filteredPets.map((pet) => {
                const owner = ownerMap.get(pet.owner_id);
                const isSelected = selectedPet?.id === pet.id;
                return (
                  <button
                    key={pet.id}
                    onClick={() => setSelectedPetId(pet.id)}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl border-2 text-left transition ${
                      isSelected ? 'bg-pawsBlue-50 border-pawsBlue-500' : 'bg-white border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <PetImage src={pet.photo_url} alt={pet.name} className="w-11 h-11 rounded-2xl" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{pet.name}</p>
                      <p className="text-[10px] font-bold text-slate-500 truncate">
                        {api.speciesLabel(pet.species)} · {owner?.full_name ?? 'Sin dueño'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card3D>

        {/* Detail */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          {!selectedPet ? (
            <Card3D interactive={false} className="bg-white border-2 border-dashed border-slate-200 text-center py-16">
              <FileText className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700 mt-3">Selecciona una mascota</p>
              <p className="text-[11px] font-semibold text-slate-500">O registra la primera mascota para un cliente.</p>
            </Card3D>
          ) : (
            <>
              {/* Pet header */}
              <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
                <div className="flex flex-col sm:flex-row gap-4">
                  <PetImage
                    src={selectedPet.photo_url}
                    alt={selectedPet.name}
                    className="w-24 h-24 rounded-3xl"
                    iconClassName="w-10 h-10 text-pawsBlue-400"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-black text-slate-900">{selectedPet.name}</h2>
                      <Badge3D variant="blue">{api.speciesLabel(selectedPet.species)}</Badge3D>
                      {selectedPet.breed && <Badge3D variant="slate">{selectedPet.breed}</Badge3D>}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-[11px] font-bold text-slate-600">
                      <span className="flex items-center gap-1.5"><Weight className="w-3.5 h-3.5 text-slate-400" /> {selectedPet.weight ? `${selectedPet.weight} kg` : 'Sin peso'}</span>
                      <span className="flex items-center gap-1.5"><Syringe className="w-3.5 h-3.5 text-slate-400" /> {selectedPet.age ? `${selectedPet.age} años` : 'Sin edad'}</span>
                      <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-slate-400" /> {selectedOwner?.full_name ?? 'Sin dueño'}</span>
                      {selectedOwner?.phone && (
                        <a href={`tel:${selectedOwner.phone}`} className="flex items-center gap-1.5 text-pawsBlue-600">
                          <Phone className="w-3.5 h-3.5" /> {selectedOwner.phone}
                        </a>
                      )}
                    </div>
                    {selectedOwner?.email && (
                      <p className="text-[10px] font-bold text-slate-500 mt-1 flex items-center gap-1.5">
                        <Mail className="w-3 h-3" /> {selectedOwner.email}
                      </p>
                    )}
                    {selectedPet.allergies && selectedPet.allergies.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="text-[10px] font-black uppercase text-rose-500">Alergias:</span>
                        {selectedPet.allergies.map((alg, i) => (
                          <Badge3D key={i} variant="pink" className="text-[9px]">{alg}</Badge3D>
                        ))}
                      </div>
                    )}
                    {selectedPet.medical_notes && (
                      <p className="text-[11px] font-semibold text-slate-500 mt-2 bg-slate-50 rounded-xl p-2.5">
                        {selectedPet.medical_notes}
                      </p>
                    )}
                  </div>
                </div>
              </Card3D>

              {/* Health carnet: vaccines & dewormings */}
              <PetCarnetPanel
                pet={selectedPet}
                ownerName={selectedOwner?.full_name ?? null}
                ownerPhone={selectedOwner?.phone ?? null}
                canEdit={canEditClinical}
                onChanged={() => void refreshNotifications()}
              />

              {/* New consultation */}
              {canEditClinical && (
                <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
                    <Stethoscope className="w-4 h-4 text-pawsBlue-500" /> Nueva consulta
                  </h3>
                  <form onSubmit={handleSaveConsultation} className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <Input3D label="Motivo de consulta *" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej. Revisión general, vacunación..." />
                      <Input3D label="Diagnóstico *" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="Ej. Otitis externa leve" />
                      <Input3D label="Peso (kg)" type="number" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} icon={<Weight className="w-4 h-4" />} />
                      <Input3D label="Temperatura (°C)" type="number" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} icon={<Thermometer className="w-4 h-4" />} />
                      <Input3D label="Costo de consulta (MXN)" type="number" step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} />
                      <Input3D label="Notas adicionales" value={notes} onChange={(e) => setNotes(e.target.value)} />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                          <Pill className="w-3.5 h-3.5" /> Receta (opcional)
                        </p>
                        <button
                          type="button"
                          onClick={() => setRxRows((prev) => [...prev, { medication_name: '', dosage: '', duration: '', instructions: '' }])}
                          className="text-[10px] font-black text-pawsBlue-600 flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Agregar medicamento
                        </button>
                      </div>
                      <div className="flex flex-col gap-2">
                        {rxRows.map((row, idx) => (
                          <div key={idx} className="grid grid-cols-1 md:grid-cols-4 gap-2 bg-slate-50 rounded-2xl p-2.5 border border-slate-100">
                            <Input3D placeholder="Medicamento" value={row.medication_name} onChange={(e) => updateRxRow(idx, 'medication_name', e.target.value)} />
                            <Input3D placeholder="Dosis (ej. 1 tableta c/12h)" value={row.dosage} onChange={(e) => updateRxRow(idx, 'dosage', e.target.value)} />
                            <Input3D placeholder="Duración (ej. 7 días)" value={row.duration} onChange={(e) => updateRxRow(idx, 'duration', e.target.value)} />
                            <div className="flex items-center gap-2">
                              <Input3D placeholder="Indicaciones" value={row.instructions} onChange={(e) => updateRxRow(idx, 'instructions', e.target.value)} />
                              {rxRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setRxRows((prev) => prev.filter((_, i) => i !== idx))}
                                  className="w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button3D
                        type="submit"
                        variant="blue"
                        size="sm"
                        disabled={saving}
                        icon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                      >
                        {saving ? 'Guardando...' : 'Guardar consulta y receta'}
                      </Button3D>
                    </div>
                  </form>
                </Card3D>
              )}

              {/* History */}
              <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-pawsBlue-500" /> Historial clínico ({petConsultations.length})
                </h3>
                {petConsultations.length === 0 ? (
                  <p className="text-xs font-bold text-slate-500 text-center py-6">
                    Aún no hay consultas registradas para {selectedPet.name}.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {petConsultations.map((c) => {
                      const rxs = petPrescriptions.filter((r) => r.consultation_id === c.id);
                      return (
                        <div key={c.id} className="border border-slate-100 rounded-2xl p-3.5 bg-slate-50/50">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-black text-slate-900">{c.reason}</p>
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
                          {rxs.length > 0 && (
                            <div className="mt-2 flex flex-col gap-1.5">
                              {rxs.map((rx) => (
                                <div key={rx.id} className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 flex items-start gap-2">
                                  <Pill className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                  <div>
                                    <p className="text-[11px] font-black text-slate-800">{rx.medication_name}</p>
                                    <p className="text-[10px] font-bold text-slate-600">{rx.dosage} · {rx.duration}</p>
                                    {rx.instructions && <p className="text-[10px] font-semibold text-slate-500">{rx.instructions}</p>}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card3D>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminPetsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24 gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-xs font-black uppercase">Cargando...</span>
        </div>
      }
    >
      <PetsContent />
    </Suspense>
  );
}
