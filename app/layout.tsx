import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vet3D | Sistema Web y Móvil para Clínica Veterinaria',
  description: 'Gestión integral de expedientes clínicos, citas a domicilio con GPS en vivo, tienda online y bot de WhatsApp con Inteligencia Artificial.',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
  themeColor: '#10b981',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased selection:bg-brand-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
