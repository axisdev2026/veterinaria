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
        pawsBlue: {
          50: '#f0f6ff',
          100: '#e0edff',
          500: '#2563eb', // Royal Blue (Envato Paws Theme)
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#172554',
        },
        skyCyan: {
          400: '#38bdf8',
          500: '#0284c7',
        },
        // ── Tema cliente estilo Rappi ──────────────────────────────
        // Naranja Rappi #FF441F con escala para tintes y estados.
        brand: {
          50: '#FFF3EE',
          100: '#FFE4D8',
          200: '#FFC6AE',
          300: '#FF9E7A',
          400: '#FF6E40',
          500: '#FF441F',
          600: '#F0330C',
          700: '#C72A0B',
          800: '#9E2410',
          900: '#7F2211',
        },
        // Verde Rappi para éxitos / confirmaciones.
        mint: {
          50: '#E9FCF2',
          100: '#CFF8E2',
          200: '#A3EFC9',
          300: '#6BE3A9',
          400: '#34D188',
          500: '#12B76A',
          600: '#079455',
          700: '#067647',
          800: '#085D3A',
          900: '#074D31',
        },
        // Texto casi-negro con matiz ciruela (Rappi on-surface).
        ink: {
          50: '#F5F5F7',
          100: '#EAE9EE',
          200: '#D5D3DC',
          300: '#B3B0BF',
          400: '#8F8C9C',
          500: '#6A696E',
          600: '#57555E',
          700: '#45434C',
          800: '#2E2C36',
          900: '#211F29',
          DEFAULT: '#2E2C36',
          muted: '#6A696E',
          faint: '#9B99A3',
        },
        canvas: '#F6F7F9',
        line: '#ECEEF1',
      },
      boxShadow: {
        'paws-blue': '0 6px 0 0 #1e40af, 0 10px 25px rgba(37, 99, 235, 0.35)',
        'paws-card': '0 12px 35px -10px rgba(37, 99, 235, 0.08)',
        'btn-paws': '0 4px 0 0 #1e40af, 0 8px 20px rgba(37, 99, 235, 0.3)',
        // Sombras suaves del sistema Rappi (solo flotan elementos elevados).
        card: '0 1px 2px 0 rgba(16, 24, 40, 0.05)',
        soft: '0 2px 12px -2px rgba(46, 44, 54, 0.08)',
        float: '0 12px 32px -10px rgba(46, 44, 54, 0.22)',
        brand: '0 10px 24px -10px rgba(255, 68, 31, 0.5)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
        card: '20px',
        control: '14px',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          'Inter',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
export default config;
