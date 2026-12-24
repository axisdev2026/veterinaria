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
        }
      },
      boxShadow: {
        'paws-blue': '0 6px 0 0 #1e40af, 0 10px 25px rgba(37, 99, 235, 0.35)',
        'paws-card': '0 12px 35px -10px rgba(37, 99, 235, 0.08)',
        'btn-paws': '0 4px 0 0 #1e40af, 0 8px 20px rgba(37, 99, 235, 0.3)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      }
    },
  },
  plugins: [],
};
export default config;
