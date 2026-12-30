'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Button3D,
  Input3D,
  Badge3D,
} from '@/components/ui/client';
import { BottomSheet } from '@/components/ui/client/BottomSheet';
import { SkeletonCard } from '@/components/ui/client/Skeleton';
import { useToast } from '@/components/ui/client/Toast';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { uploadImage } from '@/lib/storage/uploadImage';
import { createClient } from '@/lib/supabase/client';
import { hapticSuccess } from '@/lib/native/haptics';
import { pickNativePhoto, requestNotificationPermission, currentNotificationPermission, openExternalUrl } from '@/lib/native/device';
import { isNativeApp } from '@/lib/native/platform';
import {
  CustomerOrder,
  PaymentReceipt,
  SavedAddress,
  FamilyMember,
  NotificationPreferences,
  LoyaltySummary,
} from '@/lib/operations/types';
import {
  ArrowLeft,
  UserRound,
  Phone,
  MapPin,
  Bell,
  CreditCard,
  Users,
  Crown,
  LogOut,
  Camera,
  Plus,
  Trash2,
  Star,
  Home,
  Building2,
  Briefcase,
  Bookmark,
  CheckCircle2,
  Loader2,
  Package,
  Receipt,
  AlertCircle,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

type Tab = 'perfil' | 'direcciones' | 'avisos' | 'pagos' | 'familia';

const ADDRESS_ICON_OPTIONS: { id: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Casa', icon: Home },
  { id: 'work', label: 'Trabajo', icon: Briefcase },
  { id: 'branch', label: 'Sucursal', icon: Building2 },
  { id: 'other', label: 'Otra', icon: Bookmark },
];

function addressIcon(icon: string) {
  return ADDRESS_ICON_OPTIONS.find((o) => o.id === icon)?.icon ?? Bookmark;
}

export default function ClientProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const { profile, refreshProfile } = useOperations() as unknown as {
    profile: {
      id: string;
      full_name: string;
      email: string;
      phone: string | null;
      address: string | null;
      avatar_url: string | null;
      lat?: number | null;
      lng?: number | null;
    } | null;
    refreshProfile?: () => Promise<void>;
  };

  const [tab, setTab] = useState<Tab>('perfil');
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addressOpen, setAddressOpen] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Casa');
  const [addrIcon, setAddrIcon] = useState('home');
  const [addrText, setAddrText] = useState('');
  const [addrNotes, setAddrNotes] = useState('');
  const [addrSaving, setAddrSaving] = useState(false);

  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>('unknown');
  const [prefsSaving, setPrefsSaving] = useState(false);

  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [joiningPrime, setJoiningPrime] = useState(false);

  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);

  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [familyEmail, setFamilyEmail] = useState('');
  const [familySaving, setFamilySaving] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [addrs, p, loy, rec, ord, fam] = await Promise.all([
        api.fetchSavedAddresses().catch(() => [] as SavedAddress[]),
        api.fetchNotificationPreferences().catch(() => null),
        api.fetchMyLoyalty().catch(() => null),
        api.fetchPaymentReceipts().catch(() => [] as PaymentReceipt[]),
        api.fetchMyOrders().catch(() => [] as CustomerOrder[]),
        api.fetchFamilyMembers().catch(() => [] as FamilyMember[]),
      ]);
      setAddresses(addrs);
      setPrefs(p);
      setLoyalty(loy);
      setReceipts(rec);
      setOrders(ord);
      setFamily(fam);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    void currentNotificationPermission()
      .then((perm) => setNotifPerm(String(perm)))
      .catch(() => undefined);
  }, [loadAll]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setPhone(profile.phone ?? '');
    }
  }, [profile]);

  const initials = useMemo(
    () =>
      (fullName || profile?.full_name || 'Cliente')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join(''),
    [fullName, profile?.full_name]
  );

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      toast.error('Escribe tu nombre');
      return;
    }
    setSavingProfile(true);
    try {
      await api.updateMyClientProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || null,
      });
      if (refreshProfile) await refreshProfile();
      await hapticSuccess();
      toast.success('Perfil actualizado');
      router.refresh();
    } catch (err) {
      toast.error('No se pudo guardar', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarFile = async (file: File | null) => {
    if (!file || !profile) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadImage({ file, userId: profile.id, kind: 'cliente' });
      await api.updateMyClientProfile({ avatar_url: url });
      if (refreshProfile) await refreshProfile();
      await hapticSuccess();
      toast.success('Foto actualizada');
      router.refresh();
    } catch (err) {
      toast.error('No se pudo subir la foto', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePickAvatar = async () => {
    if (isNativeApp()) {
      const file = await pickNativePhoto();
      if (file) await handleAvatarFile(file);
    } else {
      fileRef.current?.click();
    }
  };

  const handleAddAddress = async () => {
    if (!addrText.trim()) {
      toast.error('Escribe la dirección');
      return;
    }
    setAddrSaving(true);
    try {
      const created = await api.createSavedAddress({
        label: addrLabel.trim() || 'Dirección',
        icon: addrIcon,
        address: addrText.trim(),
        notes: addrNotes.trim() || null,
      });
      setAddresses((prev) => [...prev, created]);
      setAddressOpen(false);
      setAddrText('');
      setAddrNotes('');
      await hapticSuccess();
      toast.success('Dirección guardada', created.label);
    } catch (err) {
      toast.error('No se pudo guardar', err instanceof Error ? err.message : undefined);
    } finally {
      setAddrSaving(false);
    }
  };

  const handleSetDefault = async (addr: SavedAddress) => {
    try {
      await api.setDefaultSavedAddress(addr.id);
      setAddresses((prev) => prev.map((a) => ({ ...a, is_default: a.id === addr.id })));
      toast.info('Dirección predeterminada actualizada');
    } catch (err) {
      toast.error('No se pudo actualizar', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteAddress = async (addr: SavedAddress) => {
    if (!window.confirm(`¿Eliminar “${addr.label}”?`)) return;
    try {
      await api.deleteSavedAddress(addr.id);
      setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
      toast.info('Dirección eliminada');
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof Error ? err.message : undefined);
    }
  };

  const togglePref = async (key: keyof Omit<NotificationPreferences, 'user_id'>) => {
    if (!prefs || prefsSaving) return;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setPrefsSaving(true);
    try {
      const saved = await api.saveNotificationPreferences({ [key]: next[key] });
      setPrefs(saved);
    } catch (err) {
      setPrefs(prefs);
      toast.error('No se pudo guardar la preferencia', err instanceof Error ? err.message : undefined);
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleRequestNotifications = async () => {
    try {
      const perm = await requestNotificationPermission();
      setNotifPerm(String(perm));
      if (String(perm) === 'granted') {
        toast.success('Notificaciones activadas');
      } else {
        toast.info('Permiso no concedido', 'Puedes activarlas en los ajustes de tu dispositivo.');
      }
    } catch {
      toast.error('No disponible en este dispositivo');
    }
  };

  const handleJoinPrime = async () => {
    if (joiningPrime) return;
    setJoiningPrime(true);
    try {
      await api.activateMembership();
      const loy = await api.fetchMyLoyalty();
      setLoyalty(loy);
      const rec = await api.fetchPaymentReceipts();
      setReceipts(rec);
      await hapticSuccess();
      toast.success('¡Bienvenido a Vet3D Prime!', 'Disfruta tus beneficios durante 12 meses.');
    } catch (err) {
      toast.error('No se pudo activar', err instanceof Error ? err.message : undefined);
    } finally {
      setJoiningPrime(false);
    }
  };

  const handleAddFamily = async () => {
    if (!familyEmail.trim()) {
      toast.error('Escribe el correo del familiar');
      return;
    }
    setFamilySaving(true);
    try {
      const member = await api.addFamilyMember(familyEmail.trim());
      setFamily((prev) => [...prev, member]);
      setFamilyEmail('');
      await hapticSuccess();
      toast.success('Familiar agregado');
    } catch (err) {
      toast.error('No se pudo agregar', err instanceof Error ? err.message : undefined);
    } finally {
      setFamilySaving(false);
    }
  };

  const handleRemoveFamily = async (member: FamilyMember) => {
    try {
      await api.removeFamilyMember(member.id);
      setFamily((prev) => prev.filter((m) => m.id !== member.id));
      toast.info('Familiar eliminado');
    } catch (err) {
      toast.error('No se pudo eliminar', err instanceof Error ? err.message : undefined);
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('¿Cerrar sesión?')) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'perfil', label: 'Perfil', icon: UserRound },
    { id: 'direcciones', label: 'Direcciones', icon: MapPin },
    { id: 'avisos', label: 'Avisos', icon: Bell },
    { id: 'pagos', label: 'Pagos', icon: CreditCard },
    { id: 'familia', label: 'Familia', icon: Users },
  ];

  return (
    <PullToRefresh onRefresh={loadAll}>
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/client/pets"
            className="w-10 h-10 rounded-full bg-white border border-line shadow-card flex items-center justify-center text-ink-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Mi cuenta</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight">Perfil</h1>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[11px] font-black transition ${
                  active
                    ? 'bg-brand-500 border-brand-500 text-white shadow-brand'
                    : 'bg-white border-line text-ink-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'perfil' && (
          <>
            <div className="rappi-card p-4 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="relative shrink-0">
                  {profile?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.avatar_url}
                      alt={fullName || 'Cliente'}
                      className="w-20 h-20 rounded-3xl object-cover border border-line"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-3xl bg-brand-500 text-white flex items-center justify-center text-xl font-black shadow-brand">
                      {initials}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void handlePickAvatar()}
                    disabled={uploadingAvatar}
                    className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-ink-900 text-white border-2 border-white flex items-center justify-center shadow"
                    title="Cambiar foto"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      e.target.value = '';
                      void handleAvatarFile(file);
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-black text-ink-900 truncate">{fullName || 'Cliente'}</p>
                  <p className="text-[11px] font-bold text-ink-500 truncate">{profile?.email}</p>
                  {loyalty && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <Badge3D variant="amber" className="text-[9px]">
                        <Star className="w-2.5 h-2.5" /> {loyalty.points} pts
                      </Badge3D>
                      <Badge3D variant="slate" className="text-[9px] capitalize">
                        Nivel {loyalty.tier}
                      </Badge3D>
                      {loyalty.is_prime && (
                        <Badge3D variant="green" className="text-[9px]">
                          <Crown className="w-2.5 h-2.5" /> Prime
                        </Badge3D>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <Input3D
                  label="Nombre completo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  icon={<UserRound className="w-4 h-4" />}
                />
                <Input3D
                  label="Teléfono"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. 55 1234 5678"
                  icon={<Phone className="w-4 h-4" />}
                />
                <Button3D
                  variant="naranja"
                  size="md"
                  fullWidth
                  disabled={savingProfile}
                  onClick={() => void handleSaveProfile()}
                  icon={savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                >
                  {savingProfile ? 'Guardando...' : 'Guardar cambios'}
                </Button3D>
              </div>
            </div>

            {/* Accesos rápidos */}
            <div className="grid grid-cols-2 gap-2.5">
              <Link href="/client/orders" className="rappi-card p-3.5 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-black text-ink-800">Mis pedidos</span>
              </Link>
              <Link href="/client/recurring" className="rappi-card p-3.5 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-mint-50 text-mint-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-black text-ink-800">Recurrentes</span>
              </Link>
              <Link href="/client/urgent" className="rappi-card p-3.5 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-black text-ink-800">Urgencias</span>
              </Link>
              <Link href="/client/payments" className="rappi-card p-3.5 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Receipt className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-black text-ink-800">Pagos</span>
              </Link>
            </div>

            {/* Membresía */}
            <div className="rappi-card p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-ink-900 text-amber-400 flex items-center justify-center">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-ink-900">Vet3D Prime</p>
                    <p className="text-[10px] font-semibold text-ink-500">
                      Beneficios y puntos por cada servicio.
                    </p>
                  </div>
                </div>
                {loyalty?.is_prime && <Badge3D variant="green" className="text-[9px]">Activa</Badge3D>}
              </div>
              {loyalty && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-ink-50 rounded-2xl p-3">
                    <p className="text-[9px] font-black uppercase tracking-wider text-ink-400">Puntos</p>
                    <p className="text-lg font-black text-ink-900">{loyalty.points}</p>
                  </div>
                  <div className="bg-ink-50 rounded-2xl p-3">
                    <p className="text-[9px] font-black uppercase tracking-wider text-ink-400">Nivel</p>
                    <p className="text-lg font-black text-ink-900 capitalize">{loyalty.tier}</p>
                  </div>
                </div>
              )}
              {!loyalty?.is_prime && (
                <Button3D
                  variant="dark"
                  size="sm"
                  fullWidth
                  disabled={joiningPrime}
                  onClick={() => void handleJoinPrime()}
                  icon={joiningPrime ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crown className="w-4 h-4 text-amber-400" />}
                >
                  {joiningPrime ? 'Activando...' : 'Hazte Prime · $499 / año'}
                </Button3D>
              )}
              {loyalty?.membership_active_until && (
                <p className="text-[10px] font-bold text-ink-500 text-center">
                  Vigente hasta {api.formatDateShort(loyalty.membership_active_until)}
                </p>
              )}
            </div>

            <Button3D
              variant="outline"
              size="md"
              fullWidth
              onClick={() => void handleLogout()}
              icon={<LogOut className="w-4 h-4" />}
              className="text-rose-600 border-rose-200"
            >
              Cerrar sesión
            </Button3D>
          </>
        )}

        {tab === 'direcciones' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-black text-ink-700">Direcciones guardadas</p>
              <Button3D
                variant="soft"
                size="sm"
                onClick={() => setAddressOpen(true)}
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                Agregar
              </Button3D>
            </div>
            {addresses.length === 0 ? (
              <div className="rappi-card p-8 text-center border-dashed">
                <MapPin className="w-9 h-9 mx-auto text-ink-300" />
                <p className="text-xs font-black text-ink-700 mt-2">Aún no tienes direcciones guardadas</p>
                <p className="text-[10px] font-semibold text-ink-500 mt-0.5">
                  Guarda Casa, Trabajo o Sucursal para agendar más rápido.
                </p>
              </div>
            ) : (
              addresses.map((addr) => {
                const Icon = addressIcon(addr.icon);
                return (
                  <div key={addr.id} className="rappi-card p-4 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-xs font-black text-ink-900">{addr.label}</p>
                        {addr.is_default && (
                          <span className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-full bg-brand-500 text-white">
                            Predeterminada
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] font-semibold text-ink-500 mt-0.5">{addr.address}</p>
                      {addr.notes && (
                        <p className="text-[9.5px] font-semibold text-ink-400 mt-0.5">{addr.notes}</p>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5 shrink-0">
                      {!addr.is_default && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefault(addr)}
                          className="h-8 px-2.5 rounded-xl bg-white border border-line text-[9px] font-black text-ink-600"
                        >
                          Predeterminar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteAddress(addr)}
                        className="h-8 rounded-xl bg-white border border-line text-rose-500 flex items-center justify-center"
                        title="Eliminar dirección"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}

            <BottomSheet
              open={addressOpen}
              onClose={() => setAddressOpen(false)}
              title="Nueva dirección"
              subtitle="Casa, Trabajo o Sucursal"
              footer={
                <Button3D
                  variant="naranja"
                  size="md"
                  fullWidth
                  disabled={addrSaving || !addrText.trim()}
                  onClick={() => void handleAddAddress()}
                  icon={addrSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                >
                  {addrSaving ? 'Guardando...' : 'Guardar dirección'}
                </Button3D>
              }
            >
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-4 gap-2">
                  {ADDRESS_ICON_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = addrIcon === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setAddrIcon(opt.id);
                          if (addrLabel === 'Casa' || addrLabel === 'Trabajo' || addrLabel === 'Sucursal' || addrLabel === 'Otra') {
                            setAddrLabel(opt.label);
                          }
                        }}
                        className={`p-2.5 rounded-2xl border-2 flex flex-col items-center gap-1 text-[9.5px] font-black transition ${
                          active ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white border-line text-ink-500'
                        }`}
                      >
                        <Icon className="w-4 h-4" /> {opt.label}
                      </button>
                    );
                  })}
                </div>
                <Input3D
                  label="Nombre de la dirección"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Casa"
                />
                <Input3D
                  label="Dirección"
                  value={addrText}
                  onChange={(e) => setAddrText(e.target.value)}
                  placeholder="Calle, número, colonia, ciudad..."
                  icon={<MapPin className="w-4 h-4" />}
                />
                <Input3D
                  label="Referencias (opcional)"
                  value={addrNotes}
                  onChange={(e) => setAddrNotes(e.target.value)}
                  placeholder="Portón blanco, timbre 2..."
                />
              </div>
            </BottomSheet>
          </div>
        )}

        {tab === 'avisos' && (
          <div className="flex flex-col gap-3">
            <div className="rappi-card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black text-ink-900">Notificaciones del dispositivo</p>
                  <p className="text-[10px] font-semibold text-ink-500">
                    Recibe avisos de citas, pedidos y recordatorios.
                  </p>
                </div>
                <Badge3D
                  variant={notifPerm === 'granted' ? 'green' : 'amber'}
                  className="text-[9px]"
                >
                  {notifPerm === 'granted' ? 'Activas' : 'Inactivas'}
                </Badge3D>
              </div>
              {notifPerm !== 'granted' && (
                <Button3D
                  variant="naranja"
                  size="sm"
                  fullWidth
                  onClick={() => void handleRequestNotifications()}
                  icon={<Bell className="w-4 h-4" />}
                >
                  Permitir notificaciones
                </Button3D>
              )}
              {isNativeApp() && (
                <button
                  type="button"
                  onClick={() => void openExternalUrl('app-settings:')}
                  className="text-[10px] font-black text-brand-600 underline text-left"
                >
                  Abrir ajustes del dispositivo
                </button>
              )}
            </div>

            {prefs && (
              <div className="rappi-card p-4 flex flex-col divide-y divide-line">
                {(
                  [
                    { key: 'push_enabled', label: 'Notificaciones push', desc: 'Avisos en tiempo real de tu cuenta' },
                    { key: 'reminders_enabled', label: 'Recordatorios', desc: 'Vacunas, desparasitación y medicamentos' },
                    { key: 'orders_enabled', label: 'Pedidos de tienda', desc: 'Estado de tus compras y entregas' },
                    { key: 'promotions_enabled', label: 'Promociones', desc: 'Ofertas y novedades de Vet3D' },
                  ] as const
                ).map((row) => (
                  <button
                    key={row.key}
                    type="button"
                    disabled={prefsSaving}
                    onClick={() => void togglePref(row.key)}
                    className="flex items-center justify-between gap-3 py-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-black text-ink-900">{row.label}</p>
                      <p className="text-[10px] font-semibold text-ink-500">{row.desc}</p>
                    </div>
                    <span
                      className={`relative w-11 h-6 rounded-full transition shrink-0 ${
                        prefs[row.key] ? 'bg-brand-500' : 'bg-ink-200'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                          prefs[row.key] ? 'left-[1.4rem]' : 'left-0.5'
                        }`}
                      />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'pagos' && (
          <div className="flex flex-col gap-3">
            <div className="rappi-card p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-mint-50 text-mint-600 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black text-ink-900">Comprobantes de pago</p>
                  <p className="text-[10px] font-semibold text-ink-500">
                    {receipts.length} pago(s) registrado(s)
                  </p>
                </div>
              </div>
              <Link href="/client/payments" className="text-[10px] font-black text-brand-600 inline-flex items-center gap-1">
                Ver todos <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {receipts.length === 0 ? (
              <div className="rappi-card p-8 text-center border-dashed">
                <Receipt className="w-9 h-9 mx-auto text-ink-300" />
                <p className="text-xs font-black text-ink-700 mt-2">Aún no tienes pagos en línea</p>
                <p className="text-[10px] font-semibold text-ink-500 mt-0.5">
                  Cuando pagues una cita, pedido o membresía verás tu comprobante aquí.
                </p>
              </div>
            ) : (
              receipts.slice(0, 5).map((r) => (
                <div key={r.id} className="rappi-card p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-black text-ink-900 truncate">{r.concept}</p>
                    <p className="text-[10px] font-bold text-ink-500">
                      {api.formatDateTime(r.paid_at)} · {r.reference}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-black text-ink-900">{api.formatMoney(r.amount)}</p>
                    <Badge3D variant={r.status === 'paid' ? 'green' : 'slate'} className="text-[8.5px]">
                      {r.status === 'paid' ? 'Pagado' : r.status === 'refunded' ? 'Reembolsado' : r.status}
                    </Badge3D>
                  </div>
                </div>
              ))
            )}
            {orders.length > 0 && (
              <Link href="/client/orders" className="rappi-card p-3.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-ink-800 flex items-center gap-2">
                  <Package className="w-4 h-4 text-brand-500" /> Historial de pedidos ({orders.length})
                </span>
                <ChevronRight className="w-4 h-4 text-ink-400" />
              </Link>
            )}
          </div>
        )}

        {tab === 'familia' && (
          <div className="flex flex-col gap-3">
            <div className="rappi-card p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-black text-ink-900">Modo familia</p>
                  <p className="text-[10px] font-semibold text-ink-500">
                    Comparte el cuidado de tus mascotas con personas de confianza.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Input3D
                  placeholder="correo@ejemplo.com"
                  type="email"
                  value={familyEmail}
                  onChange={(e) => setFamilyEmail(e.target.value)}
                  className="flex-1"
                />
                <Button3D
                  variant="naranja"
                  size="md"
                  disabled={familySaving || !familyEmail.trim()}
                  onClick={() => void handleAddFamily()}
                  icon={familySaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                >
                  Agregar
                </Button3D>
              </div>
              <p className="text-[9.5px] font-semibold text-ink-400 flex items-start gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                Esa persona debe tener una cuenta Vet3D con ese correo. Podrá ver y agendar servicios para tus mascotas.
              </p>
            </div>

            {family.length === 0 ? (
              <div className="rappi-card p-8 text-center border-dashed">
                <Users className="w-9 h-9 mx-auto text-ink-300" />
                <p className="text-xs font-black text-ink-700 mt-2">Aún no has agregado familiares</p>
              </div>
            ) : (
              family.map((member) => (
                <div key={member.id} className="rappi-card p-4 flex items-center gap-3">
                  {member.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={member.avatar_url} alt={member.full_name} className="w-11 h-11 rounded-2xl object-cover" />
                  ) : (
                    <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                      <UserRound className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-ink-900 truncate">{member.full_name}</p>
                    <p className="text-[10px] font-bold text-ink-500 truncate">{member.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemoveFamily(member)}
                    className="w-9 h-9 rounded-xl bg-white border border-line text-rose-500 flex items-center justify-center shrink-0"
                    title="Quitar familiar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}
