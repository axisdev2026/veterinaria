'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import * as api from '@/lib/operations/api';
import type { ProfileDirectoryItem } from '@/lib/operations/api';
import {
  EMPLOYMENT_TYPE_LABELS,
  PAY_FREQUENCY_LABELS,
  type Branch,
  type PayFrequency,
  type PayrollPreviewRow,
  type StaffHrProfile,
  type StaffPayment,
} from '@/lib/operations/types';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Wallet,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calculator,
  Calendar,
  Trash2,
  Save,
  RefreshCw,
  Users,
} from 'lucide-react';

interface PayrollPanelProps {
  users: ProfileDirectoryItem[];
  branches: Branch[];
  hrProfiles: StaffHrProfile[];
}

interface Adjustment {
  bonus: string;
  deduction: string;
  method: string;
  notes: string;
}

function previousPeriodRange(freq: PayFrequency): { start: string; end: string } {
  const current = api.currentPayPeriod(freq);
  const [y, m, d] = current.start.split('-').map(Number);
  const prevDay = new Date(y, m - 1, d - 1);
  return api.currentPayPeriod(freq, prevDay);
}

const inputClass =
  'w-full rounded-xl border-2 border-slate-100 bg-white px-2.5 py-2 text-[11px] font-bold text-slate-800 outline-none focus:border-pawsBlue-400';
const labelClass = 'flex flex-col gap-1 text-[9px] font-black uppercase tracking-wider text-slate-500';

export default function PayrollPanel({ users, branches, hrProfiles }: PayrollPanelProps) {
  const initialPeriod = api.currentPayPeriod('biweekly');
  const [periodStart, setPeriodStart] = useState(initialPeriod.start);
  const [periodEnd, setPeriodEnd] = useState(initialPeriod.end);
  const [rows, setRows] = useState<PayrollPreviewRow[]>([]);
  const [payments, setPayments] = useState<StaffPayment[]>([]);
  const [adjustments, setAdjustments] = useState<Record<string, Adjustment>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const hrByStaff = useMemo(() => {
    const map = new Map<string, StaffHrProfile>();
    hrProfiles.forEach((h) => map.set(h.staff_id, h));
    return map;
  }, [hrProfiles]);

  const userName = useCallback(
    (id: string) => users.find((u) => u.id === id)?.full_name ?? 'Personal',
    [users]
  );
  const branchName = useCallback(
    (id: string | null) => branches.find((b) => b.id === id)?.name ?? 'Sin sucursal',
    [branches]
  );

  const loadData = useCallback(
    async (start: string, end: string) => {
      if (!start || !end || end < start) {
        setError('Selecciona un rango de fechas válido (fin igual o posterior al inicio).');
        return;
      }
      setLoading(true);
      setError(null);
      setSuccess(null);
      try {
        const [preview, pays] = await Promise.all([
          api.fetchPayrollPreview(start, end),
          api.fetchStaffPayments(),
        ]);
        setRows(preview);
        setPayments(pays);

        const nextAdjustments: Record<string, Adjustment> = {};
        preview.forEach((row) => {
          const existing = pays.find(
            (p) => p.staff_id === row.staff_id && p.period_start === start && p.period_end === end
          );
          nextAdjustments[row.staff_id] = {
            bonus: existing && Number(existing.bonus) ? String(existing.bonus) : '',
            deduction: existing && Number(existing.deduction) ? String(existing.deduction) : '',
            method:
              existing?.payment_method ??
              hrByStaff.get(row.staff_id)?.payment_method ??
              'Transferencia',
            notes: existing?.notes ?? '',
          };
        });
        setAdjustments(nextAdjustments);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo calcular la nómina.');
        setRows([]);
      } finally {
        setLoading(false);
      }
    },
    [hrByStaff]
  );

  useEffect(() => {
    void loadData(initialPeriod.start, initialPeriod.end);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPeriod = (range: { start: string; end: string }) => {
    setPeriodStart(range.start);
    setPeriodEnd(range.end);
    void loadData(range.start, range.end);
  };

  const setAdjustment = (staffId: string, patch: Partial<Adjustment>) => {
    setAdjustments((prev) => ({
      ...prev,
      [staffId]: {
        bonus: prev[staffId]?.bonus ?? '',
        deduction: prev[staffId]?.deduction ?? '',
        method: prev[staffId]?.method ?? 'Transferencia',
        notes: prev[staffId]?.notes ?? '',
        ...patch,
      },
    }));
  };

  const computedTotal = (row: PayrollPreviewRow) => {
    const adj = adjustments[row.staff_id];
    const bonus = Number(adj?.bonus || 0);
    const deduction = Number(adj?.deduction || 0);
    return Math.max(0, Math.round((Number(row.total_estimated) + (bonus || 0) - (deduction || 0)) * 100) / 100);
  };

  const handleRegister = async (row: PayrollPreviewRow) => {
    const adj = adjustments[row.staff_id] ?? { bonus: '', deduction: '', method: '', notes: '' };
    const bonus = Number(adj.bonus || 0);
    const deduction = Number(adj.deduction || 0);
    if (!Number.isFinite(bonus) || bonus < 0 || !Number.isFinite(deduction) || deduction < 0) {
      setError('Bono y deducción deben ser montos positivos.');
      return;
    }
    if (computedTotal(row) <= 0) {
      setError('El total a pagar debe ser mayor a $0. Configura su esquema en la pestaña Equipo o agrega un bono.');
      return;
    }
    setBusyId(row.staff_id);
    setError(null);
    setSuccess(null);
    try {
      const result = await api.registerStaffPayment({
        staffId: row.staff_id,
        periodStart,
        periodEnd,
        bonus,
        deduction,
        paymentMethod: adj.method.trim() || null,
        notes: adj.notes.trim() || null,
      });
      setSuccess(
        `${row.full_name}: pago registrado por ${api.formatMoney(result.total_amount)} (${api.formatDateShort(periodStart)} – ${api.formatDateShort(periodEnd)}).`
      );
      await loadData(periodStart, periodEnd);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePayment = async (payment: StaffPayment) => {
    if (!window.confirm(`¿Eliminar el pago de ${userName(payment.staff_id)} del periodo ${api.formatDateShort(payment.period_start)} – ${api.formatDateShort(payment.period_end)}?`)) {
      return;
    }
    setDeletingId(payment.id);
    setError(null);
    setSuccess(null);
    try {
      await api.deleteStaffPayment(payment.id);
      setSuccess('Pago eliminado. Ya puedes volver a calcular y registrar ese periodo.');
      await loadData(periodStart, periodEnd);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el pago.');
    } finally {
      setDeletingId(null);
    }
  };

  const totalEstimated = useMemo(
    () => rows.reduce((sum, r) => sum + Number(r.total_estimated || 0), 0),
    [rows]
  );
  const totalPaidInPeriod = useMemo(
    () => rows.reduce((sum, r) => sum + Number(r.payment_total || 0), 0),
    [rows]
  );
  const paidCount = rows.filter((r) => r.payment_id).length;
  const activeWithZero = rows.filter((r) => !r.payment_id && computedTotal(r) <= 0).length;

  return (
    <div className="flex flex-col gap-4">
      {/* Period selector */}
      <div className="bg-white border-2 border-slate-100 rounded-3xl p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-pawsBlue-500" /> Nómina y honorarios
          </h2>
          <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
            Calcula sueldo base proporcional, comisiones y tarifas con las citas completadas del periodo. Después
            registra el pago y queda en el historial y en el panel de la persona.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { label: 'Semana actual', range: api.currentPayPeriod('weekly') },
              { label: 'Semana anterior', range: previousPeriodRange('weekly') },
              { label: 'Quincena actual', range: api.currentPayPeriod('biweekly') },
              { label: 'Quincena anterior', range: previousPeriodRange('biweekly') },
              { label: 'Mes actual', range: api.currentPayPeriod('monthly') },
              { label: 'Mes anterior', range: previousPeriodRange('monthly') },
            ] as { label: string; range: { start: string; end: string } }[]
          ).map((preset) => {
            const active = preset.range.start === periodStart && preset.range.end === periodEnd;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPeriod(preset.range)}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-black border-2 transition ${
                  active
                    ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-pawsBlue-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <label className={labelClass}>
            Inicio del periodo
            <input
              type="date"
              value={periodStart}
              onChange={(e) => setPeriodStart(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Fin del periodo
            <input
              type="date"
              value={periodEnd}
              onChange={(e) => setPeriodEnd(e.target.value)}
              className={inputClass}
            />
          </label>
          <Button3D
            variant="blue"
            size="sm"
            fullWidth
            disabled={loading}
            onClick={() => void loadData(periodStart, periodEnd)}
            icon={loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          >
            {loading ? 'Calculando...' : 'Calcular nómina'}
          </Button3D>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Estimado del equipo</p>
            <p className="text-base font-black text-slate-900 mt-0.5">{api.formatMoney(totalEstimated)}</p>
          </div>
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-emerald-600">Pagado en el periodo</p>
            <p className="text-base font-black text-emerald-800 mt-0.5">{api.formatMoney(totalPaidInPeriod)}</p>
          </div>
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-amber-700">Pagos registrados</p>
            <p className="text-base font-black text-amber-800 mt-0.5">
              {paidCount} / {rows.length}
            </p>
          </div>
        </div>

        {activeWithZero > 0 && (
          <p className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-2xl px-3 py-2">
            {activeWithZero} integrante(s) sin monto a pagar en este periodo. Revisa su esquema de pago o si tuvieron
            servicios completados.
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

      {loading && rows.length === 0 ? (
        <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-[10px] font-black uppercase">Calculando nómina...</span>
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center">
          <Users className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-xs font-black text-slate-600 mt-2">No hay personal para calcular</p>
          <p className="text-[10px] font-semibold text-slate-400 mt-1">
            Agrega personas desde la pestaña Equipo para poder generar su nómina.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((row) => {
            const adj = adjustments[row.staff_id] ?? { bonus: '', deduction: '', method: '', notes: '' };
            const hasProfile = hrByStaff.has(row.staff_id);
            const finalTotal = computedTotal(row);
            const isPaid = Boolean(row.payment_id);
            const isBusy = busyId === row.staff_id;
            return (
              <div key={row.staff_id} className="bg-white border-2 border-slate-100 rounded-3xl p-4 flex flex-col gap-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-black text-slate-900">{row.full_name}</p>
                      <Badge3D variant="blue" className="text-[9px]">
                        {api.roleLabel(row.role)}
                      </Badge3D>
                      <Badge3D variant={row.employment_type === 'salary' ? 'slate' : row.employment_type === 'mixed' ? 'purple' : 'amber'} className="text-[9px]">
                        {EMPLOYMENT_TYPE_LABELS[row.employment_type]}
                      </Badge3D>
                      {row.hr_status === 'inactive' && (
                        <Badge3D variant="slate" className="text-[9px]">
                          Inactivo
                        </Badge3D>
                      )}
                      {isPaid && (
                        <Badge3D variant="green" className="text-[9px]">
                          Pagado {api.formatDateTime(row.payment_paid_at)}
                        </Badge3D>
                      )}
                    </div>
                    <p className="text-[10px] font-bold text-slate-500 mt-0.5">
                      {branchName(row.branch_id)}
                      {row.position_title ? ` · ${row.position_title}` : ''} ·{' '}
                      {PAY_FREQUENCY_LABELS[row.pay_frequency]} · {api.compensationSummary(row)}
                    </p>
                    {!hasProfile && (
                      <p className="text-[10px] font-bold text-amber-700 mt-1">
                        Sin esquema configurado. Ve a la pestaña Equipo para asignarle sueldo, honorarios o mixto.
                      </p>
                    )}
                  </div>
                  {isPaid && (
                    <div className="text-left md:text-right shrink-0">
                      <p className="text-[9px] font-black uppercase tracking-wider text-emerald-600">Pagado</p>
                      <p className="text-base font-black text-emerald-700">{api.formatMoney(row.payment_total)}</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-2.5">
                    <p className="text-[8px] font-black uppercase tracking-wider text-slate-400">Sueldo base</p>
                    <p className="text-xs font-black text-slate-900 mt-0.5">{api.formatMoney(row.base_for_period)}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-2.5">
                    <p className="text-[8px] font-black uppercase tracking-wider text-slate-400">
                      Servicios ({row.services_count})
                    </p>
                    <p className="text-xs font-black text-slate-900 mt-0.5">{api.formatMoney(row.sales_total)}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-2.5">
                    <p className="text-[8px] font-black uppercase tracking-wider text-slate-400">
                      Comisión ({Number(row.commission_rate)}%)
                    </p>
                    <p className="text-xs font-black text-slate-900 mt-0.5">{api.formatMoney(row.commission_total)}</p>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-2.5">
                    <p className="text-[8px] font-black uppercase tracking-wider text-slate-400">
                      Tarifa por servicio
                    </p>
                    <p className="text-xs font-black text-slate-900 mt-0.5">{api.formatMoney(row.service_fee_total)}</p>
                  </div>
                  <div className="bg-pawsBlue-50 border border-pawsBlue-100 rounded-2xl p-2.5">
                    <p className="text-[8px] font-black uppercase tracking-wider text-pawsBlue-600">
                      Total a pagar
                    </p>
                    <p className="text-xs font-black text-pawsBlue-800 mt-0.5">{api.formatMoney(finalTotal)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <label className={labelClass}>
                    Bono ($)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={adj.bonus}
                      onChange={(e) => setAdjustment(row.staff_id, { bonus: e.target.value })}
                      placeholder="0.00"
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Deducción ($)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={adj.deduction}
                      onChange={(e) => setAdjustment(row.staff_id, { deduction: e.target.value })}
                      placeholder="0.00"
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Método de pago
                    <input
                      value={adj.method}
                      onChange={(e) => setAdjustment(row.staff_id, { method: e.target.value })}
                      placeholder="Transferencia / efectivo"
                      className={inputClass}
                    />
                  </label>
                  <label className={labelClass}>
                    Notas del pago
                    <input
                      value={adj.notes}
                      onChange={(e) => setAdjustment(row.staff_id, { notes: e.target.value })}
                      placeholder="Opcional"
                      className={inputClass}
                    />
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold text-slate-500">
                    Periodo {api.formatDateShort(periodStart)} – {api.formatDateShort(periodEnd)} · base{' '}
                    {api.formatMoney(row.base_for_period)} + comisiones {api.formatMoney(row.commission_total)} +
                    tarifa {api.formatMoney(row.service_fee_total)}
                  </p>
                  <Button3D
                    variant={isPaid ? 'outline' : 'green'}
                    size="sm"
                    disabled={isBusy || finalTotal <= 0}
                    onClick={() => void handleRegister(row)}
                    icon={isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  >
                    {isBusy ? 'Guardando...' : isPaid ? 'Actualizar pago' : 'Registrar pago'}
                  </Button3D>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment history */}
      <div className="bg-white border-2 border-slate-100 rounded-3xl p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-pawsBlue-500" /> Historial de pagos
            </h3>
            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
              Últimos pagos registrados. Elimina un pago solo si necesitas corregir el periodo.
            </p>
          </div>
          <span className="text-[10px] font-black uppercase text-slate-400">{payments.length} registro(s)</span>
        </div>

        {payments.length === 0 ? (
          <p className="text-[11px] font-semibold text-slate-400 text-center py-6">
            Aún no hay pagos registrados.
          </p>
        ) : (
          <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
            {payments.slice(0, 50).map((payment) => (
              <div
                key={payment.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-black text-slate-900 truncate">{userName(payment.staff_id)}</p>
                  <p className="text-[10px] font-bold text-slate-500">
                    {api.formatDateShort(payment.period_start)} – {api.formatDateShort(payment.period_end)} ·{' '}
                    {payment.payment_method ?? 'Sin método'} · {api.formatDateTime(payment.paid_at)}
                  </p>
                  <p className="text-[9px] font-semibold text-slate-400">
                    Base {api.formatMoney(payment.base_amount)} · Comisión {api.formatMoney(payment.commission_total)} ·
                    Tarifa {api.formatMoney(payment.service_fee_total)} · Bono {api.formatMoney(payment.bonus)} · Ded.{' '}
                    {api.formatMoney(payment.deduction)}
                    {payment.notes ? ` · ${payment.notes}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-black text-slate-900">{api.formatMoney(payment.total_amount)}</p>
                  <button
                    type="button"
                    disabled={deletingId === payment.id}
                    onClick={() => void handleDeletePayment(payment)}
                    className="mt-1 inline-flex items-center gap-1 text-[9px] font-black uppercase text-rose-500 disabled:opacity-50"
                  >
                    {deletingId === payment.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
