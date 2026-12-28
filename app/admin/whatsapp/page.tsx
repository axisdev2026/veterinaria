'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import * as api from '@/lib/operations/api';
import {
  MessageSquare,
  Send,
  Users,
  PhoneCall,
  Loader2,
  AlertCircle,
  Info,
  ExternalLink,
} from 'lucide-react';

export default function AdminWhatsAppPage() {
  const [message, setMessage] = useState(
    '🐶🐱 ¡Hola de parte de VetCare! Esta semana tenemos promociones especiales para tu mascota. ¡Responde este mensaje para agendar tu cita!'
  );
  const [clients, setClients] = useState<api.ProfileDirectoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const profiles = await api.fetchProfilesDirectory();
        if (active) setClients(profiles.filter((p) => p.role === 'client'));
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudieron cargar los clientes.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const clientsWithPhone = useMemo(() => clients.filter((c) => c.phone), [clients]);

  const waLink = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    const normalized = digits.length === 10 ? `52${digits}` : digits;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-7 h-7 text-emerald-600" /> WhatsApp & Mensajes
          </h1>
          <p className="text-slate-500 font-medium text-xs mt-1">
            Envía mensajes personalizados a tus clientes reales con un clic.
          </p>
        </div>
        <Badge3D variant="slate" className="px-3 py-2 text-[10px]">
          Envío manual vía wa.me
        </Badge3D>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-[11px] font-bold text-amber-800 flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        El envío masivo automático con Meta Cloud API y respuestas con IA requiere configurar credenciales y una Edge Function.
        Por ahora cada botón abre WhatsApp con el mensaje listo para enviar desde tu dispositivo.
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card3D interactive={false} className="bg-white p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-600" /> Mensaje de campaña
            </h2>
            <Badge3D variant="green" icon={<Users className="w-3.5 h-3.5" />}>
              {clients.length} cliente(s)
            </Badge3D>
          </div>
          <textarea
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-4 rounded-2xl bg-slate-50 text-slate-800 text-sm font-medium border-2 border-slate-200 outline-none focus:border-emerald-500"
          />
          <p className="text-[11px] font-semibold text-slate-500">
            {clientsWithPhone.length} cliente(s) tienen teléfono registrado y pueden recibir el mensaje directo.
          </p>
        </Card3D>

        <Card3D interactive={false} className="bg-white p-5 flex flex-col gap-3">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2 border-b pb-3">
            <PhoneCall className="w-4 h-4 text-emerald-600" /> Clientes con WhatsApp
          </h2>
          {loading ? (
            <div className="flex items-center justify-center py-10 gap-2 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-black uppercase">Cargando...</span>
            </div>
          ) : clients.length === 0 ? (
            <p className="text-xs font-bold text-slate-500 text-center py-8">
              Aún no hay clientes registrados.
            </p>
          ) : (
            <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
              {clients.map((client) => (
                <div key={client.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 truncate">{client.full_name}</p>
                    <p className="text-[10px] font-bold text-slate-500 truncate">{client.phone || client.email || 'Sin teléfono'}</p>
                  </div>
                  {client.phone ? (
                    <a href={waLink(client.phone)} target="_blank" rel="noreferrer">
                      <Button3D variant="green" size="sm" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                        Enviar
                      </Button3D>
                    </a>
                  ) : (
                    <Badge3D variant="slate" className="text-[9px]">Sin teléfono</Badge3D>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card3D>
      </div>
    </div>
  );
}
