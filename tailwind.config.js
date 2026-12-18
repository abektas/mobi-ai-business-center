/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',
        'primary-hover': '#1D4ED8',
        secondary: '#3B82F6',
        accent: '#EA580C',
        background: '#F8FAFC',
        foreground: '#1E293B',
        card: '#FFFFFF',
        muted: '#E9EFF8',
        'muted-foreground': '#475569',
        border: '#E2E8F0',
        destructive: '#DC2626',
        'destructive-hover': '#B91C1C',
        success: '#059669',
        warning: '#D97706',
        ring: '#2563EB',
        input: '#FFFFFF',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      fontSize: {
        'mobi-h1': ['1.5rem', { lineHeight: '1.25', fontWeight: '600' }],
        'mobi-h2': ['1.25rem', { lineHeight: '1.3', fontWeight: '600' }],
        'mobi-h3': ['1rem', { lineHeight: '1.4', fontWeight: '500' }],
        'mobi-body': ['1rem', { lineHeight: '1.5', fontWeight: '400' }],
        'mobi-small': ['0.875rem', { lineHeight: '1.4', fontWeight: '400' }],
        'mobi-label': ['0.75rem', { lineHeight: '1.4', fontWeight: '500', letterSpacing: '0.05em' }],
      },
      spacing: {
        'mobi-1': '0.25rem',
        'mobi-2': '0.5rem',
        'mobi-3': '0.75rem',
        'mobi-4': '1rem',
        'mobi-6': '1.5rem',
        'mobi-8': '2rem',
      },
      borderRadius: {
        'mobi-sm': '6px',
        'mobi-md': '10px',
        'mobi-lg': '16px',
      },
      boxShadow: {
        'mobi-sm': '0 1px 2px rgba(0,0,0,0.05)',
        'mobi-md': '0 4px 6px rgba(0,0,0,0.07)',
        'mobi-lg': '0 10px 15px rgba(0,0,0,0.10)',
      },
      zIndex: {
        'mobi-base': '0',
        'mobi-docked': '10',
        'mobi-drawer': '40',
        'mobi-modal': '50',
        'mobi-toast': '60',
      },
      transitionProperty: {
        'mobi-opacity': 'opacity',
        'mobi-transform': 'transform',
      },
      transitionDuration: {
        'mobi-fast': '150ms',
        'mobi-normal': '250ms',
      },
      transitionTimingFunction: {
        'mobi-ease': 'ease-out',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
