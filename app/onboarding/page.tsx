'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import { createClient } from '@/lib/supabase/client';
import { getRoleHome } from '@/lib/auth/roles';
import { uploadImage } from '@/lib/storage/uploadImage';
import * as api from '@/lib/operations/api';
import {
  agePartsFromBirthDate,
  ageYearsFromBirthDate,
  birthDateFromAge,
  formatAgeFromParts,
} from '@/lib/pets/age';
import {
  ESTADOS,
  getMunicipios,
  findEstadoMatch,
  findMunicipioMatch,
  cleanMunicipioName,
} from '@/lib/data/mexico';
import {
  User,
  Phone,
  MapPin,
  Dog,
  Weight,
  Ruler,
  Syringe,
  CheckCircle2,
  ArrowRight,
  Camera,
  Sparkles,
  ChevronDown,
  X,
  Loader2,
  Mail,
  Home,
  MapPinned,
  Calendar,
  ShieldCheck,
  AlertCircle,
  FileText
} from 'lucide-react';

type PetSpecies = 'dog' | 'cat' | 'bird' | 'rabbit' | 'reptile' | 'rodent' | 'other';

const SPECIES_OPTIONS: { value: PetSpecies; label: string; emoji: string }[] = [
  { value: 'dog', label: 'Perro', emoji: '🐶' },
  { value: 'cat', label: 'Gato', emoji: '🐱' },
  { value: 'bird', label: 'Ave', emoji: '🐦' },
  { value: 'rabbit', label: 'Conejo', emoji: '🐰' },
  { value: 'reptile', label: 'Reptil', emoji: '🦎' },
  { value: 'rodent', label: 'Roedor', emoji: '🐹' },
  { value: 'other', label: 'Otro', emoji: '🐾' },
];

const MAX_PHOTO_SIZE = 10 * 1024 * 1024;

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  disabled?: boolean;
  required?: boolean;
}) {
  return (
    <div className="w-full flex flex-col gap-1.5">
      <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={required}
          className="w-full appearance-none py-3.5 pl-4 pr-10 rounded-2xl bg-[#F6F6F8] text-slate-950 font-bold text-sm border-1.5 border-slate-200/80 shadow-xs transition-all duration-200 outline-none focus:bg-white focus:border-black focus:ring-4 focus:ring-black/5 disabled:bg-slate-100 disabled:text-slate-400"
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </div>
  );
}

function PhotoPicker({
  label,
  hint,
  previewUrl,
  onSelect,
  onClear,
  fallbackIcon,
  error,
  disabled = false,
}: {
  label: string;
  hint?: string;
  previewUrl: string;
  onSelect: (file: File | null) => void;
  onClear: () => void;
  fallbackIcon: React.ReactNode;
  error?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-4 bg-[#F6F6F8] p-3.5 rounded-3xl border border-slate-200/80">
        <div className="w-24 h-24 aspect-square rounded-3xl overflow-hidden bg-white border-2 border-black flex items-center justify-center shrink-0 shadow-sm">
          {previewUrl ? (
            <img src={previewUrl} alt={label} className="w-full h-full object-cover object-center" />
          ) : (
            <span className="text-slate-400">{fallbackIcon}</span>
          )}
        </div>
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <span className="text-xs font-black text-slate-950">{label}</span>
          {hint && (
            <span className="text-[11px] text-slate-500 font-bold leading-tight">{hint}</span>
          )}
          <div className="flex flex-wrap gap-2 mt-1">
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              disabled={disabled}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                onSelect(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-[11px] font-black text-white bg-black border border-black px-3.5 py-1.5 rounded-full hover:bg-slate-800 transition shadow-sm active:scale-95"
            >
              <Camera className="w-3.5 h-3.5" />
              {previewUrl ? 'Cambiar foto' : 'Subir o tomar foto'}
            </button>
            {previewUrl && (
              <button
                type="button"
                disabled={disabled}
                onClick={onClear}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-full hover:bg-slate-100 transition active:scale-95"
              >
                <X className="w-3.5 h-3.5" /> Quitar
              </button>
            )}
          </div>
        </div>
      </div>
      {error && (
        <p className="text-[11px] font-bold text-rose-500" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function OnboardingContent() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  // Datos estructurados del cliente (Nombres, Apellidos, Fecha Nacimiento, CURP)
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [paternalSurname, setPaternalSurname] = useState('');
  const [maternalSurname, setMaternalSurname] = useState('');
  const [clientBirthDate, setClientBirthDate] = useState('');
  const [curp, setCurp] = useState('');
  const [phone, setPhone] = useState('');
  const [existingAvatarUrl, setExistingAvatarUrl] = useState('');
  const [clientPhotoFile, setClientPhotoFile] = useState<File | null>(null);
  const [clientPhotoPreview, setClientPhotoPreview] = useState('');
  const [clientPhotoError, setClientPhotoError] = useState('');

  // Domicilio
  const [estado, setEstado] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [colonia, setColonia] = useState('');
  const [codigoPostal, setCodigoPostal] = useState('');
  const [calle, setCalle] = useState('');
  const [numero, setNumero] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);

  // Mascota (Fecha de nacimiento + Calculadora de edad + Modo manual)
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState<PetSpecies>('dog');
  const [breed, setBreed] = useState('');
  const [petBirthDate, setPetBirthDate] = useState('');
  const [isManualPetAge, setIsManualPetAge] = useState(false);
  const [manualYears, setManualYears] = useState('0');
  const [manualMonths, setManualMonths] = useState('0');
  const [weight, setWeight] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [allergies, setAllergies] = useState('');
  const [petPhotoFile, setPetPhotoFile] = useState<File | null>(null);
  const [petPhotoPreview, setPetPhotoPreview] = useState('');
  const [petPhotoError, setPetPhotoError] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const municipiosDisponibles = useMemo(() => getMunicipios(estado), [estado]);

  const manualYearsNum = Math.max(0, Math.floor(parseInt(manualYears, 10) || 0));
  const manualMonthsNum = Math.min(11, Math.max(0, Math.floor(parseInt(manualMonths, 10) || 0)));

  // Calculadora automática de edad en tiempo real (Años y Meses)
  const calculatedPetAgeString = useMemo(() => {
    if (isManualPetAge) return formatAgeFromParts(manualYearsNum, manualMonthsNum);
    const parts = agePartsFromBirthDate(petBirthDate);
    return parts ? formatAgeFromParts(parts.years, parts.months) : '';
  }, [petBirthDate, isManualPetAge, manualYearsNum, manualMonthsNum]);

  // Si se captura edad manual, se guarda una fecha de nacimiento aproximada para conservar el dato.
  const finalPetBirthDate = isManualPetAge
    ? birthDateFromAge(manualYearsNum, manualMonthsNum)
    : petBirthDate || null;

  // Precarga los datos que ya existen (por ejemplo, nombre/foto de Google).
  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const loadProfile = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !active) return;

      setEmail(user.email ?? '');

      const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
      const metaName =
        (typeof metadata.full_name === 'string' && metadata.full_name) ||
        (typeof metadata.name === 'string' && metadata.name) ||
        '';
      const metaAvatar =
        (typeof metadata.avatar_url === 'string' && metadata.avatar_url) ||
        (typeof metadata.picture === 'string' && metadata.picture) ||
        '';

      const { data: profile } = await supabase
        .from('profiles')
        .select(
          'full_name, first_name, paternal_surname, maternal_surname, birth_date, curp, phone, avatar_url, state, municipality, neighborhood, postal_code, street, ext_number, lat, lng'
        )
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (profile?.first_name) setFirstName(profile.first_name);
      if (profile?.paternal_surname) setPaternalSurname(profile.paternal_surname);
      if (profile?.maternal_surname) setMaternalSurname(profile.maternal_surname);

      if (!profile?.first_name && metaName) {
        const parts = metaName.split(' ');
        setFirstName(parts[0] || '');
        if (parts.length > 1) setPaternalSurname(parts[1] || '');
        if (parts.length > 2) setMaternalSurname(parts.slice(2).join(' ') || '');
      }

      if (profile?.birth_date) setClientBirthDate(profile.birth_date);
      if (profile?.curp) setCurp(profile.curp);
      if (profile?.phone) setPhone(profile.phone);
      setExistingAvatarUrl(profile?.avatar_url || metaAvatar || '');

      if (profile?.state) {
        const estadoMatch = findEstadoMatch(profile.state) || profile.state;
        setEstado(estadoMatch);
        if (profile?.municipality) {
          setMunicipio(
            findMunicipioMatch(estadoMatch, profile.municipality) || profile.municipality
          );
        }
      }
      if (profile?.neighborhood) setColonia(profile.neighborhood);
      if (profile?.postal_code) setCodigoPostal(profile.postal_code);
      if (profile?.street) setCalle(profile.street);
      if (profile?.ext_number) setNumero(profile.ext_number);
      if (typeof profile?.lat === 'number') setLat(profile.lat);
      if (typeof profile?.lng === 'number') setLng(profile.lng);
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  // Libera las URLs temporales usadas para la vista previa de las fotos.
  useEffect(() => {
    return () => {
      if (clientPhotoPreview) URL.revokeObjectURL(clientPhotoPreview);
    };
  }, [clientPhotoPreview]);

  useEffect(() => {
    return () => {
      if (petPhotoPreview) URL.revokeObjectURL(petPhotoPreview);
    };
  }, [petPhotoPreview]);

  const validatePhoto = (file: File | null, setError: (value: string) => void): boolean => {
    if (!file) return true;
    if (!file.type.startsWith('image/')) {
      setError('Elige un archivo de imagen (JPG, PNG, WebP, etc.).');
      return false;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setError('La foto es demasiado grande. Máximo 10 MB.');
      return false;
    }
    return true;
  };

  const handleSelectClientPhoto = (file: File | null) => {
    setClientPhotoError('');
    if (!file) return;
    if (!validatePhoto(file, setClientPhotoError)) return;
    setClientPhotoFile(file);
    setClientPhotoPreview(URL.createObjectURL(file));
  };

  const handleClearClientPhoto = () => {
    setClientPhotoFile(null);
    setClientPhotoPreview('');
    setExistingAvatarUrl('');
    setClientPhotoError('');
  };

  const handleSelectPetPhoto = (file: File | null) => {
    setPetPhotoError('');
    if (!file) return;
    if (!validatePhoto(file, setPetPhotoError)) return;
    setPetPhotoFile(file);
    setPetPhotoPreview(URL.createObjectURL(file));
  };

  const handleClearPetPhoto = () => {
    setPetPhotoFile(null);
    setPetPhotoPreview('');
    setPetPhotoError('');
  };

  const handleAddressFromMap = (datos: DireccionCompleta) => {
    if (datos.calle) setCalle(datos.calle);
    if (datos.numero) setNumero(datos.numero);
    if (datos.colonia) setColonia(datos.colonia);
    if (datos.codigo_postal) setCodigoPostal(datos.codigo_postal);

    const estadoMatch = findEstadoMatch(datos.estado);
    if (estadoMatch) {
      const stateChanged = estadoMatch !== estado;
      setEstado(estadoMatch);

      const municipioRaw = cleanMunicipioName(datos.municipio || datos.ciudad);
      const municipioMatch = findMunicipioMatch(estadoMatch, municipioRaw);
      if (municipioMatch) setMunicipio(municipioMatch);
      else if (stateChanged) setMunicipio('');
    }

    if (typeof datos.lat === 'number' && typeof datos.lng === 'number') {
      setLat(datos.lat);
      setLng(datos.lng);
    }
  };

  const handleGoToPet = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!firstName.trim()) {
      setErrorMsg('Escribe tu nombre(s).');
      return;
    }
    if (!paternalSurname.trim()) {
      setErrorMsg('Escribe tu apellido paterno.');
      return;
    }
    if (!clientBirthDate) {
      setErrorMsg('Selecciona tu fecha de nacimiento.');
      return;
    }
    if (clientBirthDate > new Date().toISOString().slice(0, 10)) {
      setErrorMsg('La fecha de nacimiento no puede ser futura.');
      return;
    }
    const cleanCurp = curp.trim().toUpperCase();
    if (!/^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/.test(cleanCurp)) {
      setErrorMsg('La CURP debe tener 18 caracteres con el formato oficial (ej. GODE561231HDFRRN09).');
      return;
    }

    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setErrorMsg('');

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.replace('/auth');
        return;
      }

      const cleanCurp = curp.trim().toUpperCase();

      // Validación anti-duplicado por CURP antes de guardar (consulta segura sin exponer otros perfiles)
      try {
        const curpAvailable = await api.checkCurpAvailable(cleanCurp);
        if (!curpAvailable) {
          setErrorMsg(
            '⚠️ Esta CURP ya se encuentra registrada en otra cuenta. Para evitar registros duplicados, verifica tus datos o inicia sesión con tu cuenta existente.'
          );
          setSaving(false);
          return;
        }
      } catch {
        // Si la consulta falla, el índice único de la base de datos sigue protegiendo contra duplicados.
      }

      const fullName = [firstName.trim(), paternalSurname.trim(), maternalSurname.trim()]
        .filter(Boolean)
        .join(' ');

      const phoneValue = phone.trim() || null;
      const direccion =
        [
          [calle.trim(), numero.trim()].filter(Boolean).join(' '),
          colonia.trim(),
          codigoPostal.trim(),
          municipio,
          estado,
        ]
          .filter(Boolean)
          .join(', ') || null;

      // 1. Subir fotos
      const [avatarUrl, petPhotoUrl] = await Promise.all([
        clientPhotoFile
          ? uploadImage({ file: clientPhotoFile, userId: user.id, kind: 'cliente' })
          : Promise.resolve(existingAvatarUrl || null),
        petPhotoFile
          ? uploadImage({ file: petPhotoFile, userId: user.id, kind: 'mascota' })
          : Promise.resolve(null),
      ]);

      // 2. Guardar datos estructurados del perfil del cliente
      const profileFields = {
        full_name: fullName || 'Cliente General',
        first_name: firstName.trim() || null,
        paternal_surname: paternalSurname.trim() || null,
        maternal_surname: maternalSurname.trim() || null,
        birth_date: clientBirthDate || null,
        curp: cleanCurp || null,
        phone: phoneValue,
        address: direccion,
        avatar_url: avatarUrl,
        state: estado,
        municipality: municipio,
        neighborhood: colonia.trim() || null,
        postal_code: codigoPostal.trim() || null,
        street: calle.trim() || null,
        ext_number: numero.trim() || null,
        lat,
        lng,
      };

      const { data: updatedProfile, error: profileError } = await supabase
        .from('profiles')
        .update(profileFields)
        .eq('id', user.id)
        .select('id, role');

      if (profileError) throw profileError;

      if (!updatedProfile || updatedProfile.length === 0) {
        const { error: insertProfileError } = await supabase.from('profiles').insert({
          id: user.id,
          email: user.email,
          ...profileFields,
          role: 'client',
        });
        if (insertProfileError) throw insertProfileError;
      }

      // 3. Registrar mascota con fecha de nacimiento (o edad manual) y estatura opcional
      if (!petName.trim()) {
        setErrorMsg('Escribe el nombre de tu mascota.');
        setSaving(false);
        return;
      }
      if (!isManualPetAge && !petBirthDate) {
        setErrorMsg('Indica la fecha de nacimiento de tu mascota o activa “Ingresar edad manual”.');
        setSaving(false);
        return;
      }
      if (petBirthDate && petBirthDate > new Date().toISOString().slice(0, 10)) {
        setErrorMsg('La fecha de nacimiento de tu mascota no puede ser futura.');
        setSaving(false);
        return;
      }
      if (isManualPetAge && (manualYearsNum > 40 || manualMonthsNum < 0 || manualMonthsNum > 11)) {
        setErrorMsg('Revisa la edad manual de tu mascota: máximo 40 años y entre 0 y 11 meses.');
        setSaving(false);
        return;
      }

      const parsedWeight =
        weight.trim() === '' ? null : Number.parseFloat(weight.replace(',', '.'));
      if (
        parsedWeight !== null &&
        (!Number.isFinite(parsedWeight) || parsedWeight < 0 || parsedWeight > 300)
      ) {
        setErrorMsg('El peso debe ser un número entre 0 y 300 kg.');
        setSaving(false);
        return;
      }

      const parsedHeight =
        heightCm.trim() === '' ? null : Number.parseFloat(heightCm.replace(',', '.'));
      if (
        parsedHeight !== null &&
        (!Number.isFinite(parsedHeight) || parsedHeight <= 0 || parsedHeight > 300)
      ) {
        setErrorMsg('La estatura debe ser un número mayor a 0 y hasta 300 cm (puedes dejarla vacía).');
        setSaving(false);
        return;
      }

      const allergyList = allergies
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

      const { error: petError } = await supabase.from('pets').insert({
        owner_id: user.id,
        name: petName.trim(),
        species,
        breed: breed.trim() || null,
        birth_date: finalPetBirthDate,
        age: ageYearsFromBirthDate(finalPetBirthDate) ?? 0,
        weight: parsedWeight,
        height_cm: parsedHeight,
        allergies: allergyList.length > 0 ? allergyList : null,
        photo_url: petPhotoUrl,
        medical_notes: `Edad al registro: ${calculatedPetAgeString || 'No especificada'}`,
      });

      if (petError) throw petError;

      // 4. Marcar onboarding completado y redirigir
      const { error: finishError } = await supabase
        .from('profiles')
        .update({ onboarding_completed: true })
        .eq('id', user.id);

      if (finishError) throw finishError;

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      router.replace(getRoleHome(profile?.role ?? 'client'));
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo guardar tu registro.';
      if (message.includes('profiles_curp_unique_idx') || message.toLowerCase().includes('duplicate key')) {
        setErrorMsg(
          '⚠️ Esta CURP ya se encuentra registrada en otra cuenta. Verifica tus datos o inicia sesión con tu cuenta existente.'
        );
      } else {
        setErrorMsg(
          message.includes('row-level security')
            ? 'Supabase rechazó el guardado por políticas RLS. Revisa que la migración SQL esté aplicada.'
            : message
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] text-slate-950 flex justify-center items-start sm:items-center p-4 py-8 font-sans">
      <div className="w-full max-w-lg flex flex-col gap-6">

        {/* Uber 2027 Step Progress Header */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-2">
            <Badge3D variant="slate" icon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}>
              Paso {step} de 2
            </Badge3D>
            <span className="text-xs font-black text-slate-950 uppercase tracking-wide">
              {step === 1 ? 'Datos del Cliente (CURP)' : 'Registro de la Mascota'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className={`h-2 rounded-full transition-all duration-300 ${step === 1 ? 'bg-black w-8' : 'bg-slate-300 w-2'}`} />
            <div className={`h-2 rounded-full transition-all duration-300 ${step === 2 ? 'bg-black w-8' : 'bg-slate-300 w-2'}`} />
          </div>
        </div>

        {/* STEP 1: Datos estructurados + CURP Anti-duplicados (Uber 2027) */}
        {step === 1 && (
          <Card3D className="bg-white border border-slate-200/80 p-6 sm:p-8 flex flex-col gap-6 rounded-[36px] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.04)]">
            <div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tighter leading-none">
                Identificación del Cliente
              </h2>
              <p className="text-xs text-slate-500 font-bold mt-2">
                Captura tus datos oficiales de registro para evitar cuentas duplicadas.
              </p>
              {email && (
                <div className="mt-3 flex items-center gap-2 text-[11px] font-bold text-slate-600 bg-[#F6F6F8] border border-slate-200/80 rounded-2xl px-3.5 py-2">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">Cuenta: {email}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleGoToPet} className="flex flex-col gap-5">
              <PhotoPicker
                label="Fotografía del cliente"
                hint="Tómate una foto o sube una donde se vea tu rostro. Se adapta a formato cuadrado 1:1."
                previewUrl={clientPhotoPreview || existingAvatarUrl}
                onSelect={handleSelectClientPhoto}
                onClear={handleClearClientPhoto}
                fallbackIcon={<User className="w-8 h-8" />}
                error={clientPhotoError}
                disabled={saving}
              />

              <Input3D
                label="Nombre(s)"
                required
                icon={<User className="w-5 h-5 text-slate-400" />}
                placeholder="Ej. Carlos Eduardo"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input3D
                  label="Apellido Paterno"
                  required
                  placeholder="Ej. Mendoza"
                  value={paternalSurname}
                  onChange={(e) => setPaternalSurname(e.target.value)}
                />
                <Input3D
                  label="Apellido Materno"
                  placeholder="Ej. García"
                  value={maternalSurname}
                  onChange={(e) => setMaternalSurname(e.target.value)}
                />
              </div>

              <Input3D
                label="CURP (Identificador Único)"
                required
                maxLength={18}
                icon={<ShieldCheck className="w-5 h-5 text-slate-400" />}
                placeholder="18 caracteres oficiales"
                value={curp}
                onChange={(e) => setCurp(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input3D
                  label="Fecha de Nacimiento"
                  type="date"
                  required
                  max={new Date().toISOString().slice(0, 10)}
                  icon={<Calendar className="w-5 h-5 text-slate-400" />}
                  value={clientBirthDate}
                  onChange={(e) => setClientBirthDate(e.target.value)}
                />
                <Input3D
                  label="Teléfono WhatsApp"
                  type="tel"
                  required
                  icon={<Phone className="w-5 h-5 text-slate-400" />}
                  placeholder="+52 55 1234 5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <div className="h-px bg-slate-200 flex-1" />
                <span className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
                  <Home className="w-3.5 h-3.5 text-slate-500" /> Domicilio
                </span>
                <div className="h-px bg-slate-200 flex-1" />
              </div>

              <BuscadorDireccionMaps
                label="Fija tu domicilio con tu ubicación en Google Maps"
                onChange={handleAddressFromMap}
                alturaMapa={200}
              />

              {lat !== null && lng !== null && (
                <div className="flex items-center gap-2 text-[11px] font-black text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-2xl px-3.5 py-2.5">
                  <MapPinned className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>
                    Ubicación fijada: {lat.toFixed(5)}, {lng.toFixed(5)}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <SelectField
                  label="Estado"
                  value={estado}
                  onChange={(value) => {
                    setEstado(value);
                    setMunicipio('');
                  }}
                  options={ESTADOS}
                  placeholder="Selecciona tu estado"
                  required
                />
                <SelectField
                  label="Municipio / Alcaldía"
                  value={municipio}
                  onChange={setMunicipio}
                  options={municipiosDisponibles}
                  placeholder={estado ? 'Selecciona tu municipio' : 'Primero elige el estado'}
                  disabled={!estado}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input3D
                  label="Colonia"
                  required
                  icon={<MapPin className="w-5 h-5 text-slate-400" />}
                  placeholder="Ej. Centro"
                  value={colonia}
                  onChange={(e) => setColonia(e.target.value)}
                />
                <Input3D
                  label="Código Postal"
                  inputMode="numeric"
                  maxLength={5}
                  placeholder="Ej. 06000"
                  value={codigoPostal}
                  onChange={(e) => setCodigoPostal(e.target.value.replace(/\D/g, '').slice(0, 5))}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <Input3D
                    label="Calle"
                    required
                    placeholder="Ej. Av. Juárez"
                    value={calle}
                    onChange={(e) => setCalle(e.target.value)}
                  />
                </div>
                <Input3D
                  label="Número / Int."
                  placeholder="Ej. 123 A"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                />
              </div>

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl flex items-center gap-2 text-xs font-bold text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="pt-2">
                <Button3D
                  variant="uber"
                  fullWidth
                  size="lg"
                  type="submit"
                  icon={<ArrowRight className="w-5 h-5" />}
                >
                  Siguiente: Registrar mi Mascota
                </Button3D>
              </div>
            </form>
          </Card3D>
        )}

        {/* STEP 2: Datos de la mascota con Calculadora de Edad por Fecha de Nacimiento (Uber 2027) */}
        {step === 2 && (
          <Card3D className="bg-white border border-slate-200/80 p-6 sm:p-8 flex flex-col gap-6 rounded-[36px] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.04)]">
            <div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tighter leading-none">
                Registro de tu Mascota
              </h2>
              <p className="text-xs text-slate-500 font-bold mt-2">
                Genera el carnet médico y expediente digital de tu mascota.
              </p>
            </div>

            <form onSubmit={handleFinishOnboarding} className="flex flex-col gap-5">
              <PhotoPicker
                label="Fotografía de la mascota"
                hint="Sube una foto clara de tu mascota o tómale una. Se adapta automáticamente a formato cuadrado 1:1."
                previewUrl={petPhotoPreview}
                onSelect={handleSelectPetPhoto}
                onClear={handleClearPetPhoto}
                fallbackIcon={<Dog className="w-8 h-8" />}
                error={petPhotoError}
                disabled={saving}
              />

              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">
                  Tipo de mascota
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {SPECIES_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSpecies(option.value)}
                      className={`py-3 px-4 rounded-full border flex items-center justify-center gap-2 font-black text-xs transition-all ${
                        species === option.value
                          ? 'bg-black border-black text-white shadow-md scale-[1.02]'
                          : 'bg-[#F6F6F8] border-slate-200/80 text-slate-800 hover:bg-slate-200 font-bold'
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
                icon={<Dog className="w-5 h-5 text-slate-400" />}
                placeholder="Ej. Max"
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
              />

              <Input3D
                label="Raza"
                placeholder="Ej. Golden Retriever, Mestizo"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
              />

              {/* EDAD Y FECHA DE NACIMIENTO DE LA MASCOTA CON CALCULADORA Y CONMUTADOR MANUAL */}
              <div className="bg-[#F6F6F8] p-4 rounded-3xl border border-slate-200/80 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-slate-600" /> Fecha de Nacimiento / Edad
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-black text-slate-700">
                    <input
                      type="checkbox"
                      checked={isManualPetAge}
                      onChange={(e) => setIsManualPetAge(e.target.checked)}
                      className="w-4 h-4 accent-black rounded cursor-pointer"
                    />
                    <span>Ingresar edad manual</span>
                  </label>
                </div>

                {!isManualPetAge ? (
                  <div className="flex flex-col gap-2">
                    <Input3D
                      label="Fecha de nacimiento de tu mascota"
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={petBirthDate}
                      onChange={(e) => setPetBirthDate(e.target.value)}
                    />
                  </div>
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

                {calculatedPetAgeString && (
                  <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-2xl flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                      🎂 Edad Calculada:
                    </span>
                    <Badge3D variant="green" className="text-xs font-black">
                      {calculatedPetAgeString}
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
                  icon={<Weight className="w-5 h-5 text-slate-400" />}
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
                  icon={<Ruler className="w-5 h-5 text-slate-400" />}
                  placeholder="Ej. 55"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                />
              </div>

              <Input3D
                label="Alergias / Notas Médicas"
                icon={<Syringe className="w-5 h-5 text-slate-400" />}
                placeholder="Penicilina, Polvo..."
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
              />

              {errorMsg && (
                <div className="bg-rose-50 border border-rose-200 p-3 rounded-2xl text-xs font-bold text-rose-800 text-center">
                  {errorMsg}
                </div>
              )}

              <div className="flex gap-3 pt-3">
                <Button3D
                  variant="outline"
                  size="lg"
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setStep(1);
                    setErrorMsg('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  Atrás
                </Button3D>

                <Button3D
                  variant="uber"
                  fullWidth
                  size="lg"
                  type="submit"
                  disabled={saving}
                  icon={
                    saving ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5" />
                    )
                  }
                >
                  {saving ? 'Guardando...' : 'Completar Registro'}
                </Button3D>
              </div>
            </form>
          </Card3D>
        )}
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <GoogleMapsProvider>
      <OnboardingContent />
    </GoogleMapsProvider>
  );
}
