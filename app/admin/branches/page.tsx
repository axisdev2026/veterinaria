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
  Compass,
  Edit2,
  Trash2,
  Camera,
  AlertTriangle,
  Image as ImageIcon
} from 'lucide-react';

interface StaffMember {
  id: string;
  branchId: string;
  name: string;
  role: string;
  type: 'vet' | 'driver' | 'groomer' | 'manager';
  status: string;
  email: string;
  photoUrl?: string;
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

const PRESET_AVATARS = [
  { label: 'Dr. Roberto', url: 'https://randomuser.me/api/portraits/men/32.jpg' },
  { label: 'Dra. Ana', url: 'https://randomuser.me/api/portraits/women/44.jpg' },
  { label: 'Chofer Mario', url: 'https://randomuser.me/api/portraits/men/44.jpg' },
  { label: 'Chofer Pedro', url: 'https://randomuser.me/api/portraits/men/22.jpg' },
  { label: 'Estilista Karla', url: 'https://randomuser.me/api/portraits/women/68.jpg' },
  { label: 'Dra. Elena', url: 'https://randomuser.me/api/portraits/women/33.jpg' },
];

function AdminBranchesContent() {
  const [activeBranch, setActiveBranch] = useState('1');

  // Modal Control States
  const [showNewStaffModal, setShowNewStaffModal] = useState(false);
  const [showEditStaffModal, setShowEditStaffModal] = useState(false);
  const [showDeleteStaffModal, setShowDeleteStaffModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);

  const [showNewBranchModal, setShowNewBranchModal] = useState(false);
  const [showEditBranchModal, setShowEditBranchModal] = useState(false);
  const [showDeleteBranchModal, setShowDeleteBranchModal] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);

  // Form State para Nueva/Edición de Sucursal
  const [branchName, setBranchName] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [branchManager, setBranchManager] = useState('');
  const [branchLocation, setBranchLocation] = useState<DireccionCompleta>({
    lat: 19.3824,
    lng: -99.1762,
    formatted_address: 'Av. Insurgentes Sur #1204, Del Valle, CDMX'
  });

  // Form State para Nuevo/Edición de Empleado
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'vet' | 'driver' | 'groomer' | 'manager'>('vet');
  const [photoUrl, setPhotoUrl] = useState('https://randomuser.me/api/portraits/men/32.jpg');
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

  // MOCK DATA: Personal de las Sucursales con Fotos Sincronizadas
  const [staffList, setStaffList] = useState<StaffMember[]>([
    { id: 's1', branchId: '1', name: 'Dr. Roberto Silva', role: 'Médico Veterinario', type: 'vet', status: 'En turno', email: 'roberto@vetcare.com', photoUrl: 'https://randomuser.me/api/portraits/men/32.jpg' },
    { id: 's2', branchId: '1', name: 'Dra. Ana López', role: 'Médica Veterinaria', type: 'vet', status: 'Descanso', email: 'ana@vetcare.com', photoUrl: 'https://randomuser.me/api/portraits/women/44.jpg' },
    { id: 's3', branchId: '1', name: 'Mario López', role: 'Chofer / Unidad 1', type: 'driver', plates: 'JX-1920', vehicle: 'Nissan March', status: 'En ruta', email: 'mario@vetcare.com', photoUrl: 'https://randomuser.me/api/portraits/men/44.jpg' },
    { id: 's4', branchId: '1', name: 'Karla Díaz', role: 'Estilista Canina', type: 'groomer', status: 'En turno', email: 'karla@vetcare.com', photoUrl: 'https://randomuser.me/api/portraits/women/68.jpg' },
    { id: 's5', branchId: '2', name: 'Pedro Gutiérrez', role: 'Chofer / Unidad 2', type: 'driver', plates: 'MY-4422', vehicle: 'Chevrolet Aveo', status: 'En base', email: 'pedro@vetcare.com', photoUrl: 'https://randomuser.me/api/portraits/men/22.jpg' },
  ]);

  // Handlers para SUCURSALES (CRUD)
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
    resetBranchForm();
  };

  const openEditBranchModal = (branch: Branch) => {
    setSelectedBranch(branch);
    setBranchName(branch.name);
    setBranchPhone(branch.phone);
    setBranchManager(branch.manager);
    setBranchLocation({
      lat: branch.lat,
      lng: branch.lng,
      formatted_address: branch.address
    });
    setShowEditBranchModal(true);
  };

  const handleUpdateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBranch) return;

    setBranches(branches.map(b => b.id === selectedBranch.id ? {
      ...b,
      name: branchName,
      phone: branchPhone,
      manager: branchManager,
      address: branchLocation.formatted_address || b.address,
      lat: branchLocation.lat || b.lat,
      lng: branchLocation.lng || b.lng,
    } : b));

    setShowEditBranchModal(false);
    resetBranchForm();
  };

  const handleDeleteBranch = () => {
    if (!selectedBranch) return;
    setBranches(branches.filter(b => b.id !== selectedBranch.id));
    if (activeBranch === selectedBranch.id) {
      const remaining = branches.filter(b => b.id !== selectedBranch.id);
      if (remaining.length > 0) setActiveBranch(remaining[0].id);
    }
    setShowDeleteBranchModal(false);
    setSelectedBranch(null);
  };

  const resetBranchForm = () => {
    setBranchName('');
    setBranchPhone('');
    setBranchManager('');
  };

  // Handlers para PERSONAL (CRUD)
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
      photoUrl: photoUrl,
      plates: role === 'driver' ? licensePlate || 'S/P' : undefined,
      vehicle: role === 'driver' ? vehicleModel || 'Vehículo General' : undefined
    };

    setStaffList([...staffList, newStaff]);
    setShowNewStaffModal(false);
    resetStaffForm();
  };

  const openEditStaffModal = (person: StaffMember) => {
    setSelectedStaff(person);
    setFullName(person.name);
    setEmail(person.email);
    setRole(person.type);
    setPhotoUrl(person.photoUrl || 'https://randomuser.me/api/portraits/men/32.jpg');
    setVehicleModel(person.vehicle || '');
    setLicensePlate(person.plates || '');
    setSelectedBranchId(person.branchId);
    setShowEditStaffModal(true);
  };

  const handleUpdateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaff) return;

    const roleTitles = {
      vet: 'Médico Veterinario',
      driver: 'Chofer / Unidad Móvil',
      groomer: 'Estilista Canino',
      manager: 'Gerente de Sucursal'
    };

    setStaffList(staffList.map(s => s.id === selectedStaff.id ? {
      ...s,
      name: fullName,
      email: email,
      type: role,
      role: roleTitles[role],
      photoUrl: photoUrl,
      vehicle: role === 'driver' ? vehicleModel : undefined,
      plates: role === 'driver' ? licensePlate : undefined,
    } : s));

    setShowEditStaffModal(false);
    resetStaffForm();
  };

  const handleDeleteStaff = () => {
    if (!selectedStaff) return;
    setStaffList(staffList.filter(s => s.id !== selectedStaff.id));
    setShowDeleteStaffModal(false);
    setSelectedStaff(null);
  };

  const resetStaffForm = () => {
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('vet');
    setPhotoUrl('https://randomuser.me/api/portraits/men/32.jpg');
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
            Administración Súper Admin: Edita sucursales, ubicaciones GPS, choferes y fotos del equipo.
          </p>
        </div>

        <Button3D variant="blue" icon={<Plus className="w-4 h-4" />} onClick={() => { resetBranchForm(); setShowNewBranchModal(true); }}>
          Agregar Sucursal (GPS)
        </Button3D>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COL: Lista de Sucursales & Mapa Base */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-black text-slate-900">Mis Sucursales ({branches.length})</h2>

          <div className="flex flex-col gap-3">
            {branches.map(branch => (
              <div
                key={branch.id}
                className={`p-5 rounded-3xl border-2 transition-all flex flex-col gap-3 relative ${
                  activeBranch === branch.id
                    ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-btn-paws'
                    : 'bg-white border-slate-100 hover:border-pawsBlue-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <button onClick={() => setActiveBranch(branch.id)} className="text-left flex-1">
                    <h3 className={`font-black text-lg ${activeBranch === branch.id ? 'text-pawsBlue-700' : 'text-slate-900'}`}>
                      {branch.name}
                    </h3>
                  </button>

                  {/* Acciones Editar/Eliminar Sucursal */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => openEditBranchModal(branch)}
                      className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-50 shadow-xs"
                      title="Editar Sucursal"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => { setSelectedBranch(branch); setShowDeleteBranchModal(true); }}
                      className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center hover:bg-rose-100 shadow-xs"
                      title="Eliminar Sucursal"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 text-xs font-bold text-slate-500" onClick={() => setActiveBranch(branch.id)}>
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-rose-500" /> {branch.address}</span>
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {branch.phone}</span>
                </div>

                <div className="mt-1 pt-3 border-t border-slate-200 flex items-center justify-between text-xs" onClick={() => setActiveBranch(branch.id)}>
                  <span className="font-extrabold text-slate-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Gerente: {branch.manager}
                  </span>
                  <Badge3D variant={activeBranch === branch.id ? 'blue' : 'slate'} className="text-[9px] px-2 py-0">
                    {branch.status}
                  </Badge3D>
                </div>
              </div>
            ))}
          </div>

          {/* Tarjeta de Posicion GPS de la Sucursal Seleccionada */}
          <Card3D className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm flex flex-col gap-3">
            <span className="text-xs font-black text-slate-800 uppercase flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-pawsBlue-600" /> Ubicación GPS de {activeBranchData.name}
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
              <Users className="w-5 h-5 text-emerald-600" /> Directorio del Personal ({currentBranchStaff.length})
            </h2>
            <Button3D
              variant="outline"
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => {
                setSelectedBranchId(activeBranch);
                resetStaffForm();
                setShowNewStaffModal(true);
              }}
            >
              Registrar Personal
            </Button3D>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {currentBranchStaff.map(person => (
              <Card3D key={person.id} className="bg-white border border-slate-100 p-5 rounded-[28px] shadow-clean-card flex flex-col gap-4">

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {/* Foto Oficial del Médico / Chofer */}
                    {person.photoUrl ? (
                      <img
                        src={person.photoUrl}
                        alt={person.name}
                        className="w-12 h-12 rounded-2xl object-cover border-2 border-pawsBlue-500 shadow-sm"
                      />
                    ) : (
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white shadow-sm
                        ${person.type === 'vet' ? 'bg-pawsBlue-500' : person.type === 'driver' ? 'bg-amber-500' : person.type === 'manager' ? 'bg-purple-600' : 'bg-pink-500'}`}
                      >
                        {person.type === 'vet' && <Stethoscope className="w-6 h-6" />}
                        {person.type === 'driver' && <Car className="w-6 h-6" />}
                        {person.type === 'groomer' && <Scissors className="w-6 h-6" />}
                        {person.type === 'manager' && <Building2 className="w-6 h-6" />}
                      </div>
                    )}
                    <div>
                      <h3 className="font-black text-sm text-slate-900">{person.name}</h3>
                      <p className="text-xs font-bold text-slate-500">{person.role}</p>
                    </div>
                  </div>

                  <Badge3D variant={person.status === 'En turno' ? 'green' : person.status === 'En ruta' ? 'amber' : 'slate'} className="px-2 py-0">
                    {person.status}
                  </Badge3D>
                </div>

                <div className="flex flex-col gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                    <span>Correo:</span>
                    <span className="text-slate-900 truncate max-w-[150px]">{person.email}</span>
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

                {/* Acciones Editar / Eliminar Personal */}
                <div className="flex gap-2">
                  <Button3D variant="outline" fullWidth size="sm" icon={<Edit2 className="w-3.5 h-3.5" />} onClick={() => openEditStaffModal(person)}>
                    Editar
                  </Button3D>
                  <Button3D variant="ghost" size="sm" icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />} onClick={() => { setSelectedStaff(person); setShowDeleteStaffModal(true); }}>
                    Eliminar
                  </Button3D>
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
              <button onClick={() => setShowNewBranchModal(false)} className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterBranch} className="flex flex-col gap-4">
              <Input3D label="Nombre de la Sucursal" placeholder="Ej. Sucursal Sur / Coyoacán" value={branchName} onChange={(e) => setBranchName(e.target.value)} required />
              <div className="grid grid-cols-2 gap-3">
                <Input3D label="Teléfono de Contacto" placeholder="+52 55 1122 3344" value={branchPhone} onChange={(e) => setBranchPhone(e.target.value)} />
                <Input3D label="Gerente de Sucursal" placeholder="Ej. Dr. Carlos Ruiz" value={branchManager} onChange={(e) => setBranchManager(e.target.value)} />
              </div>
              <BuscadorDireccionMaps label="Ubicación Exacta de la Sucursal en Mapa (Google Maps & Places)" centroInicial={{ lat: 19.3824, lng: -99.1762 }} onChange={(loc) => setBranchLocation(loc)} alturaMapa={240} />
              <div className="mt-2 flex gap-3">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowNewBranchModal(false)}>Cancelar</Button3D>
                <Button3D type="submit" variant="blue" fullWidth icon={<ShieldCheck className="w-4 h-4" />}>Guardar Sucursal</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Editar Sucursal con Mapa GPS */}
      {showEditBranchModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-xl w-full p-6 flex flex-col gap-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <Edit2 className="w-5 h-5 text-pawsBlue-600" /> Editar {selectedBranch?.name}
                </h3>
                <p className="text-xs text-slate-500 font-bold mt-0.5">Actualiza el nombre, teléfono y ubicación GPS.</p>
              </div>
              <button onClick={() => setShowEditBranchModal(false)} className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateBranch} className="flex flex-col gap-4">
              <Input3D label="Nombre de la Sucursal" value={branchName} onChange={(e) => setBranchName(e.target.value)} required />
              <div className="grid grid-cols-2 gap-3">
                <Input3D label="Teléfono" value={branchPhone} onChange={(e) => setBranchPhone(e.target.value)} />
                <Input3D label="Gerente" value={branchManager} onChange={(e) => setBranchManager(e.target.value)} />
              </div>
              <BuscadorDireccionMaps label="Ajustar Posición GPS en Mapa" centroInicial={{ lat: branchLocation.lat || 19.3824, lng: branchLocation.lng || -99.1762 }} onChange={(loc) => setBranchLocation(loc)} alturaMapa={240} />
              <div className="mt-2 flex gap-3">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowEditBranchModal(false)}>Cancelar</Button3D>
                <Button3D type="submit" variant="blue" fullWidth icon={<ShieldCheck className="w-4 h-4" />}>Actualizar Sucursal</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Eliminar Sucursal */}
      {showDeleteBranchModal && selectedBranch && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-md w-full p-6 flex flex-col gap-5 text-center">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">¿Eliminar {selectedBranch.name}?</h3>
              <p className="text-xs text-slate-500 font-bold mt-1">Esta acción eliminará la sucursal y desafiliará su personal.</p>
            </div>
            <div className="flex gap-3">
              <Button3D variant="ghost" fullWidth onClick={() => setShowDeleteBranchModal(false)}>Cancelar</Button3D>
              <Button3D variant="rose" fullWidth onClick={handleDeleteBranch}>Confirmar Eliminación</Button3D>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Dar de Alta o Editar Empleado / Chofer */}
      {(showNewStaffModal || showEditStaffModal) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-5 my-8">

            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  {showEditStaffModal ? `Editar Personal: ${selectedStaff?.name}` : 'Dar de Alta Personal'}
                </h3>
                <p className="text-xs text-slate-500 font-bold mt-0.5">Captura la foto oficial, rol y datos de acceso.</p>
              </div>
              <button onClick={() => { setShowNewStaffModal(false); setShowEditStaffModal(false); }} className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={showEditStaffModal ? handleUpdateStaff : handleRegisterStaff} className="flex flex-col gap-4">

              {/* Selector de Foto / Avatar Oficial */}
              <div className="flex flex-col gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                <label className="text-xs font-black text-slate-800 uppercase flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-pawsBlue-600" /> Foto de Perfil Oficial
                </label>
                <div className="flex items-center gap-3">
                  <img src={photoUrl} alt="Avatar Preview" className="w-14 h-14 rounded-2xl object-cover border-2 border-pawsBlue-500 shadow-sm shrink-0" />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <span className="text-[10px] font-bold text-slate-500">Avatares oficiales sugeridos:</span>
                    <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
                      {PRESET_AVATARS.map((av, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPhotoUrl(av.url)}
                          className={`w-8 h-8 rounded-xl overflow-hidden border-2 transition-all ${
                            photoUrl === av.url ? 'border-pawsBlue-600 scale-110 shadow-sm' : 'border-slate-200 opacity-60'
                          }`}
                        >
                          <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <Input3D
                  label="O ingresa URL de Foto Personalizada"
                  placeholder="https://..."
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                />
              </div>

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
              <Input3D label="Nombre Completo" placeholder="Ej. Mario López" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <Input3D label="Correo Electrónico" type="email" placeholder="mario@vetcare.com" value={email} onChange={(e) => setEmail(e.target.value)} required />

              {/* CAMPOS ESPECÍFICOS DE CHOFER */}
              {role === 'driver' && (
                <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-2xl flex flex-col gap-3 animate-in fade-in duration-150">
                  <div className="flex items-center gap-2 text-xs font-black text-amber-800">
                    <Car className="w-4 h-4 text-amber-600" /> Datos de la Unidad Móvil / Vehículo
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input3D label="Modelo del Vehículo" placeholder="Ej. Nissan March 2024" value={vehicleModel} onChange={(e) => setVehicleModel(e.target.value)} required />
                    <Input3D label="Placas del Vehículo" placeholder="Ej. JX-1920" value={licensePlate} onChange={(e) => setLicensePlate(e.target.value)} required />
                  </div>
                </div>
              )}

              <div className="mt-2 flex gap-3">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => { setShowNewStaffModal(false); setShowEditStaffModal(false); }}>
                  Cancelar
                </Button3D>
                <Button3D type="submit" variant="blue" fullWidth icon={<ShieldCheck className="w-4 h-4" />}>
                  {showEditStaffModal ? 'Guardar Cambios' : 'Registrar Personal'}
                </Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Eliminar Personal */}
      {showDeleteStaffModal && selectedStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-md w-full p-6 flex flex-col gap-5 text-center">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">¿Eliminar a {selectedStaff.name}?</h3>
              <p className="text-xs text-slate-500 font-bold mt-1">Esta acción eliminará al empleado del directorio de la sucursal.</p>
            </div>
            <div className="flex gap-3">
              <Button3D variant="ghost" fullWidth onClick={() => setShowDeleteStaffModal(false)}>Cancelar</Button3D>
              <Button3D variant="rose" fullWidth onClick={handleDeleteStaff}>Confirmar Eliminación</Button3D>
            </div>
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
