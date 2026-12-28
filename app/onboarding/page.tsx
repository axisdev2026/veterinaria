'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import { createClient } from '@/lib/supabase/client';
import { getRoleHome } from '@/lib/auth/roles';
import {
  User,
  Phone,
  MapPin,
  Dog,
  Cat,
  Weight,
  Syringe,
  CheckCircle2,
  ArrowRight,
  Camera,
  Sparkles
} from 'lucide-react';

function OnboardingContent() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1: Client Info State
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [userGpsLocation, setUserGpsLocation] = useState<DireccionCompleta | null>(null);

  // Step 2: Pet Info State
  const [petName, setPetName] = useState('');
  const [species, setSpecies] = useState<'dog' | 'cat'>('dog');
  const [breed, setBreed] = useState('');
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [allergies, setAllergies] = useState('');
  const [photoUrl, setPhotoUrl] = useState('https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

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

      const fullName = ownerName.trim();
      const phoneValue = phone.trim();
      const addressValue = (address || userGpsLocation?.formatted_address || '').trim() || null;

      // 1. Actualizar perfil (o crearlo si el trigger no existe aún)
      const { data: updatedProfile, error: profileError } = await supabase
        .from('profiles')
        .update({ full_name: fullName, phone: phoneValue || null, address: addressValue })
        .eq('id', user.id)
        .select('id, role');

      if (profileError) throw profileError;

      if (!updatedProfile || updatedProfile.length === 0) {
        const { error: insertProfileError } = await supabase.from('profiles').insert({
          id: user.id,
          email: user.email,
          full_name: fullName,
          phone: phoneValue || null,
          address: addressValue,
          role: 'client',
        });
        if (insertProfileError) throw insertProfileError;
      }

      // 2. Crear mascota
      const parsedAge = Number.parseInt(age, 10);
      const parsedWeight = Number.parseFloat(weight.replace(',', '.'));
      const allergyList = allergies
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);

      const { error: petError } = await supabase.from('pets').insert({
        owner_id: user.id,
        name: petName.trim(),
        species,
        breed: breed.trim() || null,
        age: Number.isFinite(parsedAge) ? parsedAge : null,
        weight: Number.isFinite(parsedWeight) ? parsedWeight : null,
        allergies: allergyList.length > 0 ? allergyList : null,
        photo_url: photoUrl,
      });

      if (petError) throw petError;

      // 3. Redirigir según el rol real
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      router.replace(getRoleHome(profile?.role ?? 'client'));
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo guardar tu registro.';
      setErrorMsg(
        message.includes('row-level security')
          ? 'Supabase rechazó el guardado por políticas RLS. Aplica la migración SQL de supabase/migrations.'
          : message
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F9] text-slate-900 flex justify-center items-center p-4 font-sans">
      <div className="w-full max-w-md flex flex-col gap-5">

        {/* Step Indicator */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge3D variant="rappi" icon={<Sparkles className="w-3.5 h-3.5" />}>
              Paso {step} de 2
            </Badge3D>
            <span className="text-xs font-black text-slate-900">
              {step === 1 ? 'Datos del Cliente (Dueño)' : 'Datos del Paciente (Mascota)'}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <div className={`w-6 h-2 rounded-full ${step === 1 ? 'bg-rappi-500' : 'bg-slate-300'}`} />
            <div className={`w-6 h-2 rounded-full ${step === 2 ? 'bg-rappi-500' : 'bg-slate-300'}`} />
          </div>
        </div>

        {/* STEP 1: Datos Generales del Cliente */}
        {step === 1 && (
          <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-5 rounded-[32px] shadow-clean-card">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Tus Datos de Contacto</h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Para coordinar visitas a domicilio y avisos de vacunación por WhatsApp.
              </p>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); setStep(2); }} className="flex flex-col gap-4">
              <Input3D
                label="Nombre Completo del Dueño"
                required
                icon={<User className="w-5 h-5 text-slate-400" />}
                placeholder="Ej. Carlos Mendoza"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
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

              <Input3D
                label="Dirección Completa (Visitas & Entregas)"
                required
                icon={<MapPin className="w-5 h-5 text-slate-400" />}
                placeholder="Calle, Número, Colonia, Ciudad"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />

              {/* MAPA GOOGLE PLACES & GEOLOCALIZACION (ESTILO BOXEE) */}
              <BuscadorDireccionMaps
                label="Busca tu dirección o fija tu PIN en el mapa"
                onChange={(datos) => {
                  setUserGpsLocation(datos);
                  if (datos.formatted_address) {
                    setAddress(datos.formatted_address);
                  }
                }}
                alturaMapa={220}
              />

              <Button3D
                variant="rappi"
                fullWidth
                size="lg"
                type="submit"
                icon={<ArrowRight className="w-5 h-5" />}
              >
                Siguiente: Registrar Mascota
              </Button3D>
            </form>
          </Card3D>
        )}

        {/* STEP 2: Generales del Paciente (Mascota) */}
        {step === 2 && (
          <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-5 rounded-[32px] shadow-clean-card">
            <div>
              <h2 className="text-2xl font-black text-slate-900">Registro de tu Mascota</h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Genera el carnet médico y expediente digital de tu perro o gato.
              </p>
            </div>

            <form onSubmit={handleFinishOnboarding} className="flex flex-col gap-4">
              {/* Pet Photo Avatar */}
              <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <img
                  src={photoUrl}
                  alt="Pet Preview"
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-rappi-500 shadow-rappi-sm shrink-0"
                />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-black text-slate-800">Foto del Paciente</span>
                  <button
                    type="button"
                    className="text-xs font-bold text-rappi-500 flex items-center gap-1 hover:underline"
                  >
                    <Camera className="w-3.5 h-3.5" /> Subir o Tomar Foto
                  </button>
                </div>
              </div>

              {/* Especie Selector */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase">Especie</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSpecies('dog')}
                    className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-extrabold text-xs transition-all ${
                      species === 'dog'
                        ? 'bg-rappi-50 border-rappi-500 text-rappi-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    🐶 Perro
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpecies('cat')}
                    className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-extrabold text-xs transition-all ${
                      species === 'cat'
                        ? 'bg-rappi-50 border-rappi-500 text-rappi-600 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    🐱 Gato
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

              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Raza"
                  placeholder="Golden, Persa..."
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                />
                <Input3D
                  label="Edad (años)"
                  type="number"
                  min={0}
                  max={40}
                  placeholder="3"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Peso (kg)"
                  type="number"
                  min={0}
                  step="0.1"
                  icon={<Weight className="w-5 h-5 text-slate-400" />}
                  placeholder="28.5"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
                <Input3D
                  label="Alergias / Notas"
                  icon={<Syringe className="w-5 h-5 text-slate-400" />}
                  placeholder="Penicilina..."
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-bold text-rose-500 text-center" role="alert">{errorMsg}</p>
              )}

              <div className="flex gap-3 pt-2">
                <Button3D
                  variant="outline"
                  size="lg"
                  type="button"
                  disabled={saving}
                  onClick={() => setStep(1)}
                >
                  Atrás
                </Button3D>

                <Button3D
                  variant="rappi"
                  fullWidth
                  size="lg"
                  type="submit"
                  disabled={saving}
                  icon={<CheckCircle2 className="w-5 h-5" />}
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
