'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { AppointmentsProvider, useAppointments } from '@/lib/AppointmentsContext';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import {
  Dog,
  Search,
  Plus,
  FileText,
  Pill,
  User,
  Phone,
  Weight,
  Syringe,
  X,
  Mail,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  Calendar,
  Sparkles,
  Camera,
  Thermometer,
  Clock,
  Check
} from 'lucide-react';

interface Prescription {
  name: string;
  dosage: string;
  duration: string;
  status: string;
}

interface MedicalRecord {
  date: string;
  vet: string;
  reason: string;
  diagnosis: string;
  weight?: string;
  temperature?: string;
}

interface PetExpediente {
  id: string;
  name: string;
  species: 'dog' | 'cat' | 'bird' | 'other';
  breed: string;
  age: string;
  weight: string;
  ownerName: string;
  phone: string;
  email: string;
  address?: string;
  photoUrl: string;
  allergies: string[];
  lastConsultation: string;
  prescriptions: Prescription[];
  medicalHistory: MedicalRecord[];
}

function AdminPetsContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get('petId');
  const openNewModal = searchParams.get('openNew') === 'true';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPet, setSelectedPet] = useState<PetExpediente | null>(null);

  // Muestras de expedientes
  const [petsList, setPetsList] = useState<PetExpediente[]>([
    {
      id: '1',
      name: 'Max',
      species: 'dog',
      breed: 'Golden Retriever',
      age: '3 años',
      weight: '28.5 kg',
      ownerName: 'Carlos Mendoza',
      phone: '+52 55 1234 5678',
      email: 'carlos@gmail.com',
      address: 'Av. Insurgentes Sur #1204, Del Valle, CDMX',
      photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
      allergies: ['Penicilina'],
      lastConsultation: '12 Enero 2026',
      prescriptions: [
        { name: 'Amoxicilina + Ac. Clavulánico', dosage: '1 tab / 12 hrs', duration: '7 días', status: 'Activa' }
      ],
      medicalHistory: [
        { date: '12 Ene 2026', vet: 'Dr. Roberto Silva', reason: 'Infección leve en oído derecho', diagnosis: 'Otitis externa leve', weight: '28.5 kg', temperature: '38.5°C' }
      ]
    },
    {
      id: '2',
      name: 'Michi',
      species: 'cat',
      breed: 'Persa Blanco',
      age: '2 años',
      weight: '4.2 kg',
      ownerName: 'Laura Gómez',
      phone: '+52 55 9876 5432',
      email: 'laura@gmail.com',
      address: 'Plaza Satélite Local 45, Naucalpan',
      photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
      allergies: ['Ninguna conocida'],
      lastConsultation: '20 Diciembre 2025',
      prescriptions: [],
      medicalHistory: [
        { date: '20 Dic 2025', vet: 'Dra. Elena Ramos', reason: 'Limpieza dental y Profilaxis', diagnosis: 'Sana post-profilaxis', weight: '4.2 kg', temperature: '38.2°C' }
      ]
    }
  ]);

  // WIZARD "NUEVO EXPEDIENTE" STATE
  const [showCreateWizard, setShowCreateWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);

  // Step 1: Owner Info & Anti-duplicate State
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerLocation, setOwnerLocation] = useState<DireccionCompleta>({
    formatted_address: 'Av. Insurgentes Sur #1204, Del Valle, CDMX',
    lat: 19.3824,
    lng: -99.1762
  });

  // Step 2: Pet Info State
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState<'dog' | 'cat' | 'bird' | 'other'>('dog');
  const [breed, setBreed] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400');

  // Step 3: Initial Medical Record State
  const [initialReason, setInitialReason] = useState('Consulta General Inicial');
  const [initialDiagnosis, setInitialDiagnosis] = useState('Paciente sano en revisión preventiva.');
  const [initialMedication, setInitialMedication] = useState('');

  // STATE FOR SUB-MODALS INSIDE PET EXPEDIENTE
  const [showNewConsultationModal, setShowNewConsultationModal] = useState(false);
  const [showNewPrescriptionModal, setShowNewPrescriptionModal] = useState(false);

  // Form State: Add Consultation
  const [consultReason, setConsultReason] = useState('');
  const [consultDiagnosis, setConsultDiagnosis] = useState('');
  const [consultVet, setConsultVet] = useState('Dr. Roberto Silva');
  const [consultWeight, setConsultWeight] = useState('');
  const [consultTemp, setConsultTemp] = useState('38.5');

  // Form State: Add Prescription
  const [rxMedication, setRxMedication] = useState('');
  const [rxDosage, setRxDosage] = useState('');
  const [rxDuration, setRxDuration] = useState('7 días');

  // Anti-Duplicate Lookup
  const existingOwnerMatch = petsList.find(p =>
    (ownerEmail && p.email.toLowerCase() === ownerEmail.trim().toLowerCase()) ||
    (ownerPhone && p.phone.replaceAll(' ', '') === ownerPhone.replaceAll(' ', ''))
  );

  // Auto-open modal if ?petId= or ?openNew=true is present in URL
  useEffect(() => {
    if (initialPetId) {
      const pet = petsList.find(p => p.id === initialPetId);
      if (pet) setSelectedPet(pet);
    }
    if (openNewModal) {
      setShowCreateWizard(true);
    }
  }, [initialPetId, openNewModal]);

  // When an existing owner match is found, auto-fill owner details
  useEffect(() => {
    if (existingOwnerMatch && !ownerName) {
      setOwnerName(existingOwnerMatch.ownerName);
    }
  }, [existingOwnerMatch]);

  const handleFinishWizard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!petName) return;

    const newPet: PetExpediente = {
      id: `${Date.now()}`,
      name: petName,
      species: species,
      breed: breed || (species === 'dog' ? 'Mestizo' : 'Criollo'),
      age: age || '1 año',
      weight: weight ? `${weight} kg` : '10 kg',
      ownerName: existingOwnerMatch ? existingOwnerMatch.ownerName : ownerName || 'Cliente General',
      phone: existingOwnerMatch ? existingOwnerMatch.phone : ownerPhone || '+52 55 0000 0000',
      email: existingOwnerMatch ? existingOwnerMatch.email : ownerEmail || 'cliente@vetcare.com',
      address: ownerLocation.formatted_address || 'Dirección Registrada',
      photoUrl: photoUrl,
      allergies: allergiesText ? allergiesText.split(',').map(s => s.trim()) : ['Ninguna conocida'],
      lastConsultation: 'Hoy (Ahora)',
      prescriptions: initialMedication ? [
        { name: initialMedication, dosage: 'Según indicación', duration: '5 días', status: 'Activa' }
      ] : [],
      medicalHistory: [
        { date: 'Hoy (Ahora)', vet: 'Dr. Roberto Silva', reason: initialReason, diagnosis: initialDiagnosis, weight: weight ? `${weight} kg` : '10 kg', temperature: '38.5°C' }
      ]
    };

    setPetsList([newPet, ...petsList]);
    setShowCreateWizard(false);
    setSelectedPet(newPet);

    // Reset Wizard
    setWizardStep(1);
    setOwnerName('');
    setOwnerPhone('');
    setOwnerEmail('');
    setPetName('');
    setBreed('');
    setAge('');
    setWeight('');
    setAllergiesText('');
  };

  // Add a new consultation entry to selectedPet
  const handleAddConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPet || !consultReason || !consultDiagnosis) return;

    const newRecord: MedicalRecord = {
      date: 'Hoy (29 Jul)',
      vet: consultVet,
      reason: consultReason,
      diagnosis: consultDiagnosis,
      weight: consultWeight ? `${consultWeight} kg` : selectedPet.weight,
      temperature: consultTemp ? `${consultTemp}°C` : '38.5°C'
    };

    const updatedPet: PetExpediente = {
      ...selectedPet,
      weight: consultWeight ? `${consultWeight} kg` : selectedPet.weight,
      lastConsultation: 'Hoy (29 Jul)',
      medicalHistory: [newRecord, ...selectedPet.medicalHistory]
    };

    setSelectedPet(updatedPet);
    setPetsList(petsList.map(p => p.id === updatedPet.id ? updatedPet : p));
    setShowNewConsultationModal(false);

    // Reset Form
    setConsultReason('');
    setConsultDiagnosis('');
    setConsultWeight('');
  };

  // Add a new prescription entry to selectedPet
  const handleAddPrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPet || !rxMedication) return;

    const newRx: Prescription = {
      name: rxMedication,
      dosage: rxDosage || '1 toma / 12 hrs',
      duration: rxDuration,
      status: 'Activa'
    };

    const updatedPet: PetExpediente = {
      ...selectedPet,
      prescriptions: [newRx, ...selectedPet.prescriptions]
    };

    setSelectedPet(updatedPet);
    setPetsList(petsList.map(p => p.id === updatedPet.id ? updatedPet : p));
    setShowNewPrescriptionModal(false);

    // Reset Form
    setRxMedication('');
    setRxDosage('');
  };

  const filteredPets = petsList.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8 pb-10 font-sans">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Dog className="w-8 h-8 text-pawsBlue-600" /> Expedientes Clínicos
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Alta de clientes, registros de consultas, recetas médicas y prevención anti-duplicados.
          </p>
        </div>

        <Button3D variant="blue" icon={<Plus className="w-4 h-4" />} onClick={() => setShowCreateWizard(true)}>
          Nuevo Expediente
        </Button3D>
      </div>

      <Card3D className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
        <Input3D
          icon={<Search className="w-5 h-5" />}
          placeholder="Buscar por nombre de mascota, dueño o correo..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Card3D>

      {/* Pets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPets.map((pet) => (
          <Card3D key={pet.id} className="bg-white border border-slate-100 flex flex-col justify-between gap-5 p-5 rounded-[28px] shadow-clean-card">
            <div className="flex items-start gap-4">
              <img src={pet.photoUrl} alt={pet.name} className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-100 shadow-sm shrink-0" />

              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-slate-900 truncate">{pet.name}</h3>
                  <Badge3D variant="blue" className="text-[9px] uppercase">{pet.species}</Badge3D>
                </div>
                <span className="text-xs font-bold text-slate-500 truncate mt-0.5">{pet.breed}</span>
                <div className="flex items-center gap-3 text-xs text-slate-600 font-semibold mt-1">
                  <span>{pet.age}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1"><Weight className="w-3 h-3" /> {pet.weight}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs flex flex-col gap-1.5 font-bold">
              <div className="flex items-center justify-between text-slate-700">
                <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> Dueño:</span>
                <span className="text-slate-900">{pet.ownerName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Correo:</span>
                <span className="text-slate-900 truncate max-w-[140px]">{pet.email}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Tel:</span>
                <span className="text-pawsBlue-600">{pet.phone}</span>
              </div>
            </div>

            <Button3D variant="outline" fullWidth size="sm" icon={<FileText className="w-4 h-4" />} onClick={() => setSelectedPet(pet)}>
              Ver Expediente Completo
            </Button3D>
          </Card3D>
        ))}
      </div>

      {/* MODAL WIZARD: DAR DE ALTA NUEVO EXPEDIENTE */}
      {showCreateWizard && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white max-w-2xl w-full p-6 md:p-8 flex flex-col gap-6 rounded-[32px] shadow-2xl border-2 border-slate-100 my-8">

            {/* Modal Header & Progress Indicator */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                  <Plus className="w-6 h-6 text-pawsBlue-600" /> Dar de Alta Nuevo Expediente
                </h2>
                <p className="text-xs text-slate-500 font-bold mt-0.5">
                  {wizardStep === 1 && 'Paso 1: Identificación del Dueño y Búsqueda Anti-Duplicados'}
                  {wizardStep === 2 && 'Paso 2: Registro General del Paciente (Mascota)'}
                  {wizardStep === 3 && 'Paso 3: Diagnóstico e Historial Clínico Inicial'}
                </p>
              </div>

              <button onClick={() => setShowCreateWizard(false)} className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step Progress Bar */}
            <div className="flex items-center justify-between gap-2">
              <div className={`h-2 flex-1 rounded-full transition-all ${wizardStep >= 1 ? 'bg-pawsBlue-500' : 'bg-slate-200'}`} />
              <div className={`h-2 flex-1 rounded-full transition-all ${wizardStep >= 2 ? 'bg-pawsBlue-500' : 'bg-slate-200'}`} />
              <div className={`h-2 flex-1 rounded-full transition-all ${wizardStep >= 3 ? 'bg-pawsBlue-500' : 'bg-slate-200'}`} />
            </div>

            {/* PASO 1: DATOS DEL DUEÑO & ANTI-DUPLICADO */}
            {wizardStep === 1 && (
              <form onSubmit={(e) => { e.preventDefault(); setWizardStep(2); }} className="flex flex-col gap-4 animate-in fade-in duration-200">

                <div className="grid grid-cols-2 gap-3">
                  <Input3D
                    label="Correo Electrónico del Cliente"
                    type="email"
                    required
                    icon={<Mail className="w-5 h-5 text-slate-400" />}
                    placeholder="carlos@gmail.com"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                  />

                  <Input3D
                    label="Teléfono WhatsApp"
                    type="tel"
                    required
                    icon={<Phone className="w-5 h-5 text-slate-400" />}
                    placeholder="+52 55 1234 5678"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                  />
                </div>

                {/* BANNER DETECTOR ANTI-DUPLICADOS */}
                {existingOwnerMatch ? (
                  <div className="bg-emerald-50 border-2 border-emerald-200 p-4 rounded-2xl flex items-center gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <span className="text-xs font-black text-emerald-900 block">✓ Cliente Identificado en Sistema: {existingOwnerMatch.ownerName}</span>
                      <span className="text-[11px] text-emerald-700 font-bold block mt-0.5">
                        La nueva mascota se asociará a la cuenta existente de {existingOwnerMatch.ownerName} sin duplicar el registro del cliente.
                      </span>
                    </div>
                  </div>
                ) : (
                  <Input3D
                    label="Nombre Completo del Dueño"
                    required
                    icon={<User className="w-5 h-5 text-slate-400" />}
                    placeholder="Ej. Carlos Mendoza"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                  />
                )}

                {/* GOOGLE PLACES MAPA DE DIRECCION */}
                <BuscadorDireccionMaps
                  label="Dirección y Posición GPS para Entregas y Visitas"
                  centroInicial={{ lat: ownerLocation.lat || 19.3824, lng: ownerLocation.lng || -99.1762 }}
                  onChange={(loc) => setOwnerLocation(loc)}
                  alturaMapa={200}
                />

                <div className="flex justify-end gap-3 pt-2">
                  <Button3D type="button" variant="ghost" onClick={() => setShowCreateWizard(false)}>Cancelar</Button3D>
                  <Button3D type="submit" variant="blue" icon={<ArrowRight className="w-4 h-4" />}>
                    Siguiente: Registrar Mascota
                  </Button3D>
                </div>
              </form>
            )}

            {/* PASO 2: DATOS DEL PACIENTE (MASCOTA) */}
            {wizardStep === 2 && (
              <form onSubmit={(e) => { e.preventDefault(); setWizardStep(3); }} className="flex flex-col gap-4 animate-in fade-in duration-200">

                <div className="flex items-center gap-4 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                  <img src={photoUrl} alt="Pet Avatar" className="w-16 h-16 rounded-2xl object-cover border-2 border-pawsBlue-500 shadow-sm shrink-0" />
                  <div className="flex flex-col gap-1 flex-1">
                    <span className="text-xs font-black text-slate-800">Fotografía del Paciente</span>
                    <Input3D
                      placeholder="URL de foto o imagen..."
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Especie</label>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setSpecies('dog')}
                      className={`p-2.5 rounded-2xl border-2 font-black text-xs transition-all ${
                        species === 'dog' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      🐶 Perro
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpecies('cat')}
                      className={`p-2.5 rounded-2xl border-2 font-black text-xs transition-all ${
                        species === 'cat' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      🐱 Gato
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpecies('bird')}
                      className={`p-2.5 rounded-2xl border-2 font-black text-xs transition-all ${
                        species === 'bird' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      🦜 Ave
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpecies('other')}
                      className={`p-2.5 rounded-2xl border-2 font-black text-xs transition-all ${
                        species === 'other' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      🐹 Otro
                    </button>
                  </div>
                </div>

                <Input3D
                  label="Nombre de la Mascota"
                  required
                  icon={<Dog className="w-5 h-5 text-slate-400" />}
                  placeholder="Ej. Max"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                />

                <div className="grid grid-cols-3 gap-3">
                  <Input3D label="Raza" placeholder="Golden, Mestizo..." value={breed} onChange={(e) => setBreed(e.target.value)} />
                  <Input3D label="Edad" placeholder="2 años" value={age} onChange={(e) => setAge(e.target.value)} />
                  <Input3D label="Peso (kg)" placeholder="15.4 kg" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </div>

                <Input3D
                  label="Alergias o Condiciones Médicas Conocidas"
                  placeholder="Penicilina, Polvo, Alimentos..."
                  value={allergiesText}
                  onChange={(e) => setAllergiesText(e.target.value)}
                />

                <div className="flex gap-3 pt-2">
                  <Button3D type="button" variant="ghost" onClick={() => setWizardStep(1)}>Atrás</Button3D>
                  <Button3D type="submit" variant="blue" fullWidth icon={<ArrowRight className="w-4 h-4" />}>
                    Siguiente: Consulta Inicial
                  </Button3D>
                </div>
              </form>
            )}

            {/* PASO 3: HISTORIAL CLINICO / PRIMERA CONSULTA */}
            {wizardStep === 3 && (
              <form onSubmit={handleFinishWizard} className="flex flex-col gap-4 animate-in fade-in duration-200">

                <Input3D
                  label="Motivo de la Consulta Inicial"
                  required
                  icon={<Stethoscope className="w-5 h-5 text-slate-400" />}
                  placeholder="Ej. Check-up preventivo / Primera desparasitación"
                  value={initialReason}
                  onChange={(e) => setInitialReason(e.target.value)}
                />

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Diagnóstico Inicial</label>
                  <textarea
                    rows={3}
                    className="w-full text-xs font-bold bg-white border-2 border-slate-200 rounded-2xl p-3 text-slate-800 focus:border-pawsBlue-500 focus:outline-none"
                    placeholder="Descripción médica inicial del paciente..."
                    value={initialDiagnosis}
                    onChange={(e) => setInitialDiagnosis(e.target.value)}
                  />
                </div>

                <Input3D
                  label="Medicamento / Vacuna Aplicada (Opcional)"
                  icon={<Pill className="w-5 h-5 text-slate-400" />}
                  placeholder="Ej. Simparica Trio 10kg / Vacuna Quintuple"
                  value={initialMedication}
                  onChange={(e) => setInitialMedication(e.target.value)}
                />

                <div className="flex gap-3 pt-2">
                  <Button3D type="button" variant="ghost" onClick={() => setWizardStep(2)}>Atrás</Button3D>
                  <Button3D type="submit" variant="green" fullWidth icon={<ShieldCheck className="w-4 h-4" />}>
                    Completar & Generar Expediente
                  </Button3D>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

      {/* Modal / Drawer Expediente Completo Seleccionado */}
      {selectedPet && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card3D className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 rounded-[32px] shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                <img src={selectedPet.photoUrl} alt={selectedPet.name} className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200 shadow-sm" />
                <div>
                  <h2 className="text-2xl font-black text-slate-900">{selectedPet.name}</h2>
                  <p className="text-xs text-slate-500 font-bold">{selectedPet.breed} • {selectedPet.age} • {selectedPet.weight}</p>
                </div>
              </div>
              <button onClick={() => setSelectedPet(null)} className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Datos del Dueño Sincronizado */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col gap-2 text-xs font-bold text-slate-700">
              <span className="text-slate-900 uppercase font-black tracking-wide flex items-center gap-1.5 text-[11px]">
                <User className="w-4 h-4 text-pawsBlue-600" /> Información del Propietario Sincronizado
              </span>
              <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-2 mt-1">
                <span>Dueño: <strong className="text-slate-900">{selectedPet.ownerName}</strong></span>
                <span>Teléfono: <strong className="text-pawsBlue-600">{selectedPet.phone}</strong></span>
                <span>Correo: <strong className="text-slate-900">{selectedPet.email}</strong></span>
                <span>Dirección: <strong className="text-slate-900">{selectedPet.address || 'Registrada en mapa'}</strong></span>
              </div>
            </div>

            {/* SECCION DE ACCIONES CLINICAS RAPIDAS (NUEVA CONSULTA Y NUEVA RECETA) */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-pawsBlue-600" /> Historial de Consultas Médicas
              </h3>
              <div className="flex items-center gap-2">
                <Button3D variant="blue" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={() => setShowNewConsultationModal(true)}>
                  Registrar Consulta
                </Button3D>
                <Button3D variant="amber" size="sm" icon={<Pill className="w-3.5 h-3.5" />} onClick={() => setShowNewPrescriptionModal(true)}>
                  Emitir Receta
                </Button3D>
              </div>
            </div>

            {/* LISTA DE CONSULTAS REGISTRADAS */}
            <div className="flex flex-col gap-3">
              {selectedPet.medicalHistory.map((h: any, idx: number) => (
                <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs font-bold border-b border-slate-200 pb-2">
                    <span className="text-pawsBlue-600 font-extrabold flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {h.date}</span>
                    <span className="text-slate-600">{h.vet}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                    <span className="text-slate-900 font-extrabold">Motivo: {h.reason}</span>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono">
                      {h.weight && <span>⚖️ {h.weight}</span>}
                      {h.temperature && <span>🌡️ {h.temperature}</span>}
                    </div>
                  </div>
                  <p className="text-xs font-medium text-slate-700 bg-white p-2.5 rounded-xl border border-slate-100">
                    <strong>Diagnóstico / Tratamiento:</strong> {h.diagnosis}
                  </p>
                </div>
              ))}
            </div>

            {/* SECCION DE RECETAS Y TRATAMIENTOS ACTIVOS */}
            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <Pill className="w-5 h-5 text-amber-500" /> Recetas & Tratamientos Activos ({selectedPet.prescriptions.length})
                </h3>
              </div>

              {selectedPet.prescriptions.length === 0 ? (
                <p className="text-xs font-bold text-slate-400 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">Sin tratamientos activos actualmente</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedPet.prescriptions.map((rx, idx) => (
                    <div key={idx} className="bg-amber-50/60 border border-amber-200 p-3.5 rounded-2xl flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs text-amber-950">{rx.name}</span>
                        <Badge3D variant="amber" className="text-[9px]">{rx.status}</Badge3D>
                      </div>
                      <span className="text-xs font-bold text-slate-700">Dosis: {rx.dosage}</span>
                      <span className="text-[10px] font-semibold text-slate-500">Duración: {rx.duration}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </Card3D>
        </div>
      )}

      {/* SUB-MODAL: REGISTRAR NUEVA CONSULTA / SEGUIMIENTO */}
      {showNewConsultationModal && selectedPet && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-pawsBlue-600" /> Registrar Consulta para {selectedPet.name}
                </h3>
                <p className="text-xs text-slate-500 font-bold">Captura de revisión médica, constantes y tratamiento.</p>
              </div>
              <button onClick={() => setShowNewConsultationModal(false)} className="text-slate-400 hover:text-slate-600 font-black">✕</button>
            </div>

            <form onSubmit={handleAddConsultation} className="flex flex-col gap-4">
              <Input3D
                label="Motivo de la Consulta / Síntomas"
                required
                icon={<FileText className="w-5 h-5 text-slate-400" />}
                placeholder="Ej. Revisión post-operatoria / Vacuna de refuerzo"
                value={consultReason}
                onChange={(e) => setConsultReason(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Peso Actual (kg)"
                  icon={<Weight className="w-5 h-5 text-slate-400" />}
                  placeholder="Ej. 28.5"
                  value={consultWeight}
                  onChange={(e) => setConsultWeight(e.target.value)}
                />
                <Input3D
                  label="Temperatura (°C)"
                  icon={<Thermometer className="w-5 h-5 text-slate-400" />}
                  placeholder="38.5"
                  value={consultTemp}
                  onChange={(e) => setConsultTemp(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black text-slate-700 uppercase">Diagnóstico Médico & Indicaciones</label>
                <textarea
                  rows={3}
                  required
                  className="w-full text-xs font-bold bg-white border-2 border-slate-200 rounded-2xl p-3 text-slate-800 focus:border-pawsBlue-500 focus:outline-none"
                  placeholder="Diagnóstico clínico, respuesta al tratamiento y recomendaciones..."
                  value={consultDiagnosis}
                  onChange={(e) => setConsultDiagnosis(e.target.value)}
                />
              </div>

              <div className="flex gap-2 mt-2">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowNewConsultationModal(false)}>Cancelar</Button3D>
                <Button3D type="submit" variant="blue" fullWidth icon={<Check className="w-4 h-4" />}>Guardar Consulta</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUB-MODAL: EMITIR NUEVA RECETA / TRATAMIENTO */}
      {showNewPrescriptionModal && selectedPet && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Pill className="w-5 h-5 text-amber-500" /> Emitir Receta para {selectedPet.name}
                </h3>
                <p className="text-xs text-slate-500 font-bold">Prescripción médica activa visible en el carnet del cliente.</p>
              </div>
              <button onClick={() => setShowNewPrescriptionModal(false)} className="text-slate-400 hover:text-slate-600 font-black">✕</button>
            </div>

            <form onSubmit={handleAddPrescription} className="flex flex-col gap-4">
              <Input3D
                label="Nombre del Medicamento / Fármaco"
                required
                icon={<Pill className="w-5 h-5 text-slate-400" />}
                placeholder="Ej. Ketoconazol 250ml / Simparica Trio"
                value={rxMedication}
                onChange={(e) => setRxMedication(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Dosis & Frecuencia"
                  required
                  placeholder="Ej. 1 pastilla c/ 12 hrs"
                  value={rxDosage}
                  onChange={(e) => setRxDosage(e.target.value)}
                />
                <Input3D
                  label="Duración del Tratamiento"
                  placeholder="Ej. 7 días"
                  value={rxDuration}
                  onChange={(e) => setRxDuration(e.target.value)}
                />
              </div>

              <div className="flex gap-2 mt-2">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowNewPrescriptionModal(false)}>Cancelar</Button3D>
                <Button3D type="submit" variant="amber" fullWidth icon={<Check className="w-4 h-4" />}>Emitir Receta</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default function AdminPetsPage() {
  return (
    <AppointmentsProvider>
      <GoogleMapsProvider>
        <Suspense fallback={<div className="p-6 text-center text-slate-500 font-bold">Cargando expediente...</div>}>
          <AdminPetsContent />
        </Suspense>
      </GoogleMapsProvider>
    </AppointmentsProvider>
  );
}
