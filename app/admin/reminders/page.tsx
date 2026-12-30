'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { PetImage } from '@/components/ui/PetImage';
import * as api from '@/lib/operations/api';
import type {
  DewormingRecord,
  PetRecord,
  VaccineRecord,
} from '@/lib/operations/types';
import {
  BellRing,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Syringe,
  Bug,
  Phone,
  MessageCircle,
  Search,
  CalendarClock,
  PawPrint,
  ChevronRight,
  Clock,
  ShieldAlert,
} from 'lucide-react';

type ReminderKind = 'vaccine' | 'deworming';

interface ReminderRow {
  key: string;
  kind: ReminderKind;
  petId: string;
  petName: string;
  petPhoto: string | null;
  species: string;
  title: string; // nombre de vacuna o desparasitante
  appliedAt: string;
  dueDate: string;
  daysLeft: number;
  ownerId: string;
  ownerName: string;
  ownerPhone: string | null;
}

type FilterKey = 'all' | 'overdue' | 'next7' | 'next30';

function daysBetweenFromToday(dateStr: string, todayISO: string): number {
  const due = new Date(`${dateStr}T12:00:00`);
  const today = new Date(`${todayISO}T12:00:00`);
  return Math.round((due.getTime() - today.getTime()) / 86400000);
}

function dueLabel(days: number): string {
  if (days < 0) return `Vencido hace ${Math.abs(days)} día(s)`;
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Vence en ${days} día(s)`;
}

export default function AdminRemindersPage() {
  const todayISO = api.todayLocalISO();
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [owners, setOwners] = useState<api.ProfileDirectoryItem[]>([]);
  const [vaccines, setVaccines] = useState<VaccineRecord[]>([]);
  const [dewormings, setDewormings] = useState<DewormingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [sendingKey, setSendingKey] = useState<string | null>(null);
  const [sentToday, setSentToday] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    try {
      const [p, o, v, d] = await Promise.all([
        api.fetchPets(),
        api.fetchProfilesDirectory(),
        api.fetchAllVaccines(),
        api.fetchAllDewormings(),
      ]);
      setPets(p);
      setOwners(o);
      setVaccines(v);
      setDewormings(d);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los recordatorios.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const petMap = useMemo(() => new Map(pets.map((p) => [p.id, p])), [pets]);
  const ownerMap = useMemo(() => new Map(owners.map((o) => [o.id, o])), [owners]);

  const rows = useMemo<ReminderRow[]>(() => {
    const build = (
      kind: ReminderKind,
      items: { id: string; pet_id: string; title: string; applied_at: string; next_due_date: string | null }[]
    ): ReminderRow[] =>
      items
        .filter((item) => Boolean(item.next_due_date))
        .map((item) => {
          const pet = petMap.get(item.pet_id);
          if (!pet) return null;
          const owner = ownerMap.get(pet.owner_id);
          const dueDate = item.next_due_date as string;
          return {
            key: `${kind}:${item.id}`,
            kind,
            petId: pet.id,
            petName: pet.name,
            petPhoto: pet.photo_url,
            species: pet.species,
            title: item.title,
            appliedAt: item.applied_at,
            dueDate,
            daysLeft: daysBetweenFromToday(dueDate, todayISO),
            ownerId: pet.owner_id,
            ownerName: owner?.full_name ?? 'Cliente',
            ownerPhone: owner?.phone ?? null,
          } as ReminderRow;
        })
        .filter((r): r is ReminderRow => Boolean(r));

    const vaccineRows = build(
      'vaccine',
      vaccines.map((v) => ({
        id: v.id,
        pet_id: v.pet_id,
        title: v.name,
        applied_at: v.applied_at,
        next_due_date: v.next_due_date,
      }))
    );
    const dewormingRows = build(
      'deworming',
      dewormings.map((d) => ({
        id: d.id,
        pet_id: d.pet_id,
        title: d.product_name,
        applied_at: d.applied_at,
        next_due_date: d.next_due_date,
      }))
    );
    return [...vaccineRows, ...dewormingRows].sort((a, b) => a.daysLeft - b.daysLeft);
  }, [vaccines, dewormings, petMap, ownerMap, todayISO]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      overdue: rows.filter((r) => r.daysLeft < 0).length,
      next7: rows.filter((r) => r.daysLeft >= 0 && r.daysLeft <= 7).length,
      next30: rows.filter((r) => r.daysLeft >= 0 && r.daysLeft <= 30).length,
    }),
    [rows]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter === 'overdue' && r.daysLeft >= 0) return false;
      if (filter === 'next7' && (r.daysLeft < 0 || r.daysLeft > 7)) return false;
      if (filter === 'next30' && (r.daysLeft < 0 || r.daysLeft > 30)) return false;
      if (!q) return true;
      return (
        r.petName.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, search]);

  const buildMessage = (row: ReminderRow) => {
    const label = row.kind === 'vaccine' ? 'vacuna' : 'desparasitación';
    const title =
      row.kind === 'vaccine'
        ? `Recordatorio de vacuna · ${row.petName}`
        : `Recordatorio de desparasitación · ${row.petName}`;
    const body =
      row.kind === 'vaccine'
        ? `La vacuna ${row.title} de ${row.petName} está programada para el ${api.formatDateLong(row.dueDate)}. Puedes agendar su aplicación desde la app.`
        : `La desparasitación ${row.title} de ${row.petName} está programada para el ${api.formatDateLong(row.dueDate)}. Puedes agendar su aplicación desde la app.`;
    return { title, body, label };
  };

  const handleSendReminder = async (row: ReminderRow) => {
    if (sendingKey) return;
    const { title, body } = buildMessage(row);
    setSendingKey(row.key);
    setError(null);
    setSuccess(null);
    try {
      await api.sendClinicalReminder({
        petId: row.petId,
        kind: row.kind,
        title,
        body,
        dueAt: row.dueDate,
      });
      setSentToday((prev) => ({ ...prev, [row.key]: true }));
      setSuccess(`Recordatorio enviado a ${row.ownerName} por la app.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo enviar el recordatorio.';
      if (msg.toLowerCase().includes('ya se envi')) {
        setSentToday((prev) => ({ ...prev, [row.key]: true }));
      }
      setError(msg);
    } finally {
      setSendingKey(null);
    }
  };

  const waLink = (row: ReminderRow) => {
    if (!row.ownerPhone) return null;
    const { title, body } = buildMessage(row);
    const text = `${title}\n\n${body}`;
    const digits = row.ownerPhone.replace(/\D/g, '');
    const normalized = digits.length === 10 ? `52${digits}` : digits;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-xs font-black uppercase">Cargando recordatorios...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-pawsBlue-600">
            Prevención y seguimiento
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Recordatorios clínicos
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1 max-w-2xl">
            Vacunas y desparasitaciones vencidas o próximas. Envía un aviso a la app del cliente o un mensaje por
            WhatsApp para que agende su cita.
          </p>
        </div>
        <Button3D
          variant="outline"
          size="sm"
          onClick={() => {
            setRefreshing(true);
            void load();
          }}
          disabled={refreshing}
          icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
        >
          Actualizar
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

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card3D interactive={false} className="bg-white p-4">
          <ShieldAlert className="w-5 h-5 text-rose-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{counts.overdue}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Vencidos
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-white p-4">
          <Clock className="w-5 h-5 text-amber-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{counts.next7}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Próximos 7 días
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-white p-4">
          <CalendarClock className="w-5 h-5 text-pawsBlue-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{counts.next30}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Próximos 30 días
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-slate-900 text-white border-0 p-4">
          <BellRing className="w-5 h-5 text-pawsBlue-300" />
          <p className="text-2xl font-black mt-3">{counts.all}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            En seguimiento
          </p>
        </Card3D>
      </div>

      {/* Filtros */}
      <Card3D interactive={false} className="bg-white p-4 flex flex-col gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar mascota, vacuna, dueño..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-pawsBlue-400 focus:bg-white"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(
            [
              { id: 'all', label: `Todos (${counts.all})` },
              { id: 'overdue', label: `Vencidos (${counts.overdue})` },
              { id: 'next7', label: `Próximos 7 días (${counts.next7})` },
              { id: 'next30', label: `Próximos 30 días (${counts.next30})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-full border px-3.5 py-2 text-[11px] font-black transition ${
                filter === opt.id
                  ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </Card3D>

      {visible.length === 0 ? (
        <Card3D interactive={false} className="bg-white text-center py-12">
          <BellRing className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700 mt-2">
            {rows.length === 0 ? 'Aún no hay fechas de refuerzo registradas' : 'Sin recordatorios en este filtro'}
          </p>
          <p className="text-[11px] font-semibold text-slate-400 mt-1 max-w-md mx-auto">
            {rows.length === 0
              ? 'Las vacunas y desparasitaciones con próxima fecha aparecen aquí. Regístralas desde el expediente clínico del paciente.'
              : 'Prueba con otro filtro o término de búsqueda.'}
          </p>
          {rows.length === 0 && (
            <Link href="/admin/pets" className="inline-block mt-4">
              <Button3D variant="blue" size="sm" icon={<PawPrint className="w-4 h-4" />}>
                Ir a expedientes
              </Button3D>
            </Link>
          )}
        </Card3D>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((row) => {
            const overdue = row.daysLeft < 0;
            const soon = row.daysLeft >= 0 && row.daysLeft <= 30;
            const wa = waLink(row);
            const sent = sentToday[row.key];
            return (
              <Card3D
                key={row.key}
                interactive={false}
                className={`bg-white p-4 flex flex-col gap-3 ${
                  overdue ? 'border-rose-200' : soon ? 'border-amber-200' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <PetImage
                    src={row.petPhoto}
                    alt={row.petName}
                    className="w-12 h-12 rounded-2xl shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-black text-slate-900">
                        {row.petName} · {row.ownerName}
                      </p>
                      <Badge3D
                        variant={overdue ? 'pink' : soon ? 'amber' : 'slate'}
                        className="text-[9px]"
                      >
                        {dueLabel(row.daysLeft)}
                      </Badge3D>
                    </div>
                    <p className="text-[11.5px] font-bold text-slate-700 mt-1 flex items-center gap-1.5">
                      {row.kind === 'vaccine' ? (
                        <Syringe className="w-3.5 h-3.5 text-pawsBlue-500 shrink-0" />
                      ) : (
                        <Bug className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                      {row.kind === 'vaccine' ? 'Vacuna' : 'Desparasitación'}: {row.title}
                    </p>
                    <p className="text-[10.5px] font-semibold text-slate-500 mt-1">
                      Aplicada el {api.formatDateLong(row.appliedAt)} · Próxima: {api.formatDateLong(row.dueDate)}
                    </p>
                    <p className="text-[10.5px] font-bold text-slate-500 mt-1 flex items-center gap-1.5">
                      <Phone className="w-3 h-3" /> {row.ownerPhone || 'Sin teléfono registrado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
                  <Button3D
                    variant={overdue ? 'rose' : 'blue'}
                    size="sm"
                    disabled={sendingKey === row.key || sent}
                    onClick={() => void handleSendReminder(row)}
                    icon={
                      sendingKey === row.key ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : sent ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <BellRing className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {sent ? 'Aviso enviado hoy' : 'Enviar aviso en app'}
                  </Button3D>
                  {wa && (
                    <a href={wa} target="_blank" rel="noreferrer">
                      <Button3D variant="green" size="sm" icon={<MessageCircle className="w-3.5 h-3.5" />}>
                        WhatsApp
                      </Button3D>
                    </a>
                  )}
                  <Link
                    href={`/admin/pets?petId=${row.petId}`}
                    className="ml-auto text-[10.5px] font-black text-pawsBlue-600 inline-flex items-center gap-1"
                  >
                    Expediente <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Card3D>
            );
          })}
        </div>
      )}
    </div>
  );
}
