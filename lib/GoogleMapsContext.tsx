'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';

interface GoogleMapsContextValue {
  scriptListo: boolean;
  estado: 'cargando' | 'listo' | 'error' | 'sin_clave';
  error: string | null;
  apiKey: string;
}

const GoogleMapsContext = createContext<GoogleMapsContextValue>({
  scriptListo: false,
  estado: 'cargando',
  error: null,
  apiKey: '',
});

const LIBRERIAS: ('places' | 'geometry')[] = ['places', 'geometry'];

export function GoogleMapsProvider({ children }: { children: React.ReactNode }) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_API_KEY || '';

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: apiKey,
    libraries: LIBRERIAS,
    language: 'es',
    region: 'MX',
  });

  const estado: 'cargando' | 'listo' | 'error' | 'sin_clave' = useMemo(() => {
    if (!apiKey) return 'sin_clave';
    if (loadError) return 'error';
    if (isLoaded) return 'listo';
    return 'cargando';
  }, [apiKey, isLoaded, loadError]);

  const value = useMemo(
    () => ({
      scriptListo: isLoaded,
      estado,
      error: loadError ? loadError.message : null,
      apiKey,
    }),
    [isLoaded, estado, loadError, apiKey]
  );

  return (
    <GoogleMapsContext.Provider value={value}>
      {children}
    </GoogleMapsContext.Provider>
  );
}

export function useGoogleMaps() {
  return useContext(GoogleMapsContext);
}
