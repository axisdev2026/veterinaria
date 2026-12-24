'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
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
  CheckCircle2
} from 'lucide-react';

export default function AdminBranchesPage() {
  const [activeBranch, setActiveBranch] = useState('1');

  // MOCK DATA: Sucursales
  const branches = [
    {
      id: '1',
      name: 'Sucursal Centro',
      address: 'Av. Insurgentes Sur #1204',
      phone: '+52 55 1234 5678',
      manager: 'Dr. Roberto Silva',
      status: 'Operativa'
    },
    {
      id: '2',
      name: 'Sucursal Norte',
      address: 'Plaza Satélite, Local 45',
      phone: '+52 55 9876 5432',
      manager: 'Dra. Elena Ramos',
      status: 'Operativa'
    }
  ];

  // MOCK DATA: Personal de la Sucursal Centro
  const staff = [
    { id: 's1', name: 'Dr. Roberto Silva', role: 'Médico Veterinario', type: 'vet', status: 'En turno' },
    { id: 's2', name: 'Dra. Ana López', role: 'Médica Veterinaria', type: 'vet', status: 'Descanso' },
    { id: 's3', name: 'Mario López', role: 'Chofer / Unidad Móvil', type: 'driver', plates: 'JX-1920', status: 'En ruta' },
    { id: 's4', name: 'Karla Díaz', role: 'Estilista Canina', type: 'groomer', status: 'En turno' },
  ];

  return (
    <div className="flex flex-col gap-8 pb-10 font-sans">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="w-8 h-8 text-pawsBlue-600" /> Sucursales y Personal
          </h1>
          <p className="text-slate-500 font-bold text-sm mt-1">
            Administra ubicaciones, gerentes, doctores, choferes y unidades.
          </p>
        </div>

        <Button3D variant="blue" icon={<Plus className="w-4 h-4" />}>
          Agregar Sucursal
        </Button3D>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COL: Lista de Sucursales */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-black text-slate-900">Mis Sucursales</h2>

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
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {branch.address}</span>
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {branch.phone}</span>
                </div>

                <div className="mt-1 pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Gerente: {branch.manager}
                  </span>
                  <Badge3D variant={activeBranch === branch.id ? 'blue' : 'slate'} className="text-[9px] px-2 py-0">
                    {branch.status}
                  </Badge3D>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT COL: Personal de la sucursal seleccionada */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" /> Directorio del Personal (Centro)
            </h2>
            <Button3D variant="outline" size="sm" icon={<Plus className="w-4 h-4" />}>
              Nuevo Empleado
            </Button3D>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {staff.map(person => (
              <Card3D key={person.id} className="bg-white border border-slate-100 p-5 rounded-[28px] shadow-clean-card flex flex-col gap-4">

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-white shadow-sm
                      ${person.type === 'vet' ? 'bg-pawsBlue-500' : person.type === 'driver' ? 'bg-amber-500' : 'bg-pink-500'}`}
                    >
                      {person.type === 'vet' && <Stethoscope className="w-6 h-6" />}
                      {person.type === 'driver' && <Car className="w-6 h-6" />}
                      {person.type === 'groomer' && <Scissors className="w-6 h-6" />}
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

                  {person.plates && (
                    <div className="flex items-center justify-between text-xs font-bold border-t border-slate-200 pt-2 mt-1">
                      <span className="text-slate-500">Placas Vehículo:</span>
                      <span className="text-slate-900 bg-slate-200 px-1.5 rounded">{person.plates}</span>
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
    </div>
  );
}
