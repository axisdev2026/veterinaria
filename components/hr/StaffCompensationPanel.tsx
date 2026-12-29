'use client';

import React, { useMemo, useState } from 'react';
import * as api from '@/lib/operations/api';
import type { ProfileDirectoryItem } from '@/lib/operations/api';
import {
  EMPLOYMENT_TYPE_LABELS,
  PAY_FREQUENCY_LABELS,
  type Branch,
  type EmploymentType,
  type HrStatus,
  type PayFrequency,
  type StaffHrProfile,
} from '@/lib/operations/types';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Users,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Stethoscope,
  Scissors,
  Car,
  ShieldCheck,
  Wallet,
  Save,
  X,
  Phone,
  Mail,
  Building2,
} from 'lucide-react';

interface StaffCompensationPanelProps {
  users: ProfileDirectoryItem[];
  branches: Branch[];
  hrProfiles: StaffHrProfile[];
  onReload: () => Promise<void> | void;
  onAddStaff: () => void;
  isAdmin: boolean;
}

interface HrFormState {
  position_title: string;
  employment_type: EmploymentType;
  base_amount: string;
  pay_frequency: PayFrequency;
  commission_rate: string;
  per_service_fee: string;
  hire_date: string;
  payment_method: string;
  payment_details: string;
  status: HrStatus;
  notes: string;
}

function roleIcon(role: string) {
  if (role === 'vet') return <Stethoscope className="w-4 h-4" />;
  if (role === 'groomer') return <Scissors className="w-4 h-4" />;
  if (role === 'driver') return <Car className="w-4 h-4" />;
  return <ShieldCheck className="w-4 h-4" />;
}

function defaultForm(): HrFormState {
  return {
    position_title: '',
    employment_type: 'salary',
    base_amount: '',
    pay_frequency: 'biweekly',
    commission_rate: '',
    per_service_fee: '',
    hire_date: api.todayLocalISO(),
    payment_method: 'Transferencia',
    payment_details: '',
    status: 'active',
    notes: '',
  };
}

function formFromProfile(hr: StaffHrProfile): HrFormState {
  return {
    position_title: hr.position_title ?? '',
    employment_type: hr.employment_type,
    base_amount: Number(hr.base_amount) ? String(hr.base_amount) : '',
    pay_frequency: hr.pay_frequency,
    commission_rate: Number(hr.commission_rate) ? String(hr.commission_rate) : '',
    per_service_fee: Number(hr.per_service_fee) ? String(hr.per_service_fee) : '',
    hire_date: hr.hire_date || api.todayLocalISO(),
    payment_method: hr.payment_method ?? '',
    payment_details: hr.payment_details ?? '',
    status: hr.status,
    notes: hr.notes ?? '',
  };
}

const inputClass =
  'w-full rounded-xl border-2 border-slate-100 bg-white px-3 py-2.5 text-[11px] font-bold text-slate-800 outline-none focus:border-pawsBlue-400';
const labelClass = 'flex flex-col gap-1 text-[9px] font-black uppercase tracking-wider text-slate-500';

export default function StaffCompensationPanel({
  users,
  branches,
  hrProfiles,
  onReload,
  onAddStaff,
  isAdmin,
}: StaffCompensationPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<HrFormState>(defaultForm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const hrByStaff = useMemo(() => {
    const map = new Map<string, StaffHrProfile>();
    hrProfiles.forEach((h) => map.set(h.staff_id, h));
    return map;
  }, [hrProfiles]);

  const staff = useMemo(
    () =>
      users
        .filter((u) => ['admin', 'manager', 'vet', 'groomer', 'driver'].includes(u.role))
        .sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [users]
  );

  const openEditor = (member: ProfileDirectoryItem) => {
    setError(null);
    setSuccess(null);
    if (editingId === member.id) {
      setEditingId(null);
      return;
    }
    const hr = hrByStaff.get(member.id);
    setForm(hr ? formFromProfile(hr) : defaultForm());
    setEditingId(member.id);
  };

  const update = <K extends keyof HrFormState>(key: K, value: HrFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (member: ProfileDirectoryItem) => {
    setError(null);
    setSuccess(null);
    const type = form.employment_type;
    const base = type === 'salary' || type === 'mixed' ? Number(form.base_amount || 0) : 0;
    const commission = type === 'honorarios' || type === 'mixed' ? Number(form.commission_rate || 0) : 0;
    const fee = type === 'honorarios' || type === 'mixed' ? Number(form.per_service_fee || 0) : 0;

    if (!Number.isFinite(base) || base < 0) {
      setError('El sueldo base debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      setError('La comisión debe estar entre 0 y 100%.');
      return;
    }
    if (!Number.isFinite(fee) || fee < 0) {
      setError('La tarifa por servicio debe ser un número mayor o igual a 0.');
      return;
    }
    if (!form.hire_date) {
      setError('Selecciona la fecha de ingreso.');
      return;
    }

    setSaving(true);
    try {
      await api.upsertStaffHrProfile({
        staff_id: member.id,
        position_title: form.position_title.trim() || null,
        employment_type: type,
        base_amount: base,
        pay_frequency: form.pay_frequency,
        commission_rate: commission,
        per_service_fee: fee,
        hire_date: form.hire_date,
        payment_method: form.payment_method.trim() || null,
        payment_details: form.payment_details.trim() || null,
        status: form.status,
        notes: form.notes.trim() || null,
      });
      await onReload();
      setSuccess(`Esquema de pago de ${member.full_name} guardado.`);
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el esquema de RH.');
    } finally {
      setSaving(false);
    }
  };

  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name ?? 'Sin sucursal';

  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white border-2 border-slate-100 rounded-3xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-pawsBlue-500" /> Equipo y esquema de compensación
            </h2>
            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
              Define si cada persona cobra sueldo fijo, honorarios por servicio o mixto. Los ingresos se calculan
              automáticamente con las citas completadas.
            </p>
          </div>
          {isAdmin && (
            <Button3D variant="blue" size="sm" onClick={onAddStaff} icon={<Plus className="w-4 h-4" />}>
              Agregar persona
            </Button3D>
          )}
        </div>
        {!isAdmin && (
          <p className="mt-3 text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2">
            Solo un administrador puede dar de alta cuentas nuevas. Como gerente puedes configurar el esquema de RH y
            registrar pagos.
          </p>
        )}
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

      {staff.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center">
          <Users className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-xs font-black text-slate-600 mt-2">Aún no hay personal registrado</p>
          <p className="text-[10px] font-semibold text-slate-400 mt-1">
            Agrega a tu primer veterinario, estilista o chofer para que pueda iniciar sesión con su propio panel.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {staff.map((member) => {
            const hr = hrByStaff.get(member.id);
            const isEditing = editingId === member.id;
            const type = form.employment_type;
            return (
              <div
                key={member.id}
                className="bg-white border-2 border-slate-100 rounded-3xl p-4 flex flex-col gap-3"
              >
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-pawsBlue-50 text-pawsBlue-600 flex items-center justify-center shrink-0 overflow-hidden">
                      {member.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={member.avatar_url} alt={member.full_name} className="w-full h-full object-cover" />
                      ) : (
                        roleIcon(member.role)
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-black text-slate-900 truncate">{member.full_name}</p>
                        <Badge3D variant="blue" className="text-[9px]">
                          {api.roleLabel(member.role)}
                        </Badge3D>
                        {hr ? (
                          <Badge3D variant={hr.status === 'active' ? 'green' : 'slate'} className="text-[9px]">
                            {hr.status === 'active' ? 'Activo' : 'Inactivo'}
                          </Badge3D>
                        ) : (
                          <Badge3D variant="amber" className="text-[9px]">
                            Sin esquema
                          </Badge3D>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3" /> {member.email}
                        </span>
                        {member.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {member.phone}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3" /> {branchName(member.branch_id)}
                        </span>
                      </p>
                      <p className="text-[10px] font-black text-pawsBlue-700 mt-1 flex items-center gap-1">
                        <Wallet className="w-3 h-3" /> {api.compensationSummary(hr)}
                        {hr?.position_title ? ` · ${hr.position_title}` : ''}
                      </p>
                    </div>
                  </div>
                  <Button3D
                    variant={isEditing ? 'outline' : 'outline'}
                    size="sm"
                    onClick={() => openEditor(member)}
                  >
                    {isEditing ? 'Cerrar' : hr ? 'Editar RH' : 'Configurar RH'}
                  </Button3D>
                </div>

                {isEditing && (
                  <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <label className={labelClass}>
                        Puesto / cargo
                        <input
                          value={form.position_title}
                          onChange={(e) => update('position_title', e.target.value)}
                          placeholder="Ej. Veterinario, Groomer, Chofer"
                          className={inputClass}
                        />
                      </label>
                      <label className={labelClass}>
                        Esquema de pago
                        <select
                          value={form.employment_type}
                          onChange={(e) => update('employment_type', e.target.value as EmploymentType)}
                          className={inputClass}
                        >
                          {(Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((t) => (
                            <option key={t} value={t}>
                              {EMPLOYMENT_TYPE_LABELS[t]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        Frecuencia de pago / corte
                        <select
                          value={form.pay_frequency}
                          onChange={(e) => update('pay_frequency', e.target.value as PayFrequency)}
                          className={inputClass}
                        >
                          {(Object.keys(PAY_FREQUENCY_LABELS) as PayFrequency[]).map((f) => (
                            <option key={f} value={f}>
                              {PAY_FREQUENCY_LABELS[f]}
                            </option>
                          ))}
                        </select>
                      </label>

                      {(type === 'salary' || type === 'mixed') && (
                        <label className={labelClass}>
                          Sueldo base por periodo ({PAY_FREQUENCY_LABELS[form.pay_frequency].toLowerCase()})
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.base_amount}
                            onChange={(e) => update('base_amount', e.target.value)}
                            placeholder="0.00"
                            className={inputClass}
                          />
                        </label>
                      )}

                      {(type === 'honorarios' || type === 'mixed') && (
                        <>
                          <label className={labelClass}>
                            Comisión sobre servicios completados (%)
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={form.commission_rate}
                              onChange={(e) => update('commission_rate', e.target.value)}
                              placeholder="0"
                              className={inputClass}
                            />
                          </label>
                          <label className={labelClass}>
                            Tarifa fija por servicio completado ($)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={form.per_service_fee}
                              onChange={(e) => update('per_service_fee', e.target.value)}
                              placeholder="0.00"
                              className={inputClass}
                            />
                          </label>
                        </>
                      )}

                      <label className={labelClass}>
                        Fecha de ingreso
                        <input
                          type="date"
                          value={form.hire_date}
                          onChange={(e) => update('hire_date', e.target.value)}
                          className={inputClass}
                        />
                      </label>
                      <label className={labelClass}>
                        Estatus
                        <select
                          value={form.status}
                          onChange={(e) => update('status', e.target.value as HrStatus)}
                          className={inputClass}
                        >
                          <option value="active">Activo</option>
                          <option value="inactive">Inactivo</option>
                        </select>
                      </label>
                      <label className={labelClass}>
                        Método de pago
                        <input
                          value={form.payment_method}
                          onChange={(e) => update('payment_method', e.target.value)}
                          placeholder="Transferencia, efectivo, etc."
                          className={inputClass}
                        />
                      </label>
                      <label className={labelClass}>
                        Datos de pago (banco / CLABE / referencia)
                        <input
                          value={form.payment_details}
                          onChange={(e) => update('payment_details', e.target.value)}
                          placeholder="Opcional"
                          className={inputClass}
                        />
                      </label>
                      <label className={labelClass}>
                        Notas internas
                        <input
                          value={form.notes}
                          onChange={(e) => update('notes', e.target.value)}
                          placeholder="Opcional"
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="bg-pawsBlue-50/60 border border-pawsBlue-100 rounded-2xl px-3 py-2 text-[10px] font-semibold text-slate-600">
                      {type === 'salary' &&
                        'Sueldo fijo: recibe el monto base proporcional a los días del periodo seleccionado en nómina. No genera comisiones por servicio.'}
                      {type === 'honorarios' &&
                        'Honorarios: cobra por los servicios completados en el periodo, según el % de comisión y/o la tarifa fija por servicio.'}
                      {type === 'mixed' &&
                        'Mixto: recibe sueldo base proporcional al periodo más comisiones y/o tarifa fija por cada servicio completado.'}
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button3D
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingId(null)}
                        disabled={saving}
                        icon={<X className="w-3.5 h-3.5" />}
                      >
                        Cancelar
                      </Button3D>
                      <Button3D
                        variant="blue"
                        size="sm"
                        onClick={() => void handleSave(member)}
                        disabled={saving}
                        icon={saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      >
                        {saving ? 'Guardando...' : 'Guardar RH'}
                      </Button3D>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
