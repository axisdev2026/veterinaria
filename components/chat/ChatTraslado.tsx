'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as api from '@/lib/operations/api';
import { Loader2, MessageCircle, Send, X } from 'lucide-react';
import { hapticTap } from '@/lib/native/haptics';

interface ChatTrasladoProps {
  open: boolean;
  onClose: () => void;
  appointmentId: string | null;
  currentUserId: string | null;
  titulo?: string;
  subtitulo?: string;
}

function horaCorta(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Chat en vivo del traslado (chofer ↔ cliente). Los mensajes se guardan en
 * appointment_messages y llegan al instante por Supabase Realtime.
 */
export default function ChatTraslado({
  open,
  onClose,
  appointmentId,
  currentUserId,
  titulo = 'Mensajes del traslado',
  subtitulo = 'Chat directo con el cliente y el chofer',
}: ChatTrasladoProps) {
  const [mensajes, setMensajes] = useState<api.AppointmentMessage[]>([]);
  const [cargando, setCargando] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const agregar = useCallback((msg: api.AppointmentMessage) => {
    setMensajes((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg].sort((a, b) => a.created_at.localeCompare(b.created_at));
    });
  }, []);

  // Carga inicial y suscripción realtime mientras el chat está abierto.
  useEffect(() => {
    if (!open || !appointmentId) return undefined;
    let vigente = true;
    setCargando(true);
    setError(null);
    void api
      .fetchAppointmentMessages(appointmentId)
      .then((lista) => {
        if (!vigente) return;
        setMensajes(lista);
      })
      .catch((err) => {
        if (!vigente) return;
        setError(err instanceof Error ? err.message : 'No se pudieron cargar los mensajes.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    const supabase = createClient();
    const canal = supabase
      .channel(`chat-traslado-${appointmentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'appointment_messages',
          filter: `appointment_id=eq.${appointmentId}`,
        },
        (payload) => {
          const nuevo = payload.new as api.AppointmentMessage;
          if (nuevo?.id) agregar(nuevo);
        }
      )
      .subscribe();

    return () => {
      vigente = false;
      void supabase.removeChannel(canal);
    };
  }, [open, appointmentId, agregar]);

  // Baja al último mensaje cuando llega o se envía uno.
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensajes, open]);

  // Enfoca el campo al abrir.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 180);
    return () => clearTimeout(t);
  }, [open]);

  const enviarTexto = async (raw: string) => {
    if (!appointmentId || enviando) return;
    const clean = raw.trim();
    if (!clean) return;
    setEnviando(true);
    setError(null);
    try {
      const msg = await api.sendAppointmentMessage(appointmentId, clean);
      agregar(msg);
      setTexto('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
    } finally {
      setEnviando(false);
    }
  };

  const enviar = async () => enviarTexto(texto);

  const QUICK_REPLIES =
    titulo.toLowerCase().includes('chofer')
      ? ['¿Cuánto falta?', 'Estoy listo en casa', 'Llámame al llegar', 'Gracias 🐾']
      : ['Voy en camino', 'Ya estoy en la puerta', '¿Dónde estás?', 'Gracias 🐾'];

  const sinMensajes = useMemo(
    () => !cargando && mensajes.length === 0,
    [cargando, mensajes.length]
  );

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] bg-ink-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white text-ink-900 rounded-t-[28px] sm:rounded-[28px] shadow-float flex flex-col max-h-[90dvh] sm:max-h-[82vh] overflow-hidden">
        <div
          className="flex items-center gap-3 px-4 py-3.5 border-b border-line bg-white text-ink-900"
          style={{ paddingTop: 'max(0.9rem, env(safe-area-inset-top))' }}
        >
          <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black leading-tight truncate">{titulo}</p>
            <p className="text-[10px] font-bold text-ink-500 truncate">{subtitulo}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-canvas hover:bg-line flex items-center justify-center shrink-0 text-ink-600"
            title="Cerrar chat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 bg-canvas flex flex-col gap-2.5 min-h-[220px]">
          {cargando && mensajes.length === 0 && (
            <div className="flex items-center justify-center gap-2 text-ink-400 py-6 text-[10px] font-black uppercase tracking-wide">
              <Loader2 className="w-4 h-4 animate-spin" /> Cargando mensajes...
            </div>
          )}
          {sinMensajes && (
            <div className="text-center py-8">
              <MessageCircle className="w-8 h-8 mx-auto text-ink-300" />
              <p className="text-xs font-black text-ink-700 mt-2">Aún no hay mensajes</p>
              <p className="text-[10px] font-semibold text-ink-400 mt-0.5">
                Escribe para coordinar la recolección o entrega de la mascota.
              </p>
            </div>
          )}
          {mensajes.map((m) => {
            const mio = m.sender_id === currentUserId;
            return (
              <div key={m.id} className={`flex flex-col ${mio ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs font-bold leading-snug whitespace-pre-wrap break-words shadow-sm ${
                    mio
                      ? 'bg-brand-500 text-white rounded-br-md'
                      : 'bg-white text-ink-800 border border-line rounded-bl-md'
                  }`}
                >
                  {m.body}
                </div>
                <span className="text-[9px] font-bold text-ink-400 mt-0.5 px-1">
                  {mio ? 'Tú' : m.sender_name || 'Usuario'} · {horaCorta(m.created_at)}
                </span>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-100 text-[10px] font-bold text-rose-700">
            {error}
          </div>
        )}

        {/* Respuestas rápidas */}
        <div className="px-3 pt-2.5 pb-0 bg-white border-t border-line flex gap-2 overflow-x-auto no-scrollbar">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={enviando}
              onClick={() => {
                void hapticTap();
                void enviarTexto(reply);
              }}
              className="shrink-0 rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-[10.5px] font-black text-brand-700 active:scale-95 transition disabled:opacity-50"
            >
              {reply}
            </button>
          ))}
        </div>

        <div
          className="p-3 border-t border-line bg-white flex items-end gap-2"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <textarea
            ref={inputRef}
            rows={1}
            value={texto}
            onChange={(e) => setTexto(e.target.value.slice(0, 1000))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void enviar();
              }
            }}
            placeholder="Escribe un mensaje..."
            className="flex-1 resize-none max-h-24 rounded-2xl border border-line bg-canvas px-3.5 py-3 text-xs font-bold text-ink-800 outline-none focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-50"
          />
          <button
            type="button"
            onClick={() => void enviar()}
            disabled={enviando || !texto.trim()}
            className="w-12 h-12 rounded-2xl bg-brand-500 text-white flex items-center justify-center shrink-0 disabled:opacity-40 hover:bg-brand-600 shadow-brand"
            title="Enviar mensaje"
          >
            {enviando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
