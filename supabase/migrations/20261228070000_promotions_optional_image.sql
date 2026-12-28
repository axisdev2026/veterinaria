-- Permite crear promociones sin imagen (la UI muestra un ícono por defecto).
ALTER TABLE public.promotional_banners
  ALTER COLUMN image_url DROP NOT NULL;
