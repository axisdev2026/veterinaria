'use client';

import React, { useCallback, useEffect, useState } from 'react';
import * as api from '@/lib/operations/api';
import {
  EMPLOYMENT_TYPE_LABELS,
  type MyHrDashboard,
} from '@/lib/operations/types';
import {
  Wallet,
  RefreshCw,
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
  TrendingUp,
  Calendar,
} from 'lucide-react';

interface MyEarningsCardProps {
  theme?: 'light' | 'dark';
  refreshKey?: number;
}

export default function MyEarningsCard({ theme = 'light', refreshKey = 0 }: MyEarningsCardProps) {
  const dark = theme === 'dark';
  const [data, setData] = useState<MyHrDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await api.fetchMyHrDashboard();
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar tus ingresos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load, refreshKey]);

  const cardClass = dark
    ? 'bg-slate-900 border border-slate-800 rounded-3xl p-4'
    : 'bg-white border-2 border-slate-100 rounded-3xl p-5';
  const titleClass = dark ? 'text-white' : 'text-slate-900';
  const mutedClass = dark ? 'text-slate-400' : 'text-slate-500';
  const softBg = dark ? 'bg-slate-800/70 border-slate-700' : 'bg-slate-50 border-slate-100';

  const profile = data?.profile ?? null;
  const isPaid = data?.paid_in_period !== null && data?.paid_in_period !== undefined;
  const type = profile?.employment_type ?? 'salary';

  return (
    <div className={cardClass}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className={`text-sm font-black flex items-center gap-2 ${titleClass}`}>
            <Wallet className={`w-4 h-4 ${dark ? 'text-cyan-400' : 'text-pawsBlue-500'}`} /> Mis ingresos
          </h3>
          {data && (
            <p className={`text-[10px] font-bold mt-0.5 flex items-center gap-1 ${mutedClass}`}>
              <Calendar className="w-3 h-3" />
              Periodo actual: {api.formatDateShort(data.period_start)} – {api.formatDateShort(data.period_end)}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void load();
          }}
          className={`w-8 h-8 rounded-xl flex items-center justify-center ${
            dark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500'
          }`}
          title="Actualizar mis ingresos"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div
          className={`mb-3 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2 border ${
            dark
              ? 'bg-rose-950/60 border-rose-700 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {loading && !data ? (
        <div className={`flex items-center justify-center gap-2 py-6 ${mutedClass}`}>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-[10px] font-black uppercase">Cargando tus ingresos...</span>
        </div>
      ) : data ? (
        <>
          {!profile && (
            <div
              className={`mb-3 rounded-2xl p-3 text-[11px] font-bold border ${
                dark
                  ? 'bg-amber-950/50 border-amber-700 text-amber-200'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              El administrador aún no ha configurado tu esquema de pago (sueldo, honorarios o mixto).
            </div>
          )}

          <div className={`rounded-2xl p-4 border ${softBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className={`text-[10px] font-black uppercase tracking-wider ${mutedClass}`}>
                  Total estimado del periodo
                </p>
                <p className={`text-2xl font-black mt-0.5 ${titleClass}`}>
                  {api.formatMoney(data.total_estimated)}
                </p>
              </div>
              <div className="text-right">
                {profile && (
                  <span
                    className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                      dark
                        ? 'bg-cyan-950/60 border-cyan-800 text-cyan-300'
                        : 'bg-pawsBlue-50 border-pawsBlue-100 text-pawsBlue-700'
                    }`}
                  >
                    {EMPLOYMENT_TYPE_LABELS[type]}
                  </span>
                )}
                {profile?.position_title && (
                  <p className={`text-[10px] font-bold mt-1 ${mutedClass}`}>{profile.position_title}</p>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-1.5">
              {(type === 'salary' || type === 'mixed') && (
                <div className={`flex justify-between text-[11px] font-bold ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <span>Sueldo base del periodo</span>
                  <span className={titleClass}>{api.formatMoney(data.base_for_period)}</span>
                </div>
              )}
              {(type === 'honorarios' || type === 'mixed') && (
                <>
                  <div className={`flex justify-between text-[11px] font-bold ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                    <span>
                      Comisiones ({Number(profile?.commission_rate ?? 0)}% de {api.formatMoney(data.sales_total)})
                    </span>
                    <span className={titleClass}>{api.formatMoney(data.commission_total)}</span>
                  </div>
                  <div className={`flex justify-between text-[11px] font-bold ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                    <span>Tarifa por servicio ({data.services_count} servicio(s))</span>
                    <span className={titleClass}>{api.formatMoney(data.service_fee_total)}</span>
                  </div>
                </>
              )}
              <div className={`flex justify-between text-[10px] font-bold ${mutedClass}`}>
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Servicios completados en el periodo
                </span>
                <span>{data.services_count}</span>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-dashed border-slate-200/40">
              {isPaid ? (
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                    dark
                      ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Pagado: {api.formatMoney(data.paid_in_period)}
                  {data.paid_at ? ` · ${api.formatDateTime(data.paid_at)}` : ''}
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                    dark
                      ? 'bg-amber-950/60 border-amber-700 text-amber-300'
                      : 'bg-amber-50 border-amber-200 text-amber-700'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" /> Pendiente de pago
                </span>
              )}
            </div>
          </div>

          <div className="mt-4">
            <p className={`text-[10px] font-black uppercase tracking-wider mb-2 ${mutedClass}`}>
              Historial de pagos ({data.payments.length})
            </p>
            {data.payments.length === 0 ? (
              <p className={`text-[11px] font-semibold ${mutedClass}`}>
                Aún no tienes pagos registrados.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {data.payments.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl px-3 py-2 border ${softBg}`}
                  >
                    <div className="min-w-0">
                      <p className={`text-[10px] font-black truncate ${titleClass}`}>
                        {api.formatDateShort(p.period_start)} – {api.formatDateShort(p.period_end)}
                      </p>
                      <p className={`text-[9px] font-bold ${mutedClass}`}>
                        {p.payment_method ?? 'Sin método'} · {api.formatDateTime(p.paid_at)}
                        {p.bonus || p.deduction
                          ? ` · Bono ${api.formatMoney(p.bonus)} / Ded. ${api.formatMoney(p.deduction)}`
                          : ''}
                      </p>
                    </div>
                    <span className={`text-xs font-black shrink-0 ${titleClass}`}>
                      {api.formatMoney(p.total_amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {profile?.payment_details && (
            <p className={`mt-3 text-[10px] font-semibold ${mutedClass}`}>
              Datos de pago: {profile.payment_details}
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}
