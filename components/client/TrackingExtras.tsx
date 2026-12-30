'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button3D, Badge3D } from '@/components/ui/client';
import { BottomSheet } from '@/components/ui/client/BottomSheet';
import { QrCode } from '@/components/ui/client/QrCode';
import { useToast } from '@/components/ui/client/Toast';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { hapticSuccess } from '@/lib/native/haptics';
import { shareOrCopyLink } from '@/lib/native/clientNotify';
import {
  RECURRING_FREQUENCY_LABELS,
  type AppointmentIncident,
  type AppointmentReview,
  type FeedAppointment,
  type PaymentReceipt,
  type RecurringFrequency,
} from '@/lib/operations/types';
import {
  Share2,
  Building2,
  Clock,
  Phone,
  MapPin,
  QrCode as QrIcon,
  Wallet,
  Receipt,
  Star,
  AlertTriangle,
  Repeat,
  Loader2,
  CheckCircle2,
  MessageSquareWarning,
  ChevronRight,
} from 'lucide-react';

interface TrackingExtrasProps {
  appointment: FeedAppointment;
}

export function TrackingExtras({ appointment }: TrackingExtrasProps) {
  const toast = useToast();
  const { branches } = useOperations();
  const [shareOpen, setShareOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [recurringOpen, setRecurringOpen] = useState(false);

  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [paying, setPaying] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(appointment.payment_status ?? 'pending');

  const [review, setReview] = useState<AppointmentReview | null>(null);
  const [serviceRating, setServiceRating] = useState(0);
  const [driverRating, setDriverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);

  const [incidents, setIncidents] = useState<AppointmentIncident[]>([]);
  const [incidentCategory, setIncidentCategory] = useState('servicio');
  const [incidentText, setIncidentText] = useState('');
  const [incidentSaving, setIncidentSaving] = useState(false);

  const [recurringFreq, setRecurringFreq] = useState<RecurringFrequency>('monthly');
  const [recurringSaving, setRecurringSaving] = useState(false);

  const branch = useMemo(
    () => branches.find((b) => b.id === appointment.branch_id) ?? null,
    [branches, appointment.branch_id]
  );

  useEffect(() => {
    setPaymentStatus(appointment.payment_status ?? 'pending');
  }, [appointment.payment_status]);

  const loadReview = useCallback(async () => {
    try {
      const r = await api.fetchAppointmentReview(appointment.id);
      setReview(r);
      if (r) {
        setServiceRating(r.service_rating ?? 0);
        setDriverRating(r.driver_rating ?? 0);
        setReviewComment(r.comment ?? '');
      }
    } catch {
      // Opcional
    }
  }, [appointment.id]);

  const loadIncidents = useCallback(async () => {
    try {
      setIncidents(await api.fetchAppointmentIncidents(appointment.id));
    } catch {
      // Opcional
    }
  }, [appointment.id]);

  useEffect(() => {
    if (appointment.status === 'completed') void loadReview();
  }, [appointment.status, loadReview]);

  useEffect(() => {
    void loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    if (paymentStatus !== 'paid') return;
    api
      .fetchPaymentReceipts()
      .then((list) => setReceipt(list.find((r) => r.appointment_id === appointment.id) ?? null))
      .catch(() => undefined);
  }, [paymentStatus, appointment.id]);

  const shareUrl = appointment.share_token
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${appointment.share_token}`
    : '';

  const handleShare = async () => {
    if (!shareUrl) {
      toast.error('El enlace aún no está disponible');
      return;
    }
    const result = await shareOrCopyLink({
      title: `Seguimiento de ${appointment.pet_name ?? 'mi mascota'}`,
      text: `Sigue en vivo el traslado de ${appointment.pet_name ?? 'mi mascota'} en Vet3D`,
      url: shareUrl,
    });
    if (result === 'copied') toast.success('Enlace copiado', 'Compártelo con quien quieras');
    else if (result === 'shared') toast.success('Seguimiento compartido');
  };

  const handlePay = async () => {
    if (paying) return;
    setPaying(true);
    try {
      const paid = await api.payAppointment(appointment.id);
      setReceipt(paid);
      setPaymentStatus('paid');
      await hapticSuccess();
      toast.success('Pago confirmado', `Comprobante ${paid.reference}`);
    } catch (err) {
      toast.error('No se pudo procesar el pago', err instanceof Error ? err.message : undefined);
    } finally {
      setPaying(false);
    }
  };

  const handleSubmitReview = async () => {
    if (reviewSaving) return;
    if (serviceRating === 0 && driverRating === 0) {
      toast.error('Elige al menos una calificación');
      return;
    }
    setReviewSaving(true);
    try {
      const saved = await api.submitAppointmentReview({
        appointmentId: appointment.id,
        serviceRating: serviceRating || null,
        driverRating: appointment.driver_name ? driverRating || null : null,
        comment: reviewComment.trim() || null,
      });
      setReview(saved);
      await hapticSuccess();
      toast.success('¡Gracias por tu opinión!');
      setReviewOpen(false);
    } catch (err) {
      toast.error('No se pudo enviar', err instanceof Error ? err.message : undefined);
    } finally {
      setReviewSaving(false);
    }
  };

  const handleSubmitIncident = async () => {
    if (incidentSaving) return;
    if (incidentText.trim().length < 5) {
      toast.error('Describe lo ocurrido con un poco más de detalle');
      return;
    }
    setIncidentSaving(true);
    try {
      await api.createAppointmentIncident({
        appointmentId: appointment.id,
        category: incidentCategory,
        description: incidentText.trim(),
      });
      setIncidentText('');
      await loadIncidents();
      await hapticSuccess();
      toast.success('Reporte enviado', 'Nuestro equipo lo revisará pronto.');
      setIncidentOpen(false);
    } catch (err) {
      toast.error('No se pudo enviar el reporte', err instanceof Error ? err.message : undefined);
    } finally {
      setIncidentSaving(false);
    }
  };

  const handleCreateRecurring = async () => {
    if (recurringSaving) return;
    setRecurringSaving(true);
    try {
      await api.createRecurringFromAppointment(appointment.id, recurringFreq);
      await hapticSuccess();
      toast.success('Cita recurrente activada', RECURRING_FREQUENCY_LABELS[recurringFreq]);
      setRecurringOpen(false);
    } catch (err) {
      toast.error('No se pudo activar la recurrencia', err instanceof Error ? err.message : undefined);
    } finally {
      setRecurringSaving(false);
    }
  };

  const isCancelled = appointment.status === 'cancelled';
  const isCompleted = appointment.status === 'completed';
  const showPay = !isCancelled && paymentStatus === 'pending';
  const showBranch =
    appointment.branch_name || appointment.branch_address || branch;
  const checkInUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/client/tracking/${appointment.id}`;
  const showCheckInQr =
    appointment.location_type !== 'home_visit' &&
    !isCancelled &&
    !isCompleted &&
    appointment.status !== 'pending';

  return (
    <>
      {/* Acciones secundarias */}
      <div className="grid grid-cols-2 gap-2">
        <Button3D
          variant="soft"
          size="sm"
          fullWidth
          onClick={() => setShareOpen(true)}
          icon={<Share2 className="w-3.5 h-3.5" />}
        >
          Compartir viaje
        </Button3D>
        <Button3D
          variant="soft"
          size="sm"
          fullWidth
          onClick={() => setIncidentOpen(true)}
          icon={<MessageSquareWarning className="w-3.5 h-3.5" />}
        >
          Reportar problema
        </Button3D>
      </div>

      {incidents.length > 0 && (
        <div className="rappi-card p-3.5 flex flex-col gap-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Reportes de esta cita
          </p>
          {incidents.map((inc) => (
            <div key={inc.id} className="bg-amber-50 border border-amber-100 rounded-2xl p-2.5">
              <p className="text-[10.5px] font-black text-ink-800">{inc.category}</p>
              <p className="text-[10px] font-semibold text-ink-600 mt-0.5">{inc.description}</p>
              <p className="text-[9px] font-black uppercase text-amber-700 mt-1">
                {inc.status === 'open' ? 'Recibida' : inc.status === 'in_review' ? 'En revisión' : 'Resuelta'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tarjeta de sucursal estilo Rappi */}
      {(showBranch || appointment.location_type === 'home_visit') && (
        <div className="rappi-card p-4 flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                {appointment.location_type === 'home_visit' ? (
                  <MapPin className="w-5 h-5" />
                ) : (
                  <Building2 className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-ink-400">
                  {appointment.location_type === 'home_visit' ? 'Recolección a domicilio' : 'Sucursal'}
                </p>
                <p className="text-sm font-black text-ink-900 truncate">
                  {appointment.location_type === 'home_visit'
                    ? appointment.address || 'Domicilio registrado'
                    : appointment.branch_name || branch?.name || 'Sucursal'}
                </p>
                {appointment.location_type !== 'home_visit' && appointment.branch_address && (
                  <p className="text-[10.5px] font-semibold text-ink-500 mt-0.5">
                    {appointment.branch_address}
                  </p>
                )}
              </div>
            </div>
            {branch?.phone && (
              <a
                href={`tel:${branch.phone}`}
                className="w-9 h-9 rounded-xl bg-ink-50 border border-line text-ink-700 flex items-center justify-center shrink-0"
                title="Llamar a la sucursal"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
          </div>
          {branch && appointment.location_type !== 'home_visit' && (
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-ink-600">
              <span className="inline-flex items-center gap-1 bg-ink-50 rounded-full px-2.5 py-1">
                <Clock className="w-3 h-3 text-brand-500" /> {api.branchHoursLabel(branch)}
              </span>
              {branch.working_days?.length ? (
                <span className="inline-flex items-center gap-1 bg-ink-50 rounded-full px-2.5 py-1">
                  {branch.working_days.length} día(s) / semana
                </span>
              ) : null}
            </div>
          )}
          {showCheckInQr && (
            <div className="flex items-center gap-3 bg-ink-50 rounded-2xl p-3">
              <QrCode value={checkInUrl} size={78} alt="QR de check-in" />
              <div className="min-w-0">
                <p className="text-[11px] font-black text-ink-900 flex items-center gap-1">
                  <QrIcon className="w-3.5 h-3.5 text-brand-500" /> Check-in en sucursal
                </p>
                <p className="text-[10px] font-semibold text-ink-500 mt-0.5">
                  Muestra este QR al llegar para agilizar tu atención.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pago en línea / comprobante */}
      {(showPay || receipt || paymentStatus === 'paid') && (
        <div className="rappi-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5" /> Pago de la cita
            </p>
            <Badge3D
              variant={paymentStatus === 'paid' ? 'green' : paymentStatus === 'refunded' ? 'slate' : 'amber'}
              className="text-[9px]"
            >
              {paymentStatus === 'paid' ? 'Pagado' : paymentStatus === 'refunded' ? 'Reembolsado' : 'Pendiente'}
            </Badge3D>
          </div>
          {receipt ? (
            <div className="bg-mint-50 border border-mint-100 rounded-2xl p-3 flex items-start gap-2.5">
              <Receipt className="w-4 h-4 text-mint-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[11px] font-black text-mint-800">Comprobante {receipt.reference}</p>
                <p className="text-[10px] font-bold text-mint-700">
                  {api.formatMoney(receipt.amount)} · {api.formatDateTime(receipt.paid_at)}
                </p>
                <Link href="/client/payments" className="text-[10px] font-black text-mint-800 underline mt-1 inline-block">
                  Ver todos mis pagos
                </Link>
              </div>
            </div>
          ) : showPay ? (
            <>
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-ink-600">
                <span>Total estimado</span>
                <span className="text-base font-black text-ink-900">
                  {api.formatMoney(appointment.estimated_cost)}
                </span>
              </div>
              <p className="text-[10px] font-semibold text-ink-500">
                Método elegido:{' '}
                <span className="font-black text-ink-800">
                  {appointment.payment_method === 'cash'
                    ? 'Efectivo'
                    : appointment.payment_method === 'card'
                    ? 'Tarjeta'
                    : 'En línea'}
                </span>
                {appointment.payment_method === 'online'
                  ? '. Completa el pago para tener tu comprobante.'
                  : '. También puedes liquidar en línea ahora.'}
              </p>
              <Button3D
                variant="naranja"
                size="sm"
                fullWidth
                disabled={paying}
                onClick={() => void handlePay()}
                icon={paying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
              >
                {paying ? 'Procesando pago...' : `Pagar ${api.formatMoney(appointment.estimated_cost)} en línea`}
              </Button3D>
            </>
          ) : null}
        </div>
      )}

      {/* Calificación */}
      {isCompleted && (
        <div className="rappi-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500 flex items-center gap-1.5">
              <Star className="w-3.5 h-3.5" /> Califica tu experiencia
            </p>
            {review ? (
              <Badge3D variant="green" className="text-[9px]">Calificada</Badge3D>
            ) : null}
          </div>
          {review ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3 text-[11px] font-bold text-ink-700">
                <span className="flex items-center gap-1">
                  Servicio:
                  <span className="inline-flex text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < (review.service_rating ?? 0) ? 'fill-amber-400 text-amber-400' : 'text-ink-200'}`}
                      />
                    ))}
                  </span>
                </span>
                {review.driver_rating != null && (
                  <span className="flex items-center gap-1">
                    Chofer: <span className="text-amber-600 font-black">{review.driver_rating}.0</span>
                  </span>
                )}
              </div>
              {review.comment && (
                <p className="text-[10.5px] font-semibold text-ink-500 bg-ink-50 rounded-xl p-2.5">
                  “{review.comment}”
                </p>
              )}
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="text-[10px] font-black uppercase tracking-wide text-brand-600 text-left"
              >
                Editar calificación
              </button>
            </div>
          ) : (
            <>
              <p className="text-[11px] font-semibold text-ink-500">
                Tu opinión nos ayuda a mejorar el servicio y reconocer al chofer.
              </p>
              <Button3D
                variant="amber"
                size="sm"
                fullWidth
                onClick={() => setReviewOpen(true)}
                icon={<Star className="w-4 h-4" />}
              >
                Calificar servicio
              </Button3D>
            </>
          )}
        </div>
      )}

      {/* Cita recurrente */}
      {isCompleted && (
        <div className="rappi-card p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-brand-500" />
              <div>
                <p className="text-xs font-black text-ink-900">Programar cita recurrente</p>
                <p className="text-[10px] font-semibold text-ink-500">
                  Repite este servicio automáticamente.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRecurringOpen(true)}
              className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"
              title="Configurar recurrencia"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modal compartir */}
      <BottomSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Compartir seguimiento"
        subtitle="Cualquier persona con el enlace verá el avance en vivo"
      >
        <div className="flex flex-col items-center gap-3">
          {shareUrl ? (
            <>
              <div className="p-3 rounded-3xl border border-line bg-white shadow-card">
                <QrCode value={shareUrl} size={190} alt="QR de seguimiento" />
              </div>
              <p className="text-[10px] font-bold text-ink-500 text-center break-all px-2">{shareUrl}</p>
              <Button3D
                variant="naranja"
                size="md"
                fullWidth
                onClick={() => void handleShare()}
                icon={<Share2 className="w-4 h-4" />}
              >
                Compartir enlace
              </Button3D>
            </>
          ) : (
            <p className="text-xs font-bold text-ink-500 py-8">El enlace no está disponible.</p>
          )}
        </div>
      </BottomSheet>

      {/* Modal calificación */}
      <BottomSheet
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Calificar servicio"
        subtitle={`${appointment.pet_name ?? 'Mascota'} · ${appointment.service_summary ?? 'Servicio'}`}
        footer={
          <Button3D
            variant="naranja"
            size="md"
            fullWidth
            disabled={reviewSaving}
            onClick={() => void handleSubmitReview()}
            icon={reviewSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          >
            {reviewSaving ? 'Enviando...' : 'Enviar calificación'}
          </Button3D>
        }
      >
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-[11px] font-black text-ink-700 mb-2">¿Cómo fue el servicio veterinario?</p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setServiceRating(n)}
                  className="w-11 h-11 rounded-full bg-canvas border border-line flex items-center justify-center"
                  title={`${n} estrellas`}
                >
                  <Star
                    className={`w-6 h-6 ${n <= serviceRating ? 'fill-amber-400 text-amber-400' : 'text-ink-300'}`}
                  />
                </button>
              ))}
            </div>
          </div>
          {appointment.driver_name && (
            <div>
              <p className="text-[11px] font-black text-ink-700 mb-2">
                ¿Cómo estuvo {appointment.driver_name}?
              </p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDriverRating(n)}
                    className="w-11 h-11 rounded-full bg-canvas border border-line flex items-center justify-center"
                    title={`${n} estrellas`}
                  >
                    <Star
                      className={`w-6 h-6 ${n <= driverRating ? 'fill-amber-400 text-amber-400' : 'text-ink-300'}`}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="text-[11px] font-bold text-ink-muted block mb-1.5">Comentario (opcional)</label>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={3}
              placeholder="Cuéntanos tu experiencia..."
              className="w-full rounded-2xl border border-line bg-canvas p-3 text-xs font-semibold text-ink-800 outline-none focus:border-brand-400 focus:bg-white resize-none"
            />
          </div>
        </div>
      </BottomSheet>

      {/* Modal incidencia */}
      <BottomSheet
        open={incidentOpen}
        onClose={() => setIncidentOpen(false)}
        title="Reportar un problema"
        subtitle="Cuéntanos qué pasó con esta cita"
        footer={
          <Button3D
            variant="naranja"
            size="md"
            fullWidth
            disabled={incidentSaving}
            onClick={() => void handleSubmitIncident()}
            icon={incidentSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageSquareWarning className="w-4 h-4" />}
          >
            {incidentSaving ? 'Enviando...' : 'Enviar reporte'}
          </Button3D>
        }
      >
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-[11px] font-black text-ink-700 mb-2">Categoría</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'servicio', label: 'Servicio' },
                { id: 'chofer', label: 'Chofer / traslado' },
                { id: 'mascota', label: 'Estado de mi mascota' },
                { id: 'cobro', label: 'Cobro o pago' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIncidentCategory(opt.id)}
                  className={`rounded-2xl border px-3 py-2.5 text-[11px] font-black transition ${
                    incidentCategory === opt.id
                      ? 'bg-brand-50 border-brand-400 text-brand-700'
                      : 'bg-white border-line text-ink-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold text-ink-muted block mb-1.5">Descripción</label>
            <textarea
              value={incidentText}
              onChange={(e) => setIncidentText(e.target.value)}
              rows={4}
              placeholder="Describe lo ocurrido con el mayor detalle posible..."
              className="w-full rounded-2xl border border-line bg-canvas p-3 text-xs font-semibold text-ink-800 outline-none focus:border-brand-400 focus:bg-white resize-none"
            />
          </div>
        </div>
      </BottomSheet>

      {/* Modal recurrencia */}
      <BottomSheet
        open={recurringOpen}
        onClose={() => setRecurringOpen(false)}
        title="Cita recurrente"
        subtitle="Elige con qué frecuencia se repetirá"
        footer={
          <Button3D
            variant="naranja"
            size="md"
            fullWidth
            disabled={recurringSaving}
            onClick={() => void handleCreateRecurring()}
            icon={recurringSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Repeat className="w-4 h-4" />}
          >
            {recurringSaving ? 'Activando...' : 'Activar recurrencia'}
          </Button3D>
        }
      >
        <div className="flex flex-col gap-2">
          {(['weekly', 'biweekly', 'monthly'] as RecurringFrequency[]).map((freq) => (
            <button
              key={freq}
              type="button"
              onClick={() => setRecurringFreq(freq)}
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-black transition ${
                recurringFreq === freq
                  ? 'bg-brand-50 border-brand-400 text-brand-700'
                  : 'bg-white border-line text-ink-600'
              }`}
            >
              {RECURRING_FREQUENCY_LABELS[freq]}
              {recurringFreq === freq && <CheckCircle2 className="w-4 h-4 text-brand-500" />}
            </button>
          ))}
          <p className="text-[10px] font-semibold text-ink-500 mt-2">
            Podrás pausar o eliminar esta recurrencia desde “Citas recurrentes”.
          </p>
        </div>
      </BottomSheet>
    </>
  );
}
