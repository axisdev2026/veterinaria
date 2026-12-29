import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App nativa Android del chofer (shell Capacitor sobre la app Next.js desplegada).
 * Por defecto carga el panel del chofer en producción; para pruebas locales:
 *   CAPACITOR_SERVER_URL=http://TU_IP:3000/driver npx cap sync android
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL || 'https://veterinaria-five-pi.vercel.app/driver';

const config: CapacitorConfig = {
  appId: 'com.vet3d.driver',
  appName: 'Vet3D Chofer',
  webDir: 'capacitor-www',
  server: {
    url: serverUrl,
    cleartext: false,
    androidScheme: 'https',
    allowNavigation: ['veterinaria-five-pi.vercel.app', '*.vercel.app', '*.supabase.co'],
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0f172a',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      launchShowDuration: 1000,
      backgroundColor: '#0f172a',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0f172a',
      overlaysWebView: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_notify',
      iconColor: '#10b981',
    },
    BackgroundGeolocation: {
      notificationTitle: 'Vet3D Chofer en servicio',
      notificationText: 'Compartiendo tu ubicación con el cliente y la clínica.',
    },
  },
};

export default config;
