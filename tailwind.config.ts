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
        rappi: {
          50: '#fff5f3',
          100: '#ffe8e4',
          500: '#ff441f', // Rappi Vibrant Coral
          600: '#e03211',
          700: '#b82207',
        },
        vetGreen: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        surface: {
          light: '#f8f9fc',
          card: '#ffffff',
        }
      },
      boxShadow: {
        'rappi-sm': '0 4px 14px 0 rgba(255, 68, 31, 0.15)',
        'rappi-md': '0 8px 25px 0 rgba(255, 68, 31, 0.25)',
        'clean-3d': '0 10px 30px -5px rgba(0, 0, 0, 0.05), 0 4px 0 0 rgba(226, 232, 240, 0.8)',
        'clean-card': '0 10px 40px -10px rgba(0, 0, 0, 0.05)',
        'btn-3d': '0 5px 0 0 rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.08)',
        'btn-rappi-3d': '0 5px 0 0 #b82207, 0 8px 20px rgba(255, 68, 31, 0.3)',
        'btn-green-3d': '0 5px 0 0 #047857, 0 8px 20px rgba(16, 185, 129, 0.3)',
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      },
      animation: {
        'float-slow': 'float 5s ease-in-out infinite',
        'pulse-subtle': 'pulseSubtle 2.5s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.85' },
        }
      }
    },
  },
  plugins: [],
};
export default config;
