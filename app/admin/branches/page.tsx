'use client';

import React, { useEffect, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import type { Branch } from '@/lib/operations/types';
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
  ShieldCheck,
  Edit2,
  Trash2,
  AlertCircle,
  Loader2,
  Save,
} from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'client', label: 'Cliente' },
  { value: 'admin', label: 'Administrador' },
  { value: 'manager', label: 'Gerente' },
  { value: 'vet', label: 'Veterinario' },
  { value: 'groomer', label: 'Estilista' },
  { value: 'driver', label: 'Chofer' },
];

function roleIcon(role: string) {
  if (role === 'vet') return <Stethoscope className="w-4 h-4" />;
  if (role === 'groomer') return <Scissors className="w-4 h-4" />;
  if (role === 'driver') return <Car className="w-4 h-4" />;
  if (role === 'admin' || role === 'manager') return <ShieldCheck className="w-4 h-4" />;
  return <User className="w-4 h-4" />;
}

function BranchesContent() {
  const { profile, branches, refreshCatalog } = useOperations();
  const isAdmin = profile?.role === 'admin';
  const [users, setUsers] = useState<api.ProfileDirectoryItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [managerName, setManagerName] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('19:00');
  const [workingDays, setWorkingDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [addressInfo, setAddressInfo] = useState<DireccionCompleta>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyStaffId, setBusyStaffId] = useState<string | null>(null);

  const loadUsers = async () => {
    try {
      const list = await api.fetchProfilesDirectory();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los usuarios.');
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const openNew = () => {
    setEditing(null);
    setName('');
    setAddress('');
    setPhone('');
    setManagerName('');
    setLat(null);
    setLng(null);
    setOpenTime('09:00');
    setCloseTime('19:00');
    setWorkingDays([1, 2, 3, 4, 5, 6]);
    setAddressInfo({});
    setError(null);
    setShowForm(true);
  };

  const openEdit = (branch: Branch) => {
    setEditing(branch);
    setName(branch.name);
    setAddress(branch.address);
    setPhone(branch.phone ?? '');
    setManagerName(branch.manager_name ?? '');
    setLat(branch.lat);
    setLng(branch.lng);
    setOpenTime((branch.open_time ?? '09:00').slice(0, 5));
    setCloseTime((branch.close_time ?? '19:00').slice(0, 5));
    setWorkingDays(branch.working_days?.length ? branch.working_days : [1, 2, 3, 4, 5, 6]);
    setAddressInfo({ formatted_address: branch.address, lat: branch.lat ?? undefined, lng: branch.lng ?? undefined });
    setError(null);
    setShowForm(true);
  };

  const toggleWorkingDay = (day: number) => {
    setWorkingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) {
      setError('Nombre y dirección son obligatorios.');
      return;
    }
    if (workingDays.length === 0) {
      setError('Selecciona al menos un día de atención.');
      return;
    }
    if (closeTime <= openTime) {
      setError('La hora de cierre debe ser posterior a la de apertura.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (editing) {
        await api.updateBranch(editing.id, {
          name: name.trim(),
          address: address.trim(),
          phone: phone.trim() || null,
          manager_name: managerName.trim() || null,
          lat,
          lng,
          open_time: openTime,
          close_time: closeTime,
          working_days: workingDays,
        });
        setSuccess('Sucursal actualizada.');
      } else {
        await api.createBranch({
          name: name.trim(),
          address: address.trim(),
          phone: phone.trim() || null,
          manager_name: managerName.trim() || null,
          lat,
          lng,
          open_time: openTime,
          close_time: closeTime,
          working_days: workingDays,
        });
        setSuccess('Sucursal creada.');
      }
      setShowForm(false);
      await refreshCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la sucursal.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (branch: Branch) => {
    if (!window.confirm(`¿Eliminar la sucursal "${branch.name}"? Esta acción no se puede deshacer.`)) return;
    setError(null);
    try {
      await api.deleteBranch(branch.id);
      setSuccess('Sucursal eliminada.');
      await refreshCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la sucursal.');
    }
  };

  const handleToggleActive = async (branch: Branch) => {
    try {
      await api.updateBranch(branch.id, { is_active: !branch.is_active });
      await refreshCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la sucursal.');
    }
  };

  const handleStaffUpdate = async (id: string, patch: { role?: string; branch_id?: string | null }) => {
    setBusyStaffId(id);
    setError(null);
    setSuccess(null);
    try {
      await api.updateStaffProfile(id, patch);
      setSuccess('Usuario actualizado.');
      await loadUsers();
      await refreshCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar al personal.');
    } finally {
      setBusyStaffId(null);
    }
  };

  const vets = users.filter((s) => s.role === 'vet');
  const drivers = users.filter((s) => s.role === 'driver');

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Configuración real</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Sucursales & Personal</h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5">
            {branches.length} sucursal(es) · {vets.length} veterinario(s) · {drivers.length} chofer(es)
          </p>
        </div>
        <Button3D variant="blue" size="sm" onClick={openNew} icon={<Plus className="w-4 h-4" />}>
          Nueva sucursal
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

      {showForm && (
        <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-black text-slate-900">
              {editing ? `Editar: ${editing.name}` : 'Nueva sucursal'}
            </h2>
            <button onClick={() => setShowForm(false)} className="text-slate-400">
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input3D label="Nombre *" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sucursal Centro" />
              <Input3D label="Teléfono" value={phone} onChange={(e) => setPhone(e.target.value)} icon={<Phone className="w-4 h-4" />} />
              <Input3D label="Responsable" value={managerName} onChange={(e) => setManagerName(e.target.value)} icon={<User className="w-4 h-4" />} />
            </div>
            <div>
              <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">Dirección *</label>
              <div className="mt-1.5">
                <BuscadorDireccionMaps
                  valor={addressInfo}
                  onChange={(datos) => {
                    setAddressInfo(datos);
                    const composed = [
                      [datos.calle, datos.numero].filter(Boolean).join(' '),
                      datos.colonia,
                      datos.codigo_postal,
                      datos.municipio || datos.ciudad,
                      datos.estado,
                    ]
                      .filter(Boolean)
                      .join(', ');
                    setAddress(datos.formatted_address || composed || address);
                    if (datos.lat) setLat(datos.lat);
                    if (datos.lng) setLng(datos.lng);
                  }}
                  centroInicial={lat && lng ? { lat, lng } : { lat: 19.3824, lng: -99.1762 }}
                  label="Busca la dirección de la sucursal o mueve el pin"
                  alturaMapa={200}
                />
              </div>
              <Input3D
                className="mt-2"
                placeholder="Dirección escrita"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input3D label="Latitud" type="number" step="0.000001" value={lat ?? ''} onChange={(e) => setLat(e.target.value ? Number(e.target.value) : null)} />
              <Input3D label="Longitud" type="number" step="0.000001" value={lng ?? ''} onChange={(e) => setLng(e.target.value ? Number(e.target.value) : null)} />
            </div>
            <div className="bg-slate-50 rounded-2xl border border-slate-100 p-3.5 flex flex-col gap-3">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Horario de atención (se usa para calcular disponibilidad real)
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                <label className="flex flex-col gap-1 text-[10px] font-black uppercase text-slate-500">
                  Apertura
                  <input
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="rounded-xl border-2 border-white bg-white p-2.5 text-xs font-black text-slate-800 outline-none focus:border-pawsBlue-400"
                  />
                </label>
                <label className="flex flex-col gap-1 text-[10px] font-black uppercase text-slate-500">
                  Cierre
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="rounded-xl border-2 border-white bg-white p-2.5 text-xs font-black text-slate-800 outline-none focus:border-pawsBlue-400"
                  />
                </label>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase text-slate-500 mb-1.5">Días de atención</p>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                    const active = workingDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleWorkingDay(day)}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black border-2 transition ${
                          active
                            ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {api.WEEKDAY_LABELS[day]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button3D type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>Cancelar</Button3D>
              <Button3D type="submit" variant="blue" size="sm" disabled={saving} icon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}>
                {saving ? 'Guardando...' : 'Guardar sucursal'}
              </Button3D>
            </div>
          </form>
        </Card3D>
      )}

      {/* Branches list */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {branches.length === 0 ? (
          <Card3D interactive={false} className="bg-white border-2 border-dashed border-slate-200 text-center py-12 md:col-span-2">
            <Building2 className="w-10 h-10 mx-auto text-slate-300" />
            <p className="font-black text-sm text-slate-700 mt-3">No hay sucursales registradas</p>
            <p className="text-[11px] font-semibold text-slate-500 mt-1">Crea la primera para que los clientes puedan agendar.</p>
          </Card3D>
        ) : (
          branches.map((branch) => (
            <Card3D key={branch.id} interactive={false} className={`bg-white border-2 p-5 ${branch.is_active ? 'border-slate-100' : 'border-slate-200 opacity-70'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-pawsBlue-50 flex items-center justify-center text-pawsBlue-600">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-slate-900">{branch.name}</h3>
                    <Badge3D variant={branch.is_active ? 'green' : 'slate'} className="text-[9px] mt-1">
                      {branch.is_active ? 'Activa' : 'Inactiva'}
                    </Badge3D>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => openEdit(branch)} className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600" title="Editar">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => void handleDelete(branch)} className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500" title="Eliminar">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-1.5 text-[11px] font-bold text-slate-600">
                <span className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> {branch.address}
                </span>
                {branch.phone && (
                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {branch.phone}</span>
                )}
                {branch.manager_name && (
                  <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-slate-400" /> {branch.manager_name}</span>
                )}
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  {api.branchHoursLabel(branch)} ·{' '}
                  {(branch.working_days?.length ? [...branch.working_days].sort((a, b) => a - b) : [])
                    .map((d) => api.WEEKDAY_LABELS[d] ?? d)
                    .join(', ') || 'Sin días configurados'}
                </span>
                <span className="text-[10px] text-slate-400">
                  {branch.lat && branch.lng ? `GPS: ${branch.lat.toFixed(4)}, ${branch.lng.toFixed(4)}` : 'Sin coordenadas GPS'}
                </span>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  {users.filter((s) => s.branch_id === branch.id).length} persona(s) asignada(s)
                </span>
                <button
                  onClick={() => void handleToggleActive(branch)}
                  className="text-[10px] font-black text-pawsBlue-600 uppercase"
                >
                  {branch.is_active ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            </Card3D>
          ))
        )}
      </div>

      {/* Staff */}
      <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-pawsBlue-500" /> Usuarios, personal y choferes ({users.length})
            </h2>
            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
              {isAdmin
                ? 'Como administrador puedes promover a un cliente registrado a veterinario, chofer o gerente.'
                : 'Solo un administrador puede cambiar roles y sucursales.'}
            </p>
          </div>
        </div>

        {loadingUsers ? (
          <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs font-black uppercase">Cargando usuarios...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-9 h-9 mx-auto text-slate-300" />
            <p className="text-xs font-black text-slate-600 mt-2">Aún no hay personal registrado</p>
            <p className="text-[10px] font-semibold text-slate-400 mt-1 max-w-md mx-auto">
              Crea las cuentas de doctores, gerentes y choferes en Supabase Auth y cambia su rol aquí (o desde SQL).
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {users.map((member) => (
              <div key={member.id} className="flex flex-col md:flex-row md:items-center gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {member.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={member.avatar_url} alt={member.full_name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-pawsBlue-600 shrink-0">
                      {roleIcon(member.role)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 truncate">{member.full_name}</p>
                    <p className="text-[10px] font-bold text-slate-500 truncate">
                      {api.roleLabel(member.role)} · {member.email}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 md:w-auto">
                  {isAdmin ? (
                    <>
                      <select
                        value={member.role}
                        disabled={busyStaffId === member.id}
                        onChange={(e) => void handleStaffUpdate(member.id, { role: e.target.value })}
                        className="text-[11px] font-bold bg-white border border-slate-200 rounded-xl p-2 text-slate-800 min-w-[140px]"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                      <select
                        value={member.branch_id ?? ''}
                        disabled={busyStaffId === member.id}
                        onChange={(e) => void handleStaffUpdate(member.id, { branch_id: e.target.value || null })}
                        className="text-[11px] font-bold bg-white border border-slate-200 rounded-xl p-2 text-slate-800 min-w-[150px]"
                      >
                        <option value="">Sin sucursal</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <Badge3D variant="slate" className="text-[10px]">
                      {branches.find((b) => b.id === member.branch_id)?.name ?? 'Sin sucursal'}
                    </Badge3D>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card3D>
    </div>
  );
}

export default function AdminBranchesPage() {
  return (
    <GoogleMapsProvider>
      <BranchesContent />
    </GoogleMapsProvider>
  );
}
