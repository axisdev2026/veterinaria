import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
        vetBlue: {
          50: '#f0f9ff',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
        },
        surface: {
          dark: '#0f172a',
          card: 'rgba(255, 255, 255, 0.85)',
          glass: 'rgba(255, 255, 255, 0.65)',
        }
      },
      boxShadow: {
        '3d-sm': '0 4px 0 0 rgba(0,0,0,0.15), 0 6px 12px rgba(0,0,0,0.1)',
        '3d-md': '0 6px 0 0 rgba(0,0,0,0.18), 0 10px 20px rgba(0,0,0,0.12)',
        '3d-lg': '0 10px 0 0 rgba(0,0,0,0.22), 0 16px 32px rgba(0,0,0,0.15)',
        '3d-brand': '0 6px 0 0 #047857, 0 10px 20px rgba(16,185,129,0.3)',
        '3d-blue': '0 6px 0 0 #0369a1, 0 10px 20px rgba(14,165,233,0.3)',
        '3d-amber': '0 6px 0 0 #b45309, 0 10px 20px rgba(245,158,11,0.3)',
        '3d-rose': '0 6px 0 0 #be123c, 0 10px 20px rgba(244,63,94,0.3)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'inset-3d': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06), inset 0 -2px 0 0 rgba(255, 255, 255, 0.8)',
      },
      animation: {
        'float': 'float 4s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
        'bounce-light': 'bounceLight 2s infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.85' },
        },
        bounceLight: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-4px)' },
        }
      }
    },
  },
  plugins: [],
};
export default config;
