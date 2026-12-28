import { createClient } from '@/lib/supabase/client';

const MAX_DIMENSION = 1200;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB antes de comprimir

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen. Intenta con otra foto (JPG o PNG).'));
    };
    img.src = objectUrl;
  });
}

async function compressImage(file: File): Promise<Blob> {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo procesar la imagen.');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('No se pudo comprimir la imagen.');
  return blob;
}

export async function uploadImage({
  file,
  userId,
  kind,
}: {
  file: File;
  userId: string;
  kind: 'cliente' | 'mascota';
}): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen (JPG, PNG o WebP).');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('La imagen es demasiado grande. Máximo 10 MB.');
  }

  const blob = await compressImage(file);
  const supabase = createClient();
  const path = `${userId}/${kind}-${Date.now()}.jpg`;

  const { error } = await supabase.storage.from('uploads').upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: true,
    cacheControl: '3600',
  });

  if (error) {
    throw new Error(`No se pudo subir la foto: ${error.message}`);
  }

  const { data } = supabase.storage.from('uploads').getPublicUrl(path);
  return data.publicUrl;
}
