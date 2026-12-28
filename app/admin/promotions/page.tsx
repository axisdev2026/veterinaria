'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import * as api from '@/lib/operations/api';
import type { PromotionRecord } from '@/lib/operations/types';
import {
  Megaphone,
  Plus,
  Image as ImageIcon,
  Tag,
  Trash2,
  Power,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

export default function AdminPromotionsPage() {
  const [banners, setBanners] = useState<PromotionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImg, setNewImg] = useState('');
  const [newDiscount, setNewDiscount] = useState('');
  const [newCategory, setNewCategory] = useState('grooming');

  const loadBanners = useCallback(async () => {
    try {
      const data = await api.fetchPromotions();
      setBanners(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las promociones.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBanners();
  }, [loadBanners]);

  const toggleBanner = async (banner: PromotionRecord) => {
    setError(null);
    try {
      await api.updatePromotion(banner.id, { is_active: !banner.is_active });
      await loadBanners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la promoción.');
    }
  };

  const deleteBanner = async (id: string) => {
    if (!window.confirm('¿Eliminar esta promoción?')) return;
    setError(null);
    try {
      await api.deletePromotion(id);
      await loadBanners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la promoción.');
    }
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.createPromotion({
        title: newTitle.trim(),
        description: newDesc.trim() || null,
        imageUrl: newImg.trim() || null,
        targetCategory: newCategory,
        discount: newDiscount ? Number(newDiscount) : null,
      });
      setNewTitle('');
      setNewDesc('');
      setNewImg('');
      setNewDiscount('');
      setSuccess('Promoción publicada. Los clientes ya la verán en su app.');
      await loadBanners();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar la promoción.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Marketing conectado</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-pawsBlue-600" /> Banners y Promociones
          </h1>
          <p className="text-slate-500 font-bold text-xs mt-1">
            Las promociones activas se muestran en la app del cliente.
          </p>
        </div>
        <Button3D variant="outline" size="sm" onClick={() => void loadBanners()} icon={<RefreshCw className="w-4 h-4" />}>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-black text-slate-900">Nueva promoción</h2>
          <Card3D interactive={false} className="bg-white border border-slate-100 p-5 rounded-[28px]">
            <form onSubmit={handleAddBanner} className="flex flex-col gap-4">
              <Input3D
                label="Título"
                icon={<Tag className="w-4 h-4 text-slate-400" />}
                placeholder="Ej. 20% OFF en baño"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />
              <Input3D
                label="Descripción"
                placeholder="Vigencia o detalles"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <Input3D
                label="URL de imagen (opcional)"
                icon={<ImageIcon className="w-4 h-4 text-slate-400" />}
                placeholder="https://..."
                value={newImg}
                onChange={(e) => setNewImg(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Categoría</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full mt-1 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800"
                  >
                    <option value="grooming">Estética</option>
                    <option value="consultation">Consulta</option>
                    <option value="vaccine">Vacunas</option>
                    <option value="surgery">Cirugía</option>
                    <option value="de-worming">Desparasitación</option>
                  </select>
                </div>
                <Input3D
                  label="Descuento (%)"
                  type="number"
                  min="1"
                  max="100"
                  value={newDiscount}
                  onChange={(e) => setNewDiscount(e.target.value)}
                />
              </div>
              {newImg && (
                <div className="rounded-2xl overflow-hidden border-2 border-pawsBlue-200 h-32">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={newImg} alt="Vista previa" className="w-full h-full object-cover" />
                </div>
              )}
              <Button3D variant="blue" fullWidth size="md" type="submit" disabled={saving} icon={<Plus className="w-4 h-4" />}>
                {saving ? 'Publicando...' : 'Publicar promoción'}
              </Button3D>
            </form>
          </Card3D>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-3">
          <h2 className="text-base font-black text-slate-900">Promociones ({banners.length})</h2>
          {loading ? (
            <div className="flex items-center justify-center py-16 gap-2 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-black uppercase">Cargando...</span>
            </div>
          ) : banners.length === 0 ? (
            <Card3D interactive={false} className="bg-white border-2 border-dashed border-slate-200 text-center py-12">
              <Megaphone className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-black text-slate-700 mt-3">No hay promociones</p>
              <p className="text-[11px] font-semibold text-slate-500">Crea la primera desde el formulario.</p>
            </Card3D>
          ) : (
            banners.map((banner) => (
              <Card3D
                key={banner.id}
                interactive={false}
                className={`bg-white border-2 p-4 rounded-3xl flex flex-col sm:flex-row gap-4 ${banner.is_active ? 'border-emerald-300' : 'border-slate-200 opacity-75'}`}
              >
                <div className="relative w-full sm:w-44 h-28 rounded-2xl overflow-hidden bg-slate-100 shrink-0">
                  {banner.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={banner.image_url} alt={banner.title} className={`w-full h-full object-cover ${!banner.is_active ? 'grayscale' : ''}`} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-8 h-8 text-slate-300" />
                    </div>
                  )}
                  <div className="absolute top-2 left-2">
                    <Badge3D variant={banner.is_active ? 'green' : 'slate'} className="text-[9px]">
                      {banner.is_active ? 'VISIBLE' : 'OCULTA'}
                    </Badge3D>
                  </div>
                </div>
                <div className="flex flex-col justify-between flex-1 gap-3">
                  <div>
                    <h3 className="font-black text-base text-slate-900">{banner.title}</h3>
                    <p className="text-xs font-bold text-slate-500 mt-1">{banner.description}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      {banner.target_service_category && (
                        <Badge3D variant="blue" className="text-[10px]">Servicio: {banner.target_service_category}</Badge3D>
                      )}
                      {banner.discount_percentage && (
                        <Badge3D variant="amber" className="text-[10px]">{banner.discount_percentage}% OFF</Badge3D>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      onClick={() => void deleteBanner(banner.id)}
                      className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Button3D
                      variant={banner.is_active ? 'outline' : 'blue'}
                      size="sm"
                      onClick={() => void toggleBanner(banner)}
                      icon={<Power className="w-3.5 h-3.5" />}
                    >
                      {banner.is_active ? 'Ocultar' : 'Activar'}
                    </Button3D>
                  </div>
                </div>
              </Card3D>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
