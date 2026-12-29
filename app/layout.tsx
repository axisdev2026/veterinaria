import type { Metadata, Viewport } from 'next';
import './globals.css';
import NativeBridge from '@/components/native/NativeBridge';

export const metadata: Metadata = {
  title: 'Vet3D | Sistema Web y Móvil para Clínica Veterinaria',
  description: 'Gestión integral de expedientes clínicos, citas a domicilio con GPS en vivo, tienda online y bot de WhatsApp con Inteligencia Artificial.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#10b981',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased selection:bg-brand-500 selection:text-white">
        <NativeBridge />
        {children}
      </body>
    </html>
  );
}
