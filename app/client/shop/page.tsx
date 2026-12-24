'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

export default function ClientShopPage() {
  const [search, setSearch] = useState('');
  const [cartCount, setCartCount] = useState(0);

  const products = [
    {
      id: '1',
      name: 'Alimento Pro Plan Adulto Raza Grande 3kg',
      category: 'Alimentos',
      price: 650.0,
      image: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&q=80&w=400',
    },
    {
      id: '2',
      name: 'Desparasitante Simparica Trio (10-20kg)',
      category: 'Medicamentos',
      price: 420.0,
      image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&q=80&w=400',
    },
    {
      id: '3',
      name: 'Shampoo Ketoconazol Dermatológico 250ml',
      category: 'Higiene',
      price: 240.0,
      image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&q=80&w=400',
    },
    {
      id: '4',
      name: 'Juguete Interactivo Kong Classic L',
      category: 'Accesorios',
      price: 310.0,
      image: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?auto=format&fit=crop&q=80&w=400',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-7 h-7 text-rappi-500" /> Tienda Rappi-Vet
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-medium mt-1">
            Alimentos de alta gama, medicamentos y accesorios con envío express.
          </p>
        </div>

        <Button3D variant="rappi" size="sm" icon={<ShoppingCart className="w-4 h-4" />}>
          Carrito ({cartCount})
        </Button3D>
      </div>

      {/* Search Bar */}
      <Input3D
        icon={<Search className="w-5 h-5 text-slate-400" />}
        placeholder="Buscar alimento, medicamento, shampoo..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Products Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {products.map((prod) => (
          <Card3D key={prod.id} className="bg-white border border-slate-100 p-5 flex flex-col justify-between gap-4 rounded-[28px] shadow-clean-card">
            <div className="flex flex-col gap-3">
              <div className="relative w-full h-44 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                <img src={prod.image} alt={prod.name} className="w-full h-full object-cover" />
                <div className="absolute top-2.5 left-2.5">
                  <Badge3D variant="rappi">{prod.category}</Badge3D>
                </div>
              </div>

              <div>
                <h3 className="font-extrabold text-base text-slate-900 leading-snug">{prod.name}</h3>
                <span className="text-2xl font-black text-rappi-500 block mt-1.5">${prod.price.toFixed(2)}</span>
              </div>
            </div>

            <Button3D
              variant="rappi"
              fullWidth
              size="md"
              icon={<ShoppingCart className="w-4 h-4" />}
              onClick={() => setCartCount(cartCount + 1)}
            >
              Agregar al Carrito
            </Button3D>
          </Card3D>
        ))}
      </div>
    </div>
  );
}
