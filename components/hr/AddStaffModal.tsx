'use client';

import React, { useEffect, useState } from 'react';
import * as api from '@/lib/operations/api';
import type { CreateStaffAccountResult } from '@/lib/operations/api';
import {
  EMPLOYMENT_TYPE_LABELS,
  PAY_FREQUENCY_LABELS,
  type Branch,
  type EmploymentType,
  type PayFrequency,
} from '@/lib/operations/types';
import { Button3D } from '@/components/ui/Button3D';
import {
  UserPlus,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Copy,
  KeyRound,
  Mail,
} from 'lucide-react';

interface AddStaffModalProps {
  open: boolean;
  onClose: () => void;
  branches: Branch[];
  onCreated: (result: CreateStaffAccountResult) => void;
}

const ROLE_OPTIONS = [
  { value: 'vet', label: 'Médico Veterinario', home: 'Panel Veterinario (citas, expedientes e ingresos)' },
  { value: 'groomer', label: 'Estilista / Groomer', home: 'Panel de Estilista (citas de estética e ingresos)' },
  { value: 'driver', label: 'Chofer', home: 'Panel de Chofer (traslados, GPS e ingresos)' },
  { value: 'manager', label: 'Gerente', home: 'Panel Administrativo (operación, RH y finanzas)' },
  { value: 'admin', label: 'Administrador', home: 'Panel Administrativo completo' },
];

const inputClass =
  'w-full rounded-xl border-2 border-slate-100 bg-white px-3 py-2.5 text-[11px] font-bold text-slate-800 outline-none focus:border-pawsBlue-400';
const labelClass = 'flex flex-col gap-1 text-[9px] font-black uppercase tracking-wider text-slate-500';

export default function AddStaffModal({ open, onClose, branches, onCreated }: AddStaffModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('vet');
  const [branchId, setBranchId] = useState('');
  const [password, setPassword] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('salary');
  const [baseAmount, setBaseAmount] = useState('');
  const [payFrequency, setPayFrequency] = useState<PayFrequency>('biweekly');
  const [commissionRate, setCommissionRate] = useState('');
  const [perServiceFee, setPerServiceFee] = useState('');
  const [hireDate, setHireDate] = useState(api.todayLocalISO());
  const [paymentMethod, setPaymentMethod] = useState('Transferencia');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateStaffAccountResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setFullName('');
      setEmail('');
      setPhone('');
      setRole('vet');
      setBranchId('');
      setPassword('');
      setPositionTitle('');
      setEmploymentType('salary');
      setBaseAmount('');
      setPayFrequency('biweekly');
      setCommissionRate('');
      setPerServiceFee('');
      setHireDate(api.todayLocalISO());
      setPaymentMethod('Transferencia');
      setNotes('');
      setSaving(false);
      setError(null);
      setResult(null);
      setCopied(false);
    }
  }, [open]);

  useEffect(() => {
    if (open && !branchId && branches.length > 0) {
      setBranchId(branches[0].id);
    }
  }, [open, branches, branchId]);

  if (!open) return null;

  const roleInfo = ROLE_OPTIONS.find((r) => r.value === role);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Escribe el nombre completo de la persona.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Escribe un correo electrónico válido.');
      return;
    }
    if (password.trim() && password.trim().length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    const base = employmentType === 'salary' || employmentType === 'mixed' ? Number(baseAmount || 0) : 0;
    const commission =
      employmentType === 'honorarios' || employmentType === 'mixed' ? Number(commissionRate || 0) : 0;
    const fee = employmentType === 'honorarios' || employmentType === 'mixed' ? Number(perServiceFee || 0) : 0;
    if (!Number.isFinite(base) || base < 0 || !Number.isFinite(fee) || fee < 0) {
      setError('Los montos deben ser números mayores o iguales a 0.');
      return;
    }
    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      setError('La comisión debe estar entre 0 y 100%.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.createStaffAccount({
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim() || undefined,
        role,
        branchId: branchId || null,
        phone: phone.trim() || null,
        hr: {
          positionTitle: positionTitle.trim() || null,
          employmentType,
          baseAmount: base,
          payFrequency,
          commissionRate: commission,
          perServiceFee: fee,
          hireDate,
          paymentMethod: paymentMethod.trim() || null,
          status: 'active',
          notes: notes.trim() || null,
        },
      });
      setResult(res);
      onCreated(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setSaving(false);
    }
  };

  const copyCredentials = async () => {
    if (!result) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const text = result.password
      ? `Acceso VetCare\nCorreo: ${result.email}\nContraseña temporal: ${result.password}\nEntra en: ${origin}/auth`
      : `Acceso VetCare\nCorreo: ${result.email}\nLa persona ya tenía cuenta; usa su acceso actual (Google o contraseña).\nEntra en: ${origin}/auth`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[130] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border-2 border-pawsBlue-100 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Alta de personal</p>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-pawsBlue-500" /> Agregar persona al equipo
            </h3>
            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
              Se crea su acceso y, al iniciar sesión, entra directo a su panel según su rol.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {result ? (
          <div className="flex flex-col gap-4">
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4 flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black">{result.message}</p>
                <p className="text-[10px] font-semibold mt-1">
                  {result.mode === 'created'
                    ? 'Comparte estas credenciales con la persona; puede cambiar su contraseña después.'
                    : 'La persona conserva su contraseña o acceso con Google actual.'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col gap-2">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Datos de acceso</p>
              <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                <Mail className="w-4 h-4 text-pawsBlue-500" /> {result.email}
              </div>
              {result.password && (
                <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                  <KeyRound className="w-4 h-4 text-pawsBlue-500" /> Contraseña temporal:{' '}
                  <span className="font-mono text-pawsBlue-700 bg-white border border-slate-200 rounded-lg px-2 py-1">
                    {result.password}
                  </span>
                </div>
              )}
              <div className="flex justify-end mt-1">
                <Button3D
                  variant="outline"
                  size="sm"
                  onClick={() => void copyCredentials()}
                  icon={<Copy className="w-3.5 h-3.5" />}
                >
                  {copied ? 'Copiado' : 'Copiar credenciales'}
                </Button3D>
              </div>
            </div>

            <div className="flex justify-end">
              <Button3D variant="blue" size="sm" onClick={onClose}>
                Listo
              </Button3D>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={labelClass}>
                Nombre completo *
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Dra. Ana López"
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Correo electrónico *
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Teléfono
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Opcional"
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                Rol *
                <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Sucursal
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={inputClass}>
                  <option value="">Sin sucursal (todas / a definir)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Contraseña inicial (opcional)
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Si la dejas vacía se genera una"
                  className={inputClass}
                />
              </label>
            </div>

            {roleInfo && (
              <div className="bg-pawsBlue-50/60 border border-pawsBlue-100 rounded-2xl px-3 py-2 text-[10px] font-semibold text-slate-600">
                Al iniciar sesión verá: <span className="font-black text-pawsBlue-700">{roleInfo.home}</span>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4">
              <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500 mb-3">
                Esquema de RH y pago (se puede editar después)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <label className={labelClass}>
                  Puesto / cargo
                  <input
                    value={positionTitle}
                    onChange={(e) => setPositionTitle(e.target.value)}
                    placeholder="Ej. Veterinario, Groomer, Chofer"
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Esquema de pago
                  <select
                    value={employmentType}
                    onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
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
                    value={payFrequency}
                    onChange={(e) => setPayFrequency(e.target.value as PayFrequency)}
                    className={inputClass}
                  >
                    {(Object.keys(PAY_FREQUENCY_LABELS) as PayFrequency[]).map((f) => (
                      <option key={f} value={f}>
                        {PAY_FREQUENCY_LABELS[f]}
                      </option>
                    ))}
                  </select>
                </label>

                {(employmentType === 'salary' || employmentType === 'mixed') && (
                  <label className={labelClass}>
                    Sueldo base por periodo ($)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={baseAmount}
                      onChange={(e) => setBaseAmount(e.target.value)}
                      placeholder="0.00"
                      className={inputClass}
                    />
                  </label>
                )}

                {(employmentType === 'honorarios' || employmentType === 'mixed') && (
                  <>
                    <label className={labelClass}>
                      Comisión por servicios (%)
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={commissionRate}
                        onChange={(e) => setCommissionRate(e.target.value)}
                        placeholder="0"
                        className={inputClass}
                      />
                    </label>
                    <label className={labelClass}>
                      Tarifa fija por servicio ($)
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={perServiceFee}
                        onChange={(e) => setPerServiceFee(e.target.value)}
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
                    value={hireDate}
                    onChange={(e) => setHireDate(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Método de pago
                  <input
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    placeholder="Transferencia, efectivo..."
                    className={inputClass}
                  />
                </label>
                <label className={labelClass}>
                  Notas
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Opcional"
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button3D variant="outline" size="sm" onClick={onClose} disabled={saving}>
                Cancelar
              </Button3D>
              <Button3D
                type="submit"
                variant="blue"
                size="sm"
                disabled={saving}
                icon={saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
              >
                {saving ? 'Creando acceso...' : 'Crear cuenta y RH'}
              </Button3D>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
