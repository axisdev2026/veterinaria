'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  Megaphone,
  Plus,
  Image as ImageIcon,
  Tag,
  Calendar,
  Trash2,
  Power
} from 'lucide-react';

export default function AdminPromotionsPage() {
  const [banners, setBanners] = useState([
    {
      id: '1',
      title: '20% OFF en Baño a Domicilio',
      desc: 'Promoción de fin de semana para perros y gatos.',
      imgUrl: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=80&w=800',
      active: true,
      serviceTarget: 'grooming'
    },
    {
      id: '2',
      title: 'Vacunación Antirrábica a $150',
      desc: 'Protege a tu mascota este mes de Abril.',
      imgUrl: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&q=80&w=800',
      active: false,
      serviceTarget: 'vaccine'
    }
  ]);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newImg, setNewImg] = useState('');

  const toggleBanner = (id: string) => {
    setBanners(banners.map(b => b.id === id ? { ...b, active: !b.active } : b));
  };

  const deleteBanner = (id: string) => {
    setBanners(banners.filter(b => b.id !== id));
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newImg) return;
    const newBanner = {
      id: Date.now().toString(),
      title: newTitle,
      desc: newDesc,
      imgUrl: newImg,
      active: true,
      serviceTarget: 'consultation'
    };
    setBanners([newBanner, ...banners]);
    setNewTitle('');
    setNewDesc('');
    setNewImg('');
  };

  return (
    <div className="flex flex-col gap-8 pb-10 font-sans">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Megaphone className="w-8 h-8 text-pawsBlue-600" /> Banners y Promociones
          </h1>
          <p className="text-slate-500 font-bold text-sm mt-1">
            Sube imágenes y ofertas que tus clientes verán en su app móvil.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* LEFT COL: Add New Banner Form */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-black text-slate-900">Subir Nueva Promoción</h2>

          <Card3D className="bg-white border border-slate-100 p-6 rounded-[28px] shadow-clean-card flex flex-col gap-5">
            <form onSubmit={handleAddBanner} className="flex flex-col gap-4">

              <Input3D
                label="Título Corto (Banner)"
                icon={<Tag className="w-5 h-5 text-slate-400" />}
                placeholder="Ej. Mitad de precio en Vacunas"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
              />

              <Input3D
                label="Descripción (Opcional)"
                placeholder="Válido hasta el viernes..."
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />

              <Input3D
                label="URL de la Imagen (JPG/PNG)"
                icon={<ImageIcon className="w-5 h-5 text-slate-400" />}
                placeholder="https://..."
                value={newImg}
                onChange={(e) => setNewImg(e.target.value)}
                required
              />

              {/* Preview Box */}
              {newImg && (
                <div className="mt-2 rounded-2xl overflow-hidden border-2 border-pawsBlue-200 h-32 relative shadow-sm">
                  <img src={newImg} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <span className="text-white font-black text-sm">Vista Previa</span>
                  </div>
                </div>
              )}

              <Button3D variant="blue" fullWidth size="lg" type="submit" icon={<Plus className="w-5 h-5" />}>
                Publicar Banner en la App
              </Button3D>
            </form>
          </Card3D>
        </div>

        {/* RIGHT COL: Active Banners List */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <h2 className="text-lg font-black text-slate-900">Banners Existentes</h2>

          <div className="flex flex-col gap-4">
            {banners.map(banner => (
              <Card3D key={banner.id} className={`bg-white border-2 p-5 rounded-[28px] shadow-sm flex flex-col sm:flex-row gap-5 transition-all ${banner.active ? 'border-emerald-400' : 'border-slate-200 opacity-70'}`}>

                {/* Image Graphic */}
                <div className="relative w-full sm:w-48 h-32 rounded-2xl overflow-hidden shadow-md shrink-0">
                  <img src={banner.imgUrl} alt={banner.title} className={`w-full h-full object-cover ${!banner.active && 'grayscale'}`} />
                  <div className="absolute top-2 left-2">
                    <Badge3D variant={banner.active ? 'green' : 'slate'} className="px-2 py-0.5 text-[10px]">
                      {banner.active ? 'VISIBLE' : 'OCULTO'}
                    </Badge3D>
                  </div>
                </div>

                {/* Details & Actions */}
                <div className="flex flex-col justify-between w-full gap-4">
                  <div>
                    <h3 className="font-black text-lg text-slate-900">{banner.title}</h3>
                    <p className="text-xs font-bold text-slate-500 mt-1">{banner.desc}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge3D variant="blue" className="text-[10px]">Servicio: {banner.serviceTarget}</Badge3D>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      onClick={() => deleteBanner(banner.id)}
                      className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 transition-colors border border-rose-200"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <Button3D
                      variant={banner.active ? 'outline' : 'blue'}
                      size="sm"
                      onClick={() => toggleBanner(banner.id)}
                      icon={<Power className="w-4 h-4" />}
                    >
                      {banner.active ? 'Apagar / Ocultar' : 'Encender Banner'}
                    </Button3D>
                  </div>
                </div>

              </Card3D>
            ))}
          </div>

        </div>

      </div>
    </div>
  );
}
