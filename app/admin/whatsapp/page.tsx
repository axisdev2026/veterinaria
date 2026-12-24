'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  MessageSquare,
  Send,
  Sparkles,
  Users,
  Bot,
  CheckCircle2,
  Clock,
  PhoneCall,
  Zap,
  CheckCheck
} from 'lucide-react';

export default function AdminWhatsAppPage() {
  const [broadcastMessage, setBroadcastMessage] = useState(
    '🐶🐱 ¡Hola de parte de VetCare! Esta semana tenemos 20% de descuento en Baño de Estética a Domicilio y Desparasitación Gratuita. ¡Agenda tu cita respondiendo a este mensaje!'
  );
  const [sentSuccess, setSentSuccess] = useState(false);

  const activeBotConversations = [
    {
      id: '1',
      clientName: 'María López',
      phone: '+52 55 1234 5678',
      petName: 'Rocky',
      lastMessage: '¿Tienen disponible cita a domicilio para hoy en la tarde?',
      botResponse: '¡Hola María! Sí, tenemos un espacio disponible a las 4:00 PM con el Dr. Roberto. ¿Deseas confirmarla por $650.00?',
      time: 'Hace 5 min',
      status: 'Auto-Agendada',
    },
    {
      id: '2',
      clientName: 'Jorge Ramírez',
      phone: '+52 55 9876 5432',
      petName: 'Pelusa',
      lastMessage: '¿Cuál es el costo de la vacuna antirrábica?',
      botResponse: 'Hola Jorge, la vacuna antirrábica tiene un costo de $280.00 en consultorio o $450.00 a domicilio.',
      time: 'Hace 18 min',
      status: 'Respondió IA',
    },
  ];

  const handleSendBroadcast = () => {
    setSentSuccess(true);
    setTimeout(() => setSentSuccess(false), 4000);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-8 h-8 text-purple-600" /> WhatsApp API & Chatbot IA
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Envío masivo de promociones a +2,000 clientes de un golpe y respuesta automática con IA 24/7.
          </p>
        </div>

        <Badge3D variant="purple" className="px-4 py-2 text-xs" icon={<Bot className="w-4 h-4" />}>
          Meta Cloud API Conectada
        </Badge3D>
      </div>

      {/* Main Grid: Broadcast & Live Bot Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Col: Mass Promo Broadcast */}
        <Card3D depth="md" glass={false} className="bg-white p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Send className="w-5 h-5 text-purple-600" /> Campaña Masiva de WhatsApp
              </h2>
              <Badge3D variant="purple" icon={<Users className="w-3.5 h-3.5" />}>
                2,450 Clientes Activos
              </Badge3D>
            </div>

            <p className="text-xs text-slate-600 font-medium">
              Escribe la campaña o promoción. Se enviará simultáneamente a todos los clientes registrados por la API de Meta sin riesgo de bloqueo.
            </p>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 uppercase">Mensaje Promocional</label>
              <textarea
                rows={5}
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                className="w-full p-4 rounded-2xl bg-slate-50 text-slate-800 text-sm font-medium border-2 border-slate-200 outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15 shadow-inset-3d"
              />
            </div>

            <div className="bg-purple-50 p-4 rounded-2xl border border-purple-200 text-xs text-purple-950 flex items-center gap-3">
              <Zap className="w-5 h-5 text-purple-600 shrink-0" />
              <span>
                <strong>Tip de IA:</strong> Las promociones con desparasitación o baño a domicilio aumentan la conversión de citas un 35%.
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {sentSuccess && (
              <div className="bg-emerald-100 text-emerald-800 p-3 rounded-xl text-xs font-bold flex items-center gap-2 border border-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ¡Campaña iniciada! Enviando 2,450 mensajes en segundo plano.
              </div>
            )}

            <Button3D
              variant="purple"
              fullWidth
              size="lg"
              icon={<Send className="w-5 h-5" />}
              onClick={handleSendBroadcast}
            >
              Lanzar Envíos Masivos (2,450 WhatsApps)
            </Button3D>
          </div>
        </Card3D>

        {/* Right Col: AI Bot Conversation Stream */}
        <div className="flex flex-col gap-4">
          <Card3D depth="md" className="flex flex-col gap-5 p-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Bot className="w-6 h-6 text-purple-600" /> Respuestas en Vivo (Agente IA)
              </h2>
              <Badge3D variant="emerald" icon={<Sparkles className="w-3.5 h-3.5" />}>
                IA Auto-Agendando
              </Badge3D>
            </div>

            <p className="text-xs text-slate-600 font-medium">
              El bot atiende dudas frecuentes, cotiza servicios y añade las citas a tu agenda automáticamente.
            </p>

            <div className="flex flex-col gap-4 max-h-[420px] overflow-y-auto pr-1">
              {activeBotConversations.map((conv) => (
                <div key={conv.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col gap-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-900">{conv.clientName} ({conv.phone})</span>
                    <span className="text-slate-400">{conv.time}</span>
                  </div>

                  {/* Client Msg */}
                  <div className="bg-slate-200/80 p-3 rounded-2xl text-xs text-slate-800 rounded-tl-none self-start max-w-[85%] font-medium">
                    &quot;{conv.lastMessage}&quot;
                  </div>

                  {/* Bot Reply */}
                  <div className="bg-purple-600 text-white p-3 rounded-2xl text-xs rounded-tr-none self-end max-w-[85%] font-medium shadow-3d-sm flex flex-col gap-1">
                    <div className="flex items-center gap-1 font-bold text-[11px] text-purple-200">
                      <Sparkles className="w-3 h-3" /> VetCare AI Bot:
                    </div>
                    <span>{conv.botResponse}</span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-[11px]">
                    <span className="text-slate-500 font-semibold">Mascota: {conv.petName}</span>
                    <Badge3D variant="purple" icon={<CheckCheck className="w-3 h-3" />}>
                      {conv.status}
                    </Badge3D>
                  </div>
                </div>
              ))}
            </div>
          </Card3D>
        </div>
      </div>
    </div>
  );
}
