/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        outlaw: {
          bg: '#020617',       // slate-950
          surface: '#0f172a',  // slate-900
          card: '#1e293b',     // slate-800
          border: '#334155',   // slate-700
          accent: '#d946ef',   // fuchsia-500
          'accent-dim': '#a21caf', // fuchsia-700
          'accent-glow': '#e879f9', // fuchsia-400
          text: '#f8fafc',     // slate-50
          muted: '#94a3b8',    // slate-400
        },
        severity: {
          high: '#ef4444',     // red-500
          medium: '#f59e0b',   // amber-500
          low: '#22d3ee',      // cyan-400
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'scan-line': 'scanLine 3s linear infinite',
        'blink': 'blink 1s step-end infinite',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 5px rgba(217, 70, 239, 0.3)' },
          '50%': { boxShadow: '0 0 20px rgba(217, 70, 239, 0.6), 0 0 40px rgba(217, 70, 239, 0.2)' },
        },
        scanLine: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
