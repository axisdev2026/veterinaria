'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { Badge3D } from '@/components/ui/Badge3D';
import * as api from '@/lib/operations/api';
import { uploadImage } from '@/lib/storage/uploadImage';
import {
  agePartsFromBirthDate,
  ageYearsFromBirthDate,
  birthDateFromAge,
  formatAgeFromParts,
} from '@/lib/pets/age';
import type { PetRecord } from '@/lib/operations/types';
import { Camera, Dog, Weight, Syringe, Loader2, AlertCircle, X, Calendar, Ruler } from 'lucide-react';

const SPECIES_OPTIONS = [
  { value: 'dog', label: 'Perro', emoji: '🐶' },
  { value: 'cat', label: 'Gato', emoji: '🐱' },
  { value: 'bird', label: 'Ave', emoji: '🐦' },
  { value: 'rabbit', label: 'Conejo', emoji: '🐰' },
  { value: 'reptile', label: 'Reptil', emoji: '🦎' },
  { value: 'rodent', label: 'Roedor', emoji: '🐹' },
  { value: 'other', label: 'Otro', emoji: '🐾' },
];

const MAX_PHOTO_SIZE = 10 * 1024 * 1024;

function todayISO(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

interface AddPetModalProps {
  open: boolean;
  ownerId: string;
  onClose: () => void;
  onCreated: (pet: PetRecord) => void;
}

export default function AddPetModal({ open, ownerId, onClose, onCreated }: AddPetModalProps) {
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('dog');
  const [breed, setBreed] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [isManualAge, setIsManualAge] = useState(false);
  const [manualYears, setManualYears] = useState('0');
  const [manualMonths, setManualMonths] = useState('0');
  const [weight, setWeight] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [allergies, setAllergies] = useState('');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = () => {
    setName('');
    setSpecies('dog');
    setBreed('');
    setBirthDate('');
    setIsManualAge(false);
    setManualYears('0');
    setManualMonths('0');
    setWeight('');
    setHeightCm('');
    setAllergies('');
    setNotes('');
    setPhotoFile(null);
    setPhotoPreview('');
    setPhotoError('');
    setError(null);
  };

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const yearsNum = Math.max(0, Math.floor(parseInt(manualYears, 10) || 0));
  const monthsNum = Math.min(11, Math.max(0, Math.floor(parseInt(manualMonths, 10) || 0)));

  const finalBirthDate = useMemo(() => {
    if (isManualAge) return birthDateFromAge(yearsNum, monthsNum);
    return birthDate || null;
  }, [isManualAge, yearsNum, monthsNum, birthDate]);

  const agePreview = useMemo(() => {
    if (isManualAge) return formatAgeFromParts(yearsNum, monthsNum);
    if (!birthDate) return '';
    const parts = agePartsFromBirthDate(birthDate);
    return parts ? formatAgeFromParts(parts.years, parts.months) : '';
  }, [isManualAge, yearsNum, monthsNum, birthDate]);

  if (!open) return null;

  const handlePhoto = (file: File | null) => {
    setPhotoError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Elige un archivo de imagen (JPG, PNG, WebP, etc.).');
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setPhotoError('La foto es demasiado grande. Máximo 10 MB.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!name.trim()) {
      setError('Escribe el nombre de tu mascota.');
      return;
    }
    if (!isManualAge && !birthDate) {
      setError('Indica la fecha de nacimiento de tu mascota o activa “Ingresar edad manual”.');
      return;
    }
    if (birthDate && birthDate > todayISO()) {
      setError('La fecha de nacimiento no puede ser futura.');
      return;
    }
    if (isManualAge && (yearsNum > 40 || monthsNum < 0 || monthsNum > 11)) {
      setError('Revisa la edad manual: máximo 40 años y entre 0 y 11 meses.');
      return;
    }

    const parsedWeight = weight.trim() === '' ? null : Number.parseFloat(weight.replace(',', '.'));
    if (parsedWeight !== null && (!Number.isFinite(parsedWeight) || parsedWeight < 0 || parsedWeight > 300)) {
      setError('El peso debe ser un número entre 0 y 300 kg.');
      return;
    }

    const parsedHeight = heightCm.trim() === '' ? null : Number.parseFloat(heightCm.replace(',', '.'));
    if (parsedHeight !== null && (!Number.isFinite(parsedHeight) || parsedHeight <= 0 || parsedHeight > 300)) {
      setError('La estatura debe ser un número mayor a 0 y hasta 300 cm (puedes dejarla vacía).');
      return;
    }

    setSaving(true);
    try {
      let photoUrl: string | null = null;
      if (photoFile) {
        photoUrl = await uploadImage({ file: photoFile, userId: ownerId, kind: 'mascota' });
      }

      const allergyList = allergies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      const manualAgeNote = isManualAge ? `Edad al registro: ${agePreview}` : '';
      const medicalNotes = [manualAgeNote, notes.trim()].filter(Boolean).join('. ') || null;

      const created = await api.createPet({
        ownerId,
        name: name.trim(),
        species,
        breed: breed.trim() || null,
        age: finalBirthDate ? ageYearsFromBirthDate(finalBirthDate) : null,
        birthDate: finalBirthDate,
        weight: parsedWeight,
        heightCm: parsedHeight,
        allergies: allergyList.length > 0 ? allergyList : null,
        medicalNotes,
        photoUrl,
      });

      reset();
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la mascota.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <Card3D
        interactive={false}
        className="bg-white border border-slate-200 w-full max-w-xl rounded-t-[32px] sm:rounded-[32px] shadow-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Nueva mascota</p>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Agregar mascota</h2>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              Puedes registrar todas las mascotas que desees.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex items-center gap-3 bg-[#F6F6F8] p-3 rounded-3xl border border-slate-200/80">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-white border-2 border-slate-200 flex items-center justify-center shrink-0">
              {photoPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoPreview} alt="Vista previa" className="w-full h-full object-cover" />
              ) : (
                <Dog className="w-8 h-8 text-slate-300" />
              )}
            </div>
            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              <span className="text-xs font-black text-slate-900">Foto de tu mascota (opcional)</span>
              {photoError && <span className="text-[10px] font-bold text-rose-500">{photoError}</span>}
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handlePhoto(e.target.files?.[0] ?? null);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 text-[11px] font-black text-white bg-black px-3.5 py-1.5 rounded-full hover:bg-slate-800 transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {photoPreview ? 'Cambiar foto' : 'Subir o tomar foto'}
                </button>
                {photoPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full hover:bg-slate-100"
                  >
                    <X className="w-3.5 h-3.5" /> Quitar
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">Tipo de mascota</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SPECIES_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSpecies(option.value)}
                  className={`py-2.5 px-3 rounded-full border flex items-center justify-center gap-1.5 font-black text-xs transition-all ${
                    species === option.value
                      ? 'bg-black border-black text-white shadow-md'
                      : 'bg-[#F6F6F8] border-slate-200/80 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span className="text-base">{option.emoji}</span>
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Input3D
            label="Nombre de la mascota"
            required
            icon={<Dog className="w-4 h-4 text-slate-400" />}
            placeholder="Ej. Max"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input3D
            label="Raza (opcional)"
            placeholder="Ej. Golden Retriever, Mestizo"
            value={breed}
            onChange={(e) => setBreed(e.target.value)}
          />

          <div className="bg-[#F6F6F8] p-4 rounded-3xl border border-slate-200/80 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase flex items-center gap-1">
                <Calendar className="w-4 h-4 text-slate-600" /> Fecha de nacimiento / Edad
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-black text-slate-700">
                <input
                  type="checkbox"
                  checked={isManualAge}
                  onChange={(e) => setIsManualAge(e.target.checked)}
                  className="w-4 h-4 accent-black rounded cursor-pointer"
                />
                <span>Ingresar edad manual</span>
              </label>
            </div>

            {!isManualAge ? (
              <Input3D
                label="Fecha de nacimiento"
                type="date"
                max={todayISO()}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                required={!isManualAge}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Años"
                  type="number"
                  min={0}
                  max={40}
                  value={manualYears}
                  onChange={(e) => setManualYears(e.target.value)}
                />
                <Input3D
                  label="Meses"
                  type="number"
                  min={0}
                  max={11}
                  value={manualMonths}
                  onChange={(e) => setManualMonths(e.target.value)}
                />
              </div>
            )}

            {agePreview && (
              <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-2xl flex items-center justify-between">
                <span className="text-[11px] font-black text-emerald-950">🎂 Edad:</span>
                <Badge3D variant="green" className="text-[11px] font-black">
                  {agePreview}
                </Badge3D>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input3D
              label="Peso (kg)"
              type="number"
              inputMode="decimal"
              min={0}
              max={300}
              step="0.1"
              icon={<Weight className="w-4 h-4 text-slate-400" />}
              placeholder="28.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
            <Input3D
              label="Estatura (cm, opcional)"
              type="number"
              inputMode="decimal"
              min={0}
              max={300}
              step="0.1"
              icon={<Ruler className="w-4 h-4 text-slate-400" />}
              placeholder="Ej. 55"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>

          <Input3D
            label="Alergias (opcional, separadas por coma)"
            icon={<Syringe className="w-4 h-4 text-slate-400" />}
            placeholder="Penicilina, Polvo..."
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
          />

          <div>
            <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">
              Notas médicas (opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Ej. Es nerviosa con extraños, toma medicamento..."
              className="mt-1.5 w-full rounded-2xl bg-[#F6F6F8] border border-slate-200/80 p-3 text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-black focus:ring-4 focus:ring-black/5 resize-none"
            />
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl flex items-start gap-2 text-xs font-bold text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex gap-2.5 pt-1">
            <Button3D
              variant="outline"
              size="md"
              type="button"
              disabled={saving}
              onClick={() => {
                reset();
                onClose();
              }}
            >
              Cancelar
            </Button3D>
            <Button3D
              variant="blue"
              size="md"
              fullWidth
              type="submit"
              disabled={saving}
              icon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Dog className="w-4 h-4" />}
            >
              {saving ? 'Guardando...' : 'Registrar mascota'}
            </Button3D>
          </div>
        </form>
      </Card3D>
    </div>
  );
}
