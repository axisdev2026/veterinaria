'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import {
  Building2,
  MapPin,
  Phone,
  Plus,
  User,
  Users,
  Car,
  Stethoscope,
  Scissors,
  CheckCircle2,
  X,
  Mail,
  Lock,
  ShieldCheck,
  Compass
} from 'lucide-react';

interface StaffMember {
  id: string;
  branchId: string;
  name: string;
  role: string;
  type: string;
  status: string;
  email: string;
  plates?: string;
  vehicle?: string;
}

interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  manager: string;
  status: string;
  lat: number;
  lng: number;
}

function AdminBranchesContent() {
  const [activeBranch, setActiveBranch] = useState('1');
  const [showNewStaffModal, setShowNewStaffModal] = useState(false);
  const [showNewBranchModal, setShowNewBranchModal] = useState(false);

  // Form State para Nueva Sucursal
  const [branchName, setBranchName] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchManager, setBranchManager] = useState('');
  const [branchLocation, setBranchLocation] = useState<DireccionCompleta>({
    lat: 19.3824,
    lng: -99.1762,
    formatted_address: 'Av. Insurgentes Sur #1204, Del Valle, CDMX'
  });

  // Form State para Nuevo Empleado / Chofer
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'vet' | 'driver' | 'groomer' | 'manager'>('vet');
  const [vehicleModel, setVehicleModel] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [selectedBranchId, setSelectedBranchId] = useState('1');

  // MOCK DATA: Sucursales con GPS
  const [branches, setBranches] = useState<Branch[]>([
    {
      id: '1',
      name: 'Sucursal Centro',
      address: 'Av. Insurgentes Sur #1204, Del Valle',
      phone: '+52 55 1234 5678',
      manager: 'Dr. Roberto Silva',
      status: 'Operativa',
      lat: 19.3824,
      lng: -99.1762
    },
    {
      id: '2',
      name: 'Sucursal Norte',
      address: 'Plaza Satélite, Local 45, Naucalpan',
      phone: '+52 55 9876 5432',
      manager: 'Dra. Elena Ramos',
      status: 'Operativa',
      lat: 19.5101,
      lng: -99.2341
    }
  ]);

  // MOCK DATA: Personal de las Sucursales
  const [staffList, setStaffList] = useState<StaffMember[]>([
    { id: 's1', branchId: '1', name: 'Dr. Roberto Silva', role: 'Médico Veterinario', type: 'vet', status: 'En turno', email: 'roberto@vetcare.com' },
    { id: 's2', branchId: '1', name: 'Dra. Ana López', role: 'Médica Veterinaria', type: 'vet', status: 'Descanso', email: 'ana@vetcare.com' },
    { id: 's3', branchId: '1', name: 'Mario López', role: 'Chofer / Unidad 1', type: 'driver', plates: 'JX-1920', vehicle: 'Nissan March', status: 'En ruta', email: 'mario@vetcare.com' },
    { id: 's4', branchId: '1', name: 'Karla Díaz', role: 'Estilista Canina', type: 'groomer', status: 'En turno', email: 'karla@vetcare.com' },
    { id: 's5', branchId: '2', name: 'Pedro Gutiérrez', role: 'Chofer / Unidad 2', type: 'driver', plates: 'MY-4422', vehicle: 'Chevrolet Aveo', status: 'En base', email: 'pedro@vetcare.com' },
  ]);

  const handleRegisterBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName) return;

    const newBranch: Branch = {
      id: `${Date.now()}`,
      name: branchName,
      address: branchLocation.formatted_address || 'Dirección registrada',
      phone: branchPhone || '+52 55 0000 0000',
      manager: branchManager || 'Por Asignar',
      status: 'Operativa',
      lat: branchLocation.lat || 19.3824,
      lng: branchLocation.lng || -99.1762
    };

    setBranches([...branches, newBranch]);
    setActiveBranch(newBranch.id);
    setShowNewBranchModal(false);

    // Reset Form
    setBranchName('');
    setBranchPhone('');
    setBranchManager('');
  };

  const handleRegisterStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !email) return;

    const roleTitles = {
      vet: 'Médico Veterinario',
      driver: 'Chofer / Unidad Móvil',
      groomer: 'Estilista Canino',
      manager: 'Gerente de Sucursal'
    };

    const newStaff: StaffMember = {
      id: `s-${Date.now()}`,
      branchId: selectedBranchId,
      name: fullName,
      role: roleTitles[role],
      type: role,
      status: 'En turno',
      email: email,
      plates: role === 'driver' ? licensePlate || 'S/P' : undefined,
      vehicle: role === 'driver' ? vehicleModel || 'Vehículo General' : undefined
    };

    setStaffList([...staffList, newStaff]);
    setShowNewStaffModal(false);

    // Reset Form
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('vet');
    setVehicleModel('');
    setLicensePlate('');
  };

  const currentBranchStaff = staffList.filter(s => s.branchId === activeBranch);
  const activeBranchData = branches.find(b => b.id === activeBranch) || branches[0];

  return (
    <div className="flex flex-col gap-8 pb-10 font-sans relative">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-8 h-8 text-pawsBlue-600" /> Sucursales y Personal
          </h1>
          <p className="text-slate-500 font-bold text-sm mt-1">
            Administra ubicaciones GPS, gerentes, médicos y da de alta choferes con vehículos.
          </p>
        </div>

        <Button3D variant="blue" icon={<Plus className="w-4 h-4" />} onClick={() => setShowNewBranchModal(true)}>
          Agregar Sucursal (GPS)
        </Button3D>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COL: Lista de Sucursales & Mapa Base */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-black text-slate-900">Mis Sucursales ({branches.length})</h2>

          <div className="flex flex-col gap-3">
            {branches.map(branch => (
              <button
                key={branch.id}
                onClick={() => setActiveBranch(branch.id)}
                className={`text-left p-5 rounded-3xl border-2 transition-all flex flex-col gap-3 ${
                  activeBranch === branch.id
                    ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-btn-paws'
                    : 'bg-white border-slate-100 hover:border-pawsBlue-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className={`font-black text-lg ${activeBranch === branch.id ? 'text-pawsBlue-700' : 'text-slate-900'}`}>
                    {branch.name}
                  </h3>
                  {activeBranch === branch.id && <CheckCircle2 className="w-5 h-5 text-pawsBlue-500" />}
                </div>

                <div className="flex flex-col gap-1.5 text-xs font-bold text-slate-500">
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-rose-500" /> {branch.address}</span>
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {branch.phone}</span>
                </div>

                <div className="mt-1 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Gerente: {branch.manager}
                  </span>
                  <Badge3D variant={activeBranch === branch.id ? 'blue' : 'slate'} className="text-[9px] px-2 py-0">
                    GPS Fix
                  </Badge3D>
                </div>
              </button>
            ))}
          </div>

          {/* Tarjeta de Posicion GPS de la Sucursal Seleccionada */}
          <Card3D className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm flex flex-col gap-3">
            <span className="text-xs font-black text-slate-800 uppercase flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-pawsBlue-600" /> Base GPS de {activeBranchData.name}
            </span>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex flex-col gap-1 text-xs font-bold text-slate-700">
              <span className="text-slate-900 truncate">{activeBranchData.address}</span>
              <span className="text-[10px] font-mono text-slate-500">Coordenadas: {activeBranchData.lat.toFixed(4)}, {activeBranchData.lng.toFixed(4)}</span>
            </div>
          </Card3D>
        </div>

        {/* RIGHT COL: Personal de la sucursal seleccionada */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" /> Personal de {activeBranchData.name} ({currentBranchStaff.length})
            </h2>
            <Button3D
              variant="outline"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setSelectedBranchId(activeBranch);
                setShowNewStaffModal(true);
              }}
            >
              Registrar Empleado / Chofer
            </Button3D>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentBranchStaff.map(person => (
              <Card3D key={person.id} className="bg-white border border-slate-100 p-5 rounded-[28px] shadow-clean-card flex flex-col gap-4">

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white shadow-sm
                      ${person.type === 'vet' ? 'bg-pawsBlue-500' : person.type === 'driver' ? 'bg-amber-500' : person.type === 'manager' ? 'bg-purple-600' : 'bg-pink-500'}`}
                    >
                      {person.type === 'vet' && <Stethoscope className="w-6 h-6" />}
                      {person.type === 'driver' && <Car className="w-6 h-6" />}
                      {person.type === 'groomer' && <Scissors className="w-6 h-6" />}
                      {person.type === 'manager' && <Building2 className="w-6 h-6" />}
                    </div>
                    <div>
                      <h3 className="font-black text-sm text-slate-900">{person.name}</h3>
                      <p className="text-xs font-bold text-slate-500">{person.role}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-500">Estado Actual:</span>
                    <Badge3D variant={person.status === 'En turno' ? 'green' : person.status === 'En ruta' ? 'amber' : 'slate'} className="px-2 py-0">
                      {person.status}
                    </Badge3D>
                  </div>

                  {person.type === 'driver' && (
                    <div className="flex flex-col gap-1 border-t border-slate-200 pt-2 mt-1 text-xs font-bold">
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Vehículo:</span>
                        <span className="text-slate-900 font-extrabold">{person.vehicle || 'Unidad Móvil'}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600">
                        <span>Placas:</span>
                        <span className="text-slate-900 bg-amber-100 text-amber-900 px-1.5 rounded font-mono font-black">{person.plates}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button3D variant="outline" fullWidth size="sm">Editar</Button3D>
                  <Button3D variant="ghost" fullWidth size="sm">Turnos</Button3D>
                </div>
              </Card3D>
            ))}
          </div>

        </div>

      </div>

      {/* MODAL: Dar de Alta Nueva Sucursal con Mapa GPS */}
      {showNewBranchModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-xl w-full p-6 flex flex-col gap-5 my-8">

            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-pawsBlue-600" /> Registrar Nueva Sucursal (GPS)
                </h3>
                <p className="text-xs text-slate-500 font-bold mt-0.5">Define la ubicación base de despacho para calcular los tiempos a domicilio.</p>
              </div>
              <button
                onClick={() => setShowNewBranchModal(false)}
                className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterBranch} className="flex flex-col gap-4">
              <Input3D
                label="Nombre de la Sucursal"
                placeholder="Ej. Sucursal Sur / Coyoacán"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Teléfono de Contacto"
                  placeholder="+52 55 1122 3344"
                  value={branchPhone}
                  onChange={(e) => setBranchPhone(e.target.value)}
                />
                <Input3D
                  label="Gerente de Sucursal"
                  placeholder="Ej. Dr. Carlos Ruiz"
                  value={branchManager}
                  onChange={(e) => setBranchManager(e.target.value)}
                />
              </div>

              {/* SELECTOR DE MAPA GOOGLE PLACES & GEOLOCALIZACION (ESTILO BOXEE SILVER UBER) */}
              <BuscadorDireccionMaps
                label="Ubicación Exacta de la Sucursal en Mapa (Google Maps & Places)"
                centroInicial={{ lat: 19.3824, lng: -99.1762 }}
                onChange={(loc) => setBranchLocation(loc)}
                alturaMapa={240}
              />

              <div className="mt-2 flex gap-3">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowNewBranchModal(false)}>
                  Cancelar
                </Button3D>
                <Button3D type="submit" variant="blue" fullWidth icon={<ShieldCheck className="w-4 h-4" />}>
                  Guardar Sucursal
                </Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Dar de Alta Empleado / Chofer */}
      {showNewStaffModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-6 animate-in fade-in zoom-in duration-200">

            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-black text-slate-900">Dar de Alta Personal</h3>
                <p className="text-xs text-slate-500 font-bold mt-0.5">Registra médicos, choferes o gerentes para {activeBranchData.name}.</p>
              </div>
              <button
                onClick={() => setShowNewStaffModal(false)}
                className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterStaff} className="flex flex-col gap-4">

              {/* Rol selector */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-black text-slate-700 uppercase">Rol del Empleado</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('vet')}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-2 text-xs font-black transition-all ${
                      role === 'vet' ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700' : 'bg-white border-slate-100 text-slate-600'
                    }`}
                  >
                    <Stethoscope className="w-4 h-4 text-pawsBlue-600" /> Médico Vet
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('driver')}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-2 text-xs font-black transition-all ${
                      role === 'driver' ? 'bg-amber-50 border-amber-500 text-amber-800' : 'bg-white border-slate-100 text-slate-600'
                    }`}
                  >
                    <Car className="w-4 h-4 text-amber-600" /> Chofer / Unidad
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('groomer')}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-2 text-xs font-black transition-all ${
                      role === 'groomer' ? 'bg-pink-50 border-pink-500 text-pink-700' : 'bg-white border-slate-100 text-slate-600'
                    }`}
                  >
                    <Scissors className="w-4 h-4 text-pink-600" /> Estilista
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('manager')}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-2 text-xs font-black transition-all ${
                      role === 'manager' ? 'bg-purple-50 border-purple-500 text-purple-700' : 'bg-white border-slate-100 text-slate-600'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-purple-600" /> Gerente
                  </button>
                </div>
              </div>

              {/* Nombre y Correo */}
              <Input3D
                label="Nombre Completo"
                placeholder="Ej. Mario López"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />

              <Input3D
                label="Correo Electrónico (Acceso)"
                type="email"
                placeholder="mario@vetcare.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Input3D
                label="Contraseña Inicial"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              {/* CAMPOS ESPECÍFICOS DE CHOFER */}
              {role === 'driver' && (
                <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-2xl flex flex-col gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2 text-xs font-black text-amber-800">
                    <Car className="w-4 h-4 text-amber-600" /> Datos de la Unidad Móvil / Vehículo
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Input3D
                      label="Modelo del Vehículo"
                      placeholder="Ej. Nissan March 2024"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      required
                    />
                    <Input3D
                      label="Placas del Vehículo"
                      placeholder="Ej. JX-1920"
                      value={licensePlate}
                      onChange={(e) => setLicensePlate(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="mt-2 flex gap-3">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowNewStaffModal(false)}>
                  Cancelar
                </Button3D>
                <Button3D type="submit" variant="blue" fullWidth icon={<ShieldCheck className="w-4 h-4" />}>
                  Registrar Personal
                </Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default function AdminBranchesPage() {
  return (
    <GoogleMapsProvider>
      <AdminBranchesContent />
    </GoogleMapsProvider>
  );
}
