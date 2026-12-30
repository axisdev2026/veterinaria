'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge3D, Button3D } from '@/components/ui/client';
import { SkeletonList } from '@/components/ui/client/Skeleton';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import * as api from '@/lib/operations/api';
import type { PaymentReceipt } from '@/lib/operations/types';
import {
  ArrowLeft,
  Receipt,
  Wallet,
  AlertCircle,
  Download,
  CheckCircle2,
  Filter,
} from 'lucide-react';

type FilterId = 'all' | 'paid' | 'refunded';

export default function ClientPaymentsPage() {
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterId>('all');

  const load = useCallback(async () => {
    try {
      const data = await api.fetchPaymentReceipts();
      setReceipts(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar tus pagos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    if (filter === 'all') return receipts;
    return receipts.filter((r) => r.status === filter);
  }, [receipts, filter]);

  const totalPaid = useMemo(
    () => receipts.filter((r) => r.status === 'paid').reduce((sum, r) => sum + Number(r.amount), 0),
    [receipts]
  );

  const printReceipt = (receipt: PaymentReceipt) => {
    const win = window.open('', '_blank', 'width=420,height=640');
    if (!win) return;
    win.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Comprobante ${receipt.reference}</title>
      <style>
        body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:24px;color:#211F29}
        h1{font-size:18px;margin:0 0 4px} .muted{color:#77747F;font-size:12px}
        .box{border:1px solid #E7E5EA;border-radius:16px;padding:16px;margin-top:16px}
        .row{display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-bottom:1px dashed #E7E5EA}
        .row:last-child{border-bottom:0;font-weight:800;font-size:15px}
        .brand{color:#FF441F;font-weight:900}
      </style></head><body>
      <h1 class="brand">Vet3D</h1>
      <p class="muted">Comprobante de pago · ${receipt.reference}</p>
      <div class="box">
        <div class="row"><span>Concepto</span><span>${receipt.concept}</span></div>
        <div class="row"><span>Método</span><span>${receipt.method}</span></div>
        <div class="row"><span>Estado</span><span>${receipt.status === 'paid' ? 'Pagado' : receipt.status === 'refunded' ? 'Reembolsado' : receipt.status}</span></div>
        <div class="row"><span>Fecha</span><span>${api.formatDateTime(receipt.paid_at)}</span></div>
        <div class="row"><span>Total</span><span>${api.formatMoney(receipt.amount)}</span></div>
      </div>
      <p class="muted" style="margin-top:18px">Gracias por confiar en Vet3D.</p>
      <script>window.onload=()=>window.print();</script>
      </body></html>`);
    win.document.close();
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <SkeletonList count={3} />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={load}>
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/client/profile"
            className="w-10 h-10 rounded-full bg-white border border-line shadow-card flex items-center justify-center text-ink-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Finanzas</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight">Mis pagos</h1>
          </div>
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-ink-900 to-ink-800 text-white p-4 shadow-float flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-white/60">Total pagado en línea</p>
            <p className="text-2xl font-black mt-1">{api.formatMoney(totalPaid)}</p>
            <p className="text-[10px] font-semibold text-white/60 mt-0.5">
              {receipts.filter((r) => r.status === 'paid').length} comprobante(s)
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6 text-brand-300" />
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex flex-col gap-2">
            <span className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
            </span>
            <Button3D variant="outline" size="sm" onClick={() => void load()}>
              Reintentar
            </Button3D>
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'paid', label: 'Pagados' },
              { id: 'refunded', label: 'Reembolsados' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3.5 py-2 text-[10px] font-black transition ${
                filter === opt.id
                  ? 'bg-brand-500 border-brand-500 text-white shadow-brand'
                  : 'bg-white border-line text-ink-600'
              }`}
            >
              {opt.id === 'all' && <Filter className="w-3 h-3" />}
              {opt.label}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="rappi-card p-8 text-center border-dashed">
            <Receipt className="w-10 h-10 mx-auto text-ink-300" />
            <p className="text-sm font-black text-ink-800 mt-3">Sin comprobantes</p>
            <p className="text-[11px] font-semibold text-ink-500 mt-1">
              Cuando pagues una cita, pedido o membresía verás tu comprobante aquí.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {visible.map((r) => {
              const linkedHref = r.appointment_id
                ? `/client/tracking/${r.appointment_id}`
                : r.order_id
                ? `/client/orders/${r.order_id}`
                : null;
              return (
                <div key={r.id} className="rappi-card p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                          r.status === 'paid'
                            ? 'bg-mint-50 text-mint-600'
                            : r.status === 'refunded'
                            ? 'bg-ink-50 text-ink-500'
                            : 'bg-amber-50 text-amber-600'
                        }`}
                      >
                        {r.status === 'paid' ? <CheckCircle2 className="w-5 h-5" /> : <Receipt className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-ink-900 truncate">{r.concept}</p>
                        <p className="text-[10px] font-bold text-ink-500 mt-0.5">
                          {api.formatDateTime(r.paid_at)} · {r.reference}
                        </p>
                        <p className="text-[9.5px] font-bold text-ink-400 capitalize">{r.method}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-black text-ink-900">{api.formatMoney(r.amount)}</p>
                      <Badge3D
                        variant={r.status === 'paid' ? 'green' : r.status === 'refunded' ? 'slate' : 'amber'}
                        className="text-[8.5px]"
                      >
                        {r.status === 'paid' ? 'Pagado' : r.status === 'refunded' ? 'Reembolsado' : r.status}
                      </Badge3D>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-line">
                    {linkedHref && (
                      <Link href={linkedHref} className="text-[10px] font-black text-brand-600">
                        Ver detalle
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => printReceipt(r)}
                      className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-black text-ink-600"
                    >
                      <Download className="w-3.5 h-3.5" /> Descargar comprobante
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
