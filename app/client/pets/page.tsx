'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button3D } from '@/components/ui/client';
import { Badge3D } from '@/components/ui/client';
import { PetImage } from '@/components/ui/PetImage';
import { SkeletonPage } from '@/components/ui/client/Skeleton';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import AddPetModal from '@/components/pets/AddPetModal';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  type CustomerOrder,
  type PetRecord,
  type PromotionRecord,
} from '@/lib/operations/types';
import {
  Dog,
  CalendarPlus,
  Scissors,
  MapPin,
  Clock,
  ChevronRight,
  Navigation,
  Pill,
  ShoppingBag,
  Loader2,
  Home,
  Building2,
  Sparkles,
  Plus,
  Search,
  Siren,
  Package,
  Syringe,
  Bug,
  CalendarClock,
  Crown,
  FileText,
  UserRound,
} from 'lucide-react';

const ACTIVE_ORDER_STATUSES: CustomerOrder['status'][] = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
];

export default function ClientPetsPage() {
  const { profile, feed, feedLoading, refreshFeed, refreshNotifications, reminders, notificationsLoading } =
    useOperations();
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [promotions, setPromotions] = useState<PromotionRecord[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddPet, setShowAddPet] = useState(false);
  const [isPrime, setIsPrime] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, promo, ord] = await Promise.all([
        api.fetchPets(),
        api.fetchPromotions(),
        api.fetchMyOrders().catch(() => [] as CustomerOrder[]),
      ]);
      setPets(p);
      setPromotions(promo.filter((item) => item.is_active).slice(0, 3));
      setOrders(ord);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar tus datos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    api
      .fetchMyLoyalty()
      .then((loyalty) => setIsPrime(Boolean(loyalty.is_prime)))
      .catch(() => undefined);
  }, [load]);

  const refreshAll = useCallback(async () => {
    await Promise.all([load(), refreshFeed(), refreshNotifications()]);
  }, [load, refreshFeed, refreshNotifications]);

  const activeAppointments = useMemo(
    () => feed.filter((a) => ACTIVE_STATUSES.includes(a.status)),
    [feed]
  );
  const nextAppointment = activeAppointments[0] ?? null;
  const activeOrders = useMemo(
    () => orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status)).slice(0, 2),
    [orders]
  );

  const upcomingReminders = useMemo(
    () => reminders.slice(0, 4),
    [reminders]
  );

  const firstName = (profile?.full_name ?? '').split(' ')[0] || 'hola';

  if (loading) {
    return <SkeletonPage />;
  }

  if (error) {
    return (
      <div className="rappi-card text-center py-10 px-4">
        <p className="font-bold text-rose-700">{error}</p>
        <Button3D
          variant="naranja"
          size="sm"
          className="mt-4"
          onClick={() => {
            setLoading(true);
            void load();
          }}
        >
          Reintentar
        </Button3D>
      </div>
    );
  }

  const reminderAction = (item: (typeof reminders)[number]) => {
    if (item.kind === 'vaccine') {
      return {
        label: 'Agendar vacuna',
        href: `/client/request-service?category=vaccine${item.pet_id ? `&petId=${item.pet_id}` : ''}`,
        icon: Syringe,
      };
    }
    if (item.kind === 'deworming') {
      return {
        label: 'Agendar desparasitación',
        href: `/client/request-service?category=de-worming${item.pet_id ? `&petId=${item.pet_id}` : ''}`,
        icon: Bug,
      };
    }
    if (item.kind === 'prescription') {
      return {
        label: 'Ver receta y recordatorio',
        href: item.pet_id ? `/client/pets/${item.pet_id}` : '/client/pets',
        icon: Pill,
      };
    }
    return {
      label: 'Ver cita',
      href: item.link || (item.appointment_id ? `/client/tracking/${item.appointment_id}` : '/client/request-service'),
      icon: CalendarClock,
    };
  };

  const quickActions = [
    {
      label: 'Visita a domicilio',
      href: pets[0] ? `/client/request-service?petId=${pets[0].id}&service=home_visit` : '/client/request-service?service=home_visit',
      icon: Home,
      color: 'bg-brand-50 text-brand-500',
    },
    {
      label: 'Cita en sucursal',
      href: pets[0] ? `/client/request-service?petId=${pets[0].id}&service=clinic` : '/client/request-service?service=clinic',
      icon: Building2,
      color: 'bg-mint-50 text-mint-600',
    },
    {
      label: 'Estética y baño',
      href: pets[0] ? `/client/request-service?petId=${pets[0].id}&service=grooming` : '/client/request-service?service=grooming',
      icon: Scissors,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Urgencia 24h',
      href: '/client/urgent',
      icon: Siren,
      color: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <PullToRefresh onRefresh={refreshAll}>
      <div className="flex flex-col gap-5 pb-4">
        {/* Saludo estilo Rappi */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500">
              Vet3D · domicilio y sucursal
            </p>
            <h1 className="text-2xl font-bold text-ink-900 tracking-tight">Hola, {firstName} 👋</h1>
            <p className="text-xs text-ink-500 font-semibold mt-0.5">
              {pets.length > 0
                ? `${pets.length} mascota${pets.length > 1 ? 's' : ''} registrada${pets.length > 1 ? 's' : ''}`
                : 'Aún no tienes mascotas registradas'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/client/profile"
              className="w-11 h-11 rounded-full bg-white border border-line text-ink-700 flex items-center justify-center shadow-card active:scale-95 transition"
              title="Mi perfil"
            >
              <UserRound className="w-5 h-5" />
            </Link>
            <button
              type="button"
              onClick={() => setShowAddPet(true)}
              className="w-11 h-11 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-brand active:scale-95 transition"
              title="Agregar mascota"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {isPrime && (
          <Link
            href="/client/profile"
            className="flex items-center gap-2.5 rounded-2xl bg-ink-900 text-white px-3.5 py-2.5 shadow-card"
          >
            <Crown className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-[11px] font-bold">Eres miembro Vet3D Prime</span>
            <ChevronRight className="w-4 h-4 ml-auto text-white/60" />
          </Link>
        )}

        {/* Buscador estilo Rappi */}
        <Link
          href="/client/request-service"
          className="flex items-center gap-3 rounded-2xl bg-white border border-line px-4 py-3.5 shadow-card text-ink-500"
        >
          <Search className="w-4 h-4 text-ink-400 shrink-0" />
          <span className="text-xs font-bold">
            ¿Qué necesita tu mascota hoy? <span className="text-ink-400 font-semibold">Consulta, vacuna, estética…</span>
          </span>
        </Link>

        {showAddPet && profile && (
          <AddPetModal
            open={showAddPet}
            ownerId={profile.id}
            onClose={() => setShowAddPet(false)}
            onCreated={(created) => {
              setPets((prev) => [created, ...prev]);
              setShowAddPet(false);
            }}
          />
        )}

        {/* Tarjeta principal estilo pedido en curso */}
        {feedLoading ? (
          <div className="rounded-3xl bg-white border border-line p-5 flex items-center justify-center gap-2 text-ink-400 text-xs font-bold shadow-card">
            <Loader2 className="w-4 h-4 animate-spin" /> Cargando tus servicios...
          </div>
        ) : nextAppointment ? (
          <Link
            href={`/client/tracking/${nextAppointment.id}`}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-500 to-brand-400 p-4 text-white shadow-brand block"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                {nextAppointment.location_type === 'home_visit' ? 'Visita a domicilio' : 'Cita en sucursal'}
              </span>
              <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-bold uppercase text-brand-600">
                {APPOINTMENT_STATUS_LABELS[nextAppointment.status]}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <PetImage
                src={nextAppointment.pet_photo}
                alt={nextAppointment.pet_name ?? 'Mascota'}
                className="w-14 h-14 rounded-2xl border-2 border-white/40"
                iconClassName="w-6 h-6 text-white"
                fallbackClassName="bg-white/20"
              />
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold leading-tight truncate">
                  {nextAppointment.pet_name ?? 'Mascota'} · {nextAppointment.service_summary ?? 'Servicio'}
                </p>
                <p className="text-[11px] font-bold text-white/85 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3 h-3 shrink-0" />
                  {api.formatDateLong(nextAppointment.scheduled_date)} · {api.formatTime(nextAppointment.scheduled_start_time)}
                </p>
                <p className="text-[11px] font-bold text-white/85 flex items-center gap-1 mt-0.5 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {nextAppointment.location_type === 'home_visit'
                    ? nextAppointment.address || 'Visita a domicilio'
                    : nextAppointment.branch_name || 'Sucursal'}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/15 backdrop-blur px-3 py-2.5">
              <span className="text-[11px] font-bold">Sigue el recorrido en vivo</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                Ver seguimiento <ChevronRight className="w-4 h-4" />
              </span>
            </div>
          </Link>
        ) : (
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-500 to-brand-400 p-4 text-white shadow-brand">
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/75">Tu veterinaria a un tap</p>
            <h2 className="text-xl font-bold leading-tight mt-1">
              Agenda una consulta, vacuna o estética para tu mascota
            </h2>
            <p className="text-[11px] font-semibold text-white/85 mt-1">
              Te recogemos en casa o te esperamos en la sucursal más cercana.
            </p>
            <Link
              href="/client/request-service"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-brand-600 shadow-lg active:scale-95 transition"
            >
              <CalendarPlus className="w-4 h-4" /> Pedir cita
            </Link>
          </div>
        )}

        {/* Pedidos activos */}
        {activeOrders.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-500" /> Pedidos en curso
              </h2>
              <Link href="/client/orders" className="text-[10px] font-bold uppercase tracking-wide text-brand-500">
                Ver todos
              </Link>
            </div>
            {activeOrders.map((order) => (
              <Link key={order.id} href={`/client/orders/${order.id}`} className="rappi-card p-4 block">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-ink-900 truncate">
                      {order.branch_name || 'Tienda Paws'}
                    </p>
                    <p className="text-[11px] font-bold text-ink-500 mt-0.5">
                      {order.items?.length ?? 0} producto(s) · {api.formatMoney(order.total)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[9px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                      ORDER_STATUS_COLORS[order.status]
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>
                <p className="mt-2 text-[10px] font-bold text-brand-600 flex items-center gap-1">
                  Seguir pedido <ChevronRight className="w-3.5 h-3.5" />
                </p>
              </Link>
            ))}
          </section>
        )}

        {/* Accesos rápidos estilo categorías Rappi */}
        <div className="grid grid-cols-4 gap-2.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className="bg-white rounded-2xl border border-line p-2.5 flex flex-col items-center gap-2 text-center shadow-card hover:border-brand-200 transition"
              >
                <span className={`w-10 h-10 rounded-full flex items-center justify-center ${action.color}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[9.5px] font-bold text-ink-800 leading-tight">{action.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Recordatorios con acción */}
        {!notificationsLoading && upcomingReminders.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-sm font-bold text-ink-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-brand-500" /> Recordatorios
            </h2>
            <div className="flex flex-col gap-2">
              {upcomingReminders.map((item) => {
                const action = reminderAction(item);
                const ActionIcon = action.icon;
                return (
                  <div key={item.id} className="rappi-card p-3.5 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink-900">{item.title}</p>
                        {item.body && <p className="text-[10.5px] font-semibold text-ink-500 mt-0.5">{item.body}</p>}
                        {item.due_at && (
                          <p className="text-[9.5px] font-bold text-amber-700 mt-1">
                            Vence {api.formatDateShort(item.due_at.slice(0, 10))}
                          </p>
                        )}
                      </div>
                      <Badge3D variant={item.kind === 'vaccine' ? 'blue' : item.kind === 'deworming' ? 'green' : 'amber'} className="shrink-0 text-[9px]">
                        {item.kind === 'vaccine'
                          ? 'Vacuna'
                          : item.kind === 'deworming'
                          ? 'Desparasitación'
                          : item.kind === 'prescription'
                          ? 'Medicamento'
                          : 'Cita'}
                      </Badge3D>
                    </div>
                    <Link href={action.href}>
                      <Button3D variant="soft" size="sm" fullWidth icon={<ActionIcon className="w-3.5 h-3.5" />}>
                        {action.label}
                      </Button3D>
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Mascotas */}
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-900">Mis mascotas</h2>
            <button
              type="button"
              onClick={() => setShowAddPet(true)}
              className="text-[10px] font-bold uppercase tracking-wide text-brand-500"
            >
              + Agregar
            </button>
          </div>

          {pets.length === 0 ? (
            <div className="rappi-card text-center py-8 px-4">
              <Dog className="w-10 h-10 mx-auto text-brand-300" />
              <p className="mt-3 font-bold text-ink-800">Todavía no registras una mascota</p>
              <p className="text-xs text-ink-500 font-semibold mt-1">
                Agrega a tu primera mascota para poder agendar servicios.
              </p>
              <div className="mt-4 flex justify-center">
                <Button3D variant="naranja" size="sm" onClick={() => setShowAddPet(true)} icon={<Plus className="w-4 h-4" />}>
                  Registrar mascota
                </Button3D>
              </div>
            </div>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
              {pets.map((pet) => (
                <Link
                  key={pet.id}
                  href={`/client/pets/${pet.id}`}
                  className="shrink-0 w-32 rounded-2xl p-2.5 border border-line bg-white shadow-card text-left hover:border-brand-300 transition-all"
                >
                  <PetImage
                    src={pet.photo_url}
                    alt={pet.name}
                    className="w-full aspect-square rounded-xl mb-2"
                    iconClassName="w-9 h-9 text-ink-300"
                    fallbackClassName="bg-ink-50"
                  />
                  <p className="font-bold text-xs text-ink-900 truncate">{pet.name}</p>
                  <p className="text-[9px] font-bold text-ink-500 truncate">
                    {api.speciesLabel(pet.species)}
                  </p>
                  <p className="mt-1.5 text-[9px] font-bold text-brand-600 flex items-center gap-1">
                    <FileText className="w-3 h-3" /> Carnet e historial
                  </p>
                </Link>
              ))}
              <button
                type="button"
                onClick={() => setShowAddPet(true)}
                className="shrink-0 w-32 rounded-2xl p-3 border border-dashed border-brand-300 bg-brand-50/50 text-brand-600 flex flex-col items-center justify-center gap-2 min-h-[150px]"
              >
                <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm">
                  <Plus className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-bold text-center leading-tight">Agregar mascota</span>
              </button>
            </div>
          )}
        </section>

        {/* Citas activas (si hay más de una) */}
        {activeAppointments.length > 1 && (
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-500" /> Otras citas activas
              </h2>
              <button
                onClick={() => void refreshFeed()}
                className="text-[10px] font-bold uppercase tracking-wide text-brand-500"
              >
                Actualizar
              </button>
            </div>
            {activeAppointments.slice(1).map((appt) => (
              <Link key={appt.id} href={`/client/tracking/${appt.id}`} className="rappi-card p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <PetImage
                      src={appt.pet_photo}
                      alt={appt.pet_name ?? 'Mascota'}
                      className="w-11 h-11 rounded-2xl"
                      iconClassName="w-5 h-5"
                      fallbackClassName="bg-ink-50"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-ink-900 truncate">
                        {appt.pet_name ?? 'Mascota'} · {appt.service_summary ?? 'Servicio'}
                      </p>
                      <p className="text-[11px] font-bold text-ink-500 flex items-center gap-1 mt-0.5">
                        <CalendarPlus className="w-3 h-3" />
                        {api.formatDateLong(appt.scheduled_date)} · {api.formatTime(appt.scheduled_start_time)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[9px] font-bold uppercase px-2.5 py-1 rounded-full border ${
                      APPOINTMENT_STATUS_COLORS[appt.status]
                    }`}
                  >
                    {APPOINTMENT_STATUS_LABELS[appt.status]}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-brand-600 flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5" /> Ver seguimiento
                </p>
              </Link>
            ))}
          </section>
        )}

        {/* Promociones */}
        {promotions.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink-900">Promociones para ti</h2>
              <span className="text-[10px] font-bold uppercase tracking-wide text-brand-500">Ofertas</span>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
              {promotions.map((promo) => (
                <div
                  key={promo.id}
                  className="relative shrink-0 w-[260px] rounded-3xl overflow-hidden bg-ink-900 text-white min-h-[128px] shadow-card"
                >
                  {promo.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={promo.image_url}
                      alt={promo.title}
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-900/90 via-ink-900/30 to-transparent" />
                  <div className="relative z-10 p-4 flex flex-col gap-1 h-full justify-end min-h-[128px]">
                    {promo.discount_percentage ? (
                      <Badge3D variant="rappi" className="w-fit text-[10px] bg-brand-500 text-white border-0">
                        {promo.discount_percentage}% OFF
                      </Badge3D>
                    ) : null}
                    <p className="font-bold text-base leading-tight">{promo.title}</p>
                    <p className="text-[10px] font-semibold text-white/80 line-clamp-2">{promo.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tienda CTA */}
        <Link
          href="/client/shop"
          className="rounded-3xl bg-gradient-to-r from-ink-900 to-ink-800 text-white p-4 flex items-center justify-between shadow-float"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-500 flex items-center justify-center shadow-brand">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-sm">Tienda Paws</p>
              <p className="text-[11px] font-semibold text-white/70">Alimentos, medicamentos y accesorios</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-white/60" />
        </Link>

        <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-ink-400 px-1">
          <Link href="/client/orders" className="inline-flex items-center gap-1 hover:text-brand-600">
            <Package className="w-3.5 h-3.5" /> Mis pedidos
          </Link>
          <Link href="/client/recurring" className="inline-flex items-center gap-1 hover:text-brand-600">
            <CalendarClock className="w-3.5 h-3.5" /> Citas recurrentes
          </Link>
          <Link href="/client/payments" className="inline-flex items-center gap-1 hover:text-brand-600">
            <FileText className="w-3.5 h-3.5" /> Pagos
          </Link>
          <span className="inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> Vet3D
          </span>
        </div>
      </div>
    </PullToRefresh>
  );
}
