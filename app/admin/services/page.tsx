'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { calculateHomeVisit, HOME_VISIT_TAX_RATE, roundMoney } from '@/lib/operations/homeVisit';
import {
  SERVICE_CATEGORY_LABELS,
  SERVICE_CATEGORY_OPTIONS,
  SERVICE_ICON_OPTIONS,
  SERVICE_ROLE_OPTIONS,
  type Branch,
  type ServiceCatalogItem,
  type ServiceCatalogInput,
} from '@/lib/operations/types';
import {
  Plus,
  Pencil,
  Trash2,
  Power,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Tag,
  Clock,
  DollarSign,
  Home,
  Save,
  X,
  ClipboardList,
  MapPin,
  Palette,
  Route,
} from 'lucide-react';

const EMPTY_FORM: ServiceCatalogInput = {
  title: '',
  description: '',
  category: 'consultation',
  duration_minutes: 30,
  required_role: 'vet',
  base_price: 0,
  has_tax: true,
  tax_rate: 16,
  is_active: true,
  icon: '🩺',
};

interface RateDraft {
  mode: 'fixed' | 'distance';
  fee: string;
  perKm: string;
  kmIncluded: string;
  cap: string;
}

function rateDraftFromBranch(branch: Branch): RateDraft {
  return {
    mode: branch.home_visit_mode === 'distance' ? 'distance' : 'fixed',
    fee: String(Number(branch.home_visit_fee ?? 0)),
    perKm: String(Number(branch.home_visit_per_km ?? 0)),
    kmIncluded: String(Number(branch.home_visit_km_included ?? 5)),
    cap: String(Number(branch.home_visit_cap ?? 0)),
  };
}

export default function AdminServicesPage() {
  const { branches, refreshCatalog } = useOperations();
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ServiceCatalogItem | null>(null);
  const [form, setForm] = useState<ServiceCatalogInput>(EMPTY_FORM);

  const [rateDrafts, setRateDrafts] = useState<Record<string, RateDraft>>({});
  const [savingRateBranchId, setSavingRateBranchId] = useState<string | null>(null);

  const loadServices = useCallback(async () => {
    try {
      const data = await api.fetchAllServices();
      setServices(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los servicios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  useEffect(() => {
    setRateDrafts((prev) => {
      const next: Record<string, RateDraft> = {};
      for (const branch of branches) {
        next[branch.id] = prev[branch.id] ?? rateDraftFromBranch(branch);
      }
      return next;
    });
  }, [branches]);

  const grouped = useMemo(() => {
    const active = services.filter((s) => s.is_active).length;
    return { active, inactive: services.length - active };
  }, [services]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEdit = (service: ServiceCatalogItem) => {
    setEditing(service);
    setForm({
      title: service.title,
      description: service.description ?? '',
      category: service.category,
      duration_minutes: Number(service.duration_minutes) || 30,
      required_role: service.required_role || 'vet',
      base_price: Number(service.base_price) || 0,
      has_tax: service.has_tax,
      tax_rate: Number(service.tax_rate) || 0,
      is_active: service.is_active,
      icon: service.icon ?? '',
    });
    setShowForm(true);
    setError(null);
    setSuccess(null);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.title.trim()) {
      setError('Escribe el nombre del servicio.');
      return;
    }
    if (!Number.isFinite(Number(form.base_price)) || Number(form.base_price) < 0) {
      setError('El precio debe ser un número mayor o igual a 0.');
      return;
    }
    if (!Number.isFinite(Number(form.duration_minutes)) || Number(form.duration_minutes) < 5) {
      setError('La duración debe ser de al menos 5 minutos.');
      return;
    }
    if (!Number.isFinite(Number(form.tax_rate)) || Number(form.tax_rate) < 0 || Number(form.tax_rate) > 100) {
      setError('El IVA debe estar entre 0 y 100%.');
      return;
    }

    setSaving(true);
    try {
      const payload: ServiceCatalogInput = {
        ...form,
        title: form.title.trim(),
        description: form.description?.trim() || null,
        base_price: Number(form.base_price),
        duration_minutes: Math.round(Number(form.duration_minutes)),
        tax_rate: Number(form.tax_rate),
        icon: form.icon?.trim() || null,
      };
      if (editing) {
        await api.updateService(editing.id, payload);
        setSuccess(`Servicio "${payload.title}" actualizado.`);
      } else {
        await api.createService(payload);
        setSuccess(`Servicio "${payload.title}" creado y disponible para los clientes.`);
      }
      closeForm();
      await Promise.all([loadServices(), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el servicio.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (service: ServiceCatalogItem) => {
    setBusyId(service.id);
    setError(null);
    setSuccess(null);
    try {
      await api.updateServiceActive(service.id, !service.is_active);
      setSuccess(
        !service.is_active
          ? `Servicio "${service.title}" activado.`
          : `Servicio "${service.title}" desactivado (ya no aparece al agendar).`
      );
      await Promise.all([loadServices(), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el servicio.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (service: ServiceCatalogItem) => {
    if (
      !window.confirm(
        `¿Eliminar definitivamente "${service.title}"? Las citas ya registradas conservarán el nombre y precio del servicio. Si solo quieres ocultarlo, usa "Desactivar".`
      )
    ) {
      return;
    }
    setBusyId(service.id);
    setError(null);
    setSuccess(null);
    try {
      await api.deleteService(service.id);
      setSuccess(`Servicio "${service.title}" eliminado.`);
      await Promise.all([loadServices(), refreshCatalog()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el servicio.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRates = async (branch: Branch) => {
    const draft = rateDrafts[branch.id] ?? rateDraftFromBranch(branch);
    const fee = Number(draft.fee);
    const perKm = draft.mode === 'distance' ? Number(draft.perKm) : 0;
    const kmIncluded = draft.mode === 'distance' ? Number(draft.kmIncluded) : 5;
    const cap = draft.mode === 'distance' ? Number(draft.cap) : 0;
    if (!Number.isFinite(fee) || fee < 0) {
      setError('El precio base debe ser un número mayor o igual a 0.');
      return;
    }
    if (
      draft.mode === 'distance' &&
      (!Number.isFinite(perKm) || perKm < 0 || !Number.isFinite(kmIncluded) || kmIncluded < 0 || !Number.isFinite(cap) || cap < 0)
    ) {
      setError('Los campos de tarifa por distancia deben ser números mayores o iguales a 0.');
      return;
    }
    setSavingRateBranchId(branch.id);
    setError(null);
    setSuccess(null);
    try {
      await api.updateBranchHomeVisitRates(branch.id, {
        homeVisitMode: draft.mode,
        homeVisitFee: fee,
        homeVisitPerKm: perKm,
        homeVisitKmIncluded: kmIncluded,
        homeVisitCap: cap,
      });
      setSuccess(`Tarifas de visita a domicilio guardadas para ${branch.name}.`);
      await refreshCatalog();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar las tarifas de domicilio.');
    } finally {
      setSavingRateBranchId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Catálogo de la clínica</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardList className="w-7 h-7 text-pawsBlue-600" /> Servicios y precios
          </h1>
          <p className="text-slate-500 font-bold text-xs mt-1">
            Define los servicios que ofreces, sus precios y el cargo por visita a domicilio. Nada viene precargado:
            lo que configures aquí es lo que verán los clientes.
          </p>
        </div>
        <div className="flex gap-2">
          <Button3D
            variant="outline"
            size="sm"
            onClick={() => {
              void loadServices();
              void refreshCatalog();
            }}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Actualizar
          </Button3D>
          <Button3D variant="blue" size="sm" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
            Nuevo servicio
          </Button3D>
        </div>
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

      {showForm && (
        <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 p-5 sm:p-6 rounded-[28px]">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">
                {editing ? 'Editar servicio' : 'Nuevo servicio'}
              </p>
              <h2 className="text-lg font-black text-slate-900">
                {editing ? editing.title : 'Captura los datos del servicio'}
              </h2>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                El precio base y la duración se usan para cotizar y calcular horarios disponibles.
              </p>
            </div>
            <button
              type="button"
              onClick={closeForm}
              className="w-9 h-9 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center hover:bg-slate-200"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Input3D
                label="Nombre del servicio"
                icon={<Tag className="w-4 h-4 text-slate-400" />}
                placeholder="Ej. Consulta general"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">
                Descripción (opcional)
              </label>
              <textarea
                value={form.description ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={2}
                placeholder="Ej. Revisión general, diagnóstico y plan de tratamiento."
                className="mt-1.5 w-full rounded-2xl bg-[#F6F6F8] border border-slate-200/80 p-3 text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-black focus:ring-4 focus:ring-black/5 resize-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">
                Categoría
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1.5 w-full py-3.5 px-4 rounded-2xl bg-[#F6F6F8] text-slate-950 font-bold text-sm border border-slate-200/80 outline-none focus:bg-white focus:border-black"
              >
                {SERVICE_CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase">
                Personal que lo atiende
              </label>
              <select
                value={form.required_role}
                onChange={(e) => setForm((f) => ({ ...f, required_role: e.target.value }))}
                className="mt-1.5 w-full py-3.5 px-4 rounded-2xl bg-[#F6F6F8] text-slate-950 font-bold text-sm border border-slate-200/80 outline-none focus:bg-white focus:border-black"
              >
                {SERVICE_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <Input3D
              label="Precio base (MXN)"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              icon={<DollarSign className="w-4 h-4 text-slate-400" />}
              placeholder="0.00"
              value={String(form.base_price)}
              onChange={(e) => setForm((f) => ({ ...f, base_price: Number(e.target.value) }))}
              required
            />

            <Input3D
              label="Duración (minutos)"
              type="number"
              min={5}
              max={480}
              step={5}
              icon={<Clock className="w-4 h-4 text-slate-400" />}
              value={String(form.duration_minutes)}
              onChange={(e) => setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))}
              required
            />

            <div className="md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-black text-slate-400 tracking-wider uppercase flex items-center gap-1">
                  <Palette className="w-4 h-4" /> Icono del servicio
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400">Seleccionado:</span>
                  <span className="w-9 h-9 rounded-xl bg-pawsBlue-50 border-2 border-pawsBlue-200 flex items-center justify-center text-lg">
                    {form.icon || '🐾'}
                  </span>
                  <input
                    type="text"
                    value={form.icon ?? ''}
                    onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                    maxLength={8}
                    placeholder="Otro"
                    aria-label="Otro icono personalizado"
                    className="w-16 rounded-xl bg-[#F6F6F8] border border-slate-200/80 py-2 px-2 text-center text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-black"
                  />
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2 bg-[#F6F6F8] border border-slate-200/80 rounded-2xl p-3">
                {SERVICE_ICON_OPTIONS.map((option) => {
                  const selected = form.icon === option.emoji;
                  return (
                    <button
                      key={option.emoji}
                      type="button"
                      title={option.label}
                      aria-label={option.label}
                      aria-pressed={selected}
                      onClick={() => setForm((f) => ({ ...f, icon: option.emoji }))}
                      className={`py-2 px-2 rounded-2xl flex items-center gap-1.5 border-2 transition-all ${
                        selected
                          ? 'bg-black border-black text-white shadow-md'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-pawsBlue-300 hover:bg-pawsBlue-50'
                      }`}
                    >
                      <span className="text-lg leading-none shrink-0">{option.emoji}</span>
                      <span className="text-[10px] font-black truncate">{option.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] font-semibold text-slate-400 mt-1.5">
                Toca un icono de la lista para elegirlo; el recuadro de arriba muestra el icono seleccionado.
              </p>
            </div>

            <div className="flex items-end gap-3">
              <label className="flex items-center gap-2 bg-[#F6F6F8] rounded-2xl px-4 py-3.5 border border-slate-200/80 text-xs font-black text-slate-700 cursor-pointer flex-1">
                <input
                  type="checkbox"
                  checked={form.has_tax}
                  onChange={(e) => setForm((f) => ({ ...f, has_tax: e.target.checked }))}
                  className="w-4 h-4 accent-black rounded"
                />
                Aplicar IVA
              </label>
              <div className="w-28">
                <Input3D
                  label="IVA %"
                  type="number"
                  min={0}
                  max={100}
                  step="1"
                  value={String(form.tax_rate)}
                  onChange={(e) => setForm((f) => ({ ...f, tax_rate: Number(e.target.value) }))}
                  disabled={!form.has_tax}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 bg-[#F6F6F8] rounded-2xl px-4 py-3.5 border border-slate-200/80 text-xs font-black text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                className="w-4 h-4 accent-black rounded"
              />
              Servicio activo (visible para agendar)
            </label>

            <div className="md:col-span-2 flex flex-wrap justify-end gap-2 pt-2">
              <Button3D variant="outline" size="sm" type="button" onClick={closeForm} disabled={saving}>
                Cancelar
              </Button3D>
              <Button3D
                variant="blue"
                size="sm"
                type="submit"
                disabled={saving}
                icon={saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              >
                {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear servicio'}
              </Button3D>
            </div>
          </form>
        </Card3D>
      )}

      {/* Catálogo */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-black text-slate-900">Catálogo de servicios</h2>
          {!loading && (
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {grouped.active} activo(s) · {grouped.inactive} inactivo(s)
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 flex items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs font-black uppercase">Cargando servicios...</span>
          </div>
        ) : services.length === 0 ? (
          <Card3D interactive={false} className="bg-white border-2 border-dashed border-pawsBlue-200 text-center py-10 px-4">
            <ClipboardList className="w-10 h-10 mx-auto text-pawsBlue-300" />
            <p className="mt-3 font-black text-slate-800">Aún no hay servicios en el catálogo</p>
            <p className="text-xs font-semibold text-slate-500 mt-1 max-w-md mx-auto">
              Los clientes no podrán agendar hasta que agregues al menos un servicio activo con su precio.
            </p>
            <div className="mt-4">
              <Button3D variant="blue" size="sm" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
                Agregar primer servicio
              </Button3D>
            </div>
          </Card3D>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {services.map((service) => (
              <Card3D
                key={service.id}
                interactive={false}
                className={`bg-white border-2 p-4 rounded-3xl flex flex-col gap-3 ${
                  service.is_active ? 'border-slate-100' : 'border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-slate-50 flex items-center justify-center text-xl shrink-0">
                    {service.icon || '🐾'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-black text-sm text-slate-900">{service.title}</p>
                      <Badge3D variant={service.is_active ? 'green' : 'slate'} className="text-[9px]">
                        {service.is_active ? 'Activo' : 'Inactivo'}
                      </Badge3D>
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500 mt-0.5">
                      {SERVICE_CATEGORY_LABELS[service.category] ?? service.category}
                    </p>
                    {service.description && (
                      <p className="text-[11px] font-semibold text-slate-500 mt-1">{service.description}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-bold">
                  <div className="bg-slate-50 rounded-xl p-2">
                    <p className="text-slate-400 uppercase tracking-wider">Precio</p>
                    <p className="text-slate-900 font-black text-xs mt-0.5">{api.formatMoney(service.base_price)}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2">
                    <p className="text-slate-400 uppercase tracking-wider">Duración</p>
                    <p className="text-slate-900 font-black text-xs mt-0.5">{service.duration_minutes} min</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2">
                    <p className="text-slate-400 uppercase tracking-wider">IVA</p>
                    <p className="text-slate-900 font-black text-xs mt-0.5">
                      {service.has_tax ? `${Number(service.tax_rate)}%` : 'No aplica'}
                    </p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-2">
                    <p className="text-slate-400 uppercase tracking-wider">Atiende</p>
                    <p className="text-slate-900 font-black text-xs mt-0.5">{api.roleLabel(service.required_role)}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button3D
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => openEdit(service)}
                    disabled={busyId === service.id}
                    icon={<Pencil className="w-3.5 h-3.5" />}
                  >
                    Editar
                  </Button3D>
                  <Button3D
                    variant={service.is_active ? 'amber' : 'green'}
                    size="sm"
                    className="flex-1"
                    onClick={() => void handleToggleActive(service)}
                    disabled={busyId === service.id}
                    icon={
                      busyId === service.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Power className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {service.is_active ? 'Desactivar' : 'Activar'}
                  </Button3D>
                  <Button3D
                    variant="rose"
                    size="sm"
                    onClick={() => void handleDelete(service)}
                    disabled={busyId === service.id}
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Eliminar
                  </Button3D>
                </div>
              </Card3D>
            ))}
          </div>
        )}
      </section>

      {/* Tarifas de visita a domicilio */}
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Home className="w-5 h-5 text-pawsBlue-500" /> Tarifas de visita a domicilio
          </h2>
          <p className="text-[11px] font-semibold text-slate-500 mt-1">
            Elige por sucursal entre <span className="font-black text-slate-700">precio fijo</span> o{' '}
            <span className="font-black text-slate-700">por distancia (modelo tipo Boxee)</span>. En modo distancia:
            precio base o “banderazo” con kilómetros incluidos + precio por cada kilómetro extra (los km extra se
            cobran de uno en uno, redondeando hacia arriba) y tope máximo opcional. La distancia es la{' '}
            <span className="font-black text-slate-700">ruta real de manejo</span> (OSRM); si el servicio de rutas no
            responde se usa línea recta + 30%. Se suma IVA (16%).
          </p>
        </div>

        {branches.length === 0 ? (
          <Card3D interactive={false} className="bg-white border-2 border-dashed border-slate-200 text-center py-8">
            <MapPin className="w-8 h-8 mx-auto text-slate-300" />
            <p className="mt-2 text-xs font-bold text-slate-500">
              Primero registra una sucursal en “Sucursales &amp; Personal”.
            </p>
          </Card3D>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {branches.map((branch) => {
              const draft = rateDrafts[branch.id] ?? rateDraftFromBranch(branch);
              const feeNum = Math.max(0, Number(draft.fee) || 0);
              const perKmNum = Math.max(0, Number(draft.perKm) || 0);
              const kmIncludedNum = Math.max(0, Number(draft.kmIncluded) || 0);
              const capNum = Math.max(0, Number(draft.cap) || 0);
              const previewConfig = {
                home_visit_mode: draft.mode,
                home_visit_fee: feeNum,
                home_visit_per_km: perKmNum,
                home_visit_km_included: kmIncludedNum,
                home_visit_cap: capNum,
              };
              const examples = [5, 10, 20].map((km) => {
                const calc = calculateHomeVisit(previewConfig, km);
                return { km, calc, total: roundMoney(calc.fee * (1 + HOME_VISIT_TAX_RATE)) };
              });
              const hasRate =
                draft.mode === 'fixed' ? feeNum > 0 : feeNum > 0 || perKmNum > 0;
              const hasCoords = typeof branch.lat === 'number' && typeof branch.lng === 'number';
              const updateDraft = (patch: Partial<RateDraft>) =>
                setRateDrafts((prev) => ({
                  ...prev,
                  [branch.id]: { ...draft, ...patch },
                }));
              return (
                <Card3D
                  key={branch.id}
                  interactive={false}
                  className="bg-white border-2 border-slate-100 p-4 rounded-3xl flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-black text-sm text-slate-900 truncate">{branch.name}</p>
                      <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" /> {branch.address}
                      </p>
                    </div>
                    <Badge3D variant={hasCoords ? 'green' : 'amber'} className="text-[9px] shrink-0">
                      {hasCoords ? 'GPS listo' : 'Sin GPS'}
                    </Badge3D>
                  </div>

                  {!hasCoords && (
                    <p className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                      Esta sucursal no tiene coordenadas GPS. Edítala en “Sucursales &amp; Personal” para calcular
                      la distancia de visitas a domicilio.
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateDraft({ mode: 'fixed' })}
                      className={`py-2.5 px-3 rounded-2xl border-2 flex items-center justify-center gap-1.5 text-xs font-black transition ${
                        draft.mode === 'fixed'
                          ? 'bg-black border-black text-white shadow-md'
                          : 'bg-[#F6F6F8] border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Home className="w-3.5 h-3.5" /> Precio fijo
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDraft({ mode: 'distance' })}
                      className={`py-2.5 px-3 rounded-2xl border-2 flex items-center justify-center gap-1.5 text-xs font-black transition ${
                        draft.mode === 'distance'
                          ? 'bg-black border-black text-white shadow-md'
                          : 'bg-[#F6F6F8] border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Route className="w-3.5 h-3.5" /> Por distancia
                    </button>
                  </div>

                  {draft.mode === 'fixed' ? (
                    <Input3D
                      label="Precio fijo por visita (MXN)"
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      icon={<DollarSign className="w-4 h-4 text-slate-400" />}
                      value={draft.fee}
                      onChange={(e) => updateDraft({ fee: e.target.value })}
                    />
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Input3D
                        label="Precio base / banderazo (MXN)"
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        icon={<DollarSign className="w-4 h-4 text-slate-400" />}
                        value={draft.fee}
                        onChange={(e) => updateDraft({ fee: e.target.value })}
                      />
                      <Input3D
                        label="Km incluidos"
                        type="number"
                        min={0}
                        step="0.5"
                        inputMode="decimal"
                        value={draft.kmIncluded}
                        onChange={(e) => updateDraft({ kmIncluded: e.target.value })}
                      />
                      <Input3D
                        label="Precio por km extra (MXN)"
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        icon={<DollarSign className="w-4 h-4 text-slate-400" />}
                        value={draft.perKm}
                        onChange={(e) => updateDraft({ perKm: e.target.value })}
                      />
                      <Input3D
                        label="Tope máximo (0 = sin tope)"
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        icon={<DollarSign className="w-4 h-4 text-slate-400" />}
                        value={draft.cap}
                        onChange={(e) => updateDraft({ cap: e.target.value })}
                      />
                    </div>
                  )}

                  <div className="text-[10px] font-bold text-slate-500 bg-slate-50 rounded-xl p-2.5 flex flex-col gap-1">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Ejemplos con tu tarifa (IVA 16% incluido)
                    </span>
                    {examples.map(({ km, calc, total }) => (
                      <span key={km} className="flex items-start justify-between gap-2">
                        <span>
                          A {km} km
                          {calc.mode === 'distance' && (
                            <span className="font-semibold text-slate-400">
                              {' '}
                              ({calc.extraKm > 0 ? `${calc.extraKm} km extra` : 'dentro de los km incluidos'}
                              {calc.capped ? ', tope aplicado' : ''})
                            </span>
                          )}
                        </span>
                        <span className="text-right shrink-0">
                          <span className="text-slate-900 font-black">{api.formatMoney(total)}</span>
                          {calc.mode === 'distance' && (
                            <span className="block text-[9px] font-semibold text-slate-400">
                              cargo {api.formatMoney(calc.fee)} + IVA
                            </span>
                          )}
                        </span>
                      </span>
                    ))}
                    {!hasRate && (
                      <span className="block text-amber-700 mt-1">
                        Ahora mismo la visita a domicilio no tiene cargo configurado.
                      </span>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button3D
                      variant="blue"
                      size="sm"
                      onClick={() => void handleSaveRates(branch)}
                      disabled={savingRateBranchId === branch.id}
                      icon={
                        savingRateBranchId === branch.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )
                      }
                    >
                      {savingRateBranchId === branch.id ? 'Guardando...' : 'Guardar tarifas'}
                    </Button3D>
                  </div>
                </Card3D>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
