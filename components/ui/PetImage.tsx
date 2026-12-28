'use client';

import React, { useEffect, useState } from 'react';
import { Dog } from 'lucide-react';

interface PetImageProps {
  src?: string | null;
  alt: string;
  /** Clases de tamaño y bordes, por ejemplo: "w-11 h-11 rounded-2xl" */
  className?: string;
  /** Clases del ícono cuando no hay foto o falla la carga */
  iconClassName?: string;
  fallbackClassName?: string;
}

/**
 * Imagen de mascota estandarizada:
 * - Siempre se muestra dentro de un contenedor cuadrado.
 * - Recorte centrado (object-cover) para no deformar la foto.
 * - Si no hay foto o la URL falla, muestra el ícono de mascota.
 */
export function PetImage({
  src,
  alt,
  className = 'w-11 h-11 rounded-2xl',
  iconClassName = 'w-5 h-5 text-pawsBlue-500',
  fallbackClassName = 'bg-pawsBlue-50',
}: PetImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${className} shrink-0 overflow-hidden ${fallbackClassName} flex items-center justify-center`}
        aria-label={alt}
      >
        <Dog className={iconClassName} />
      </div>
    );
  }

  return (
    <div className={`${className} shrink-0 overflow-hidden bg-pawsBlue-50`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}
