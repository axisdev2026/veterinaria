import { createClient } from '@/lib/supabase/client';

/**
 * Todas las imágenes se guardan estandarizadas en formato cuadrado 1:1.
 * Así se ven igual en web, PWA y una futura app nativa, sin franjas ni recortes raros.
 */
const OUTPUT_SIZE = 1024;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB antes de procesar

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

async function toSquareJpeg(file: File): Promise<Blob> {
  const img = await loadImage(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) {
    throw new Error('La imagen no es válida.');
  }

  // Recorte cuadrado centrado sobre la imagen original (sin deformarla).
  const side = Math.min(width, height);
  const sx = (width - side) / 2;
  const sy = (height - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo procesar la imagen.');

  // Fondo blanco para PNG/WEBP con transparencia.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.86));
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
  kind: 'cliente' | 'mascota' | 'chofer' | 'producto' | 'servicio';
}): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen (JPG, PNG o WebP).');
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('La imagen es demasiado grande. Máximo 10 MB.');
  }

  const blob = await toSquareJpeg(file);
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
