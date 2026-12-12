/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      colors: {
        brand: {
          50: '#f0f7f4',
          100: '#dcefe6',
          200: '#b5dfcd',
          300: '#83c8ab',
          400: '#4fab86',
          500: '#2c8f6b',
          600: '#1f7355',
          700: '#1b5c46',
          800: '#184938',
          900: '#143c2f',
          950: '#0a221b',
        },
        accent: {
          50: '#fdf6ec',
          100: '#faead0',
          200: '#f4d19f',
          300: '#eeb068',
          400: '#e88f3d',
          500: '#e2751f',
          600: '#c65a17',
          700: '#a54315',
          800: '#853617',
          900: '#6e2e16',
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.5s ease both',
        'fade-in': 'fadeIn 0.4s ease both',
        'scale-in': 'scaleIn 0.25s ease both',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
