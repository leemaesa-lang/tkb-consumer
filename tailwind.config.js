/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FF6B1A',
          dark: '#E85A0C',
          light: '#FFF1E8',
        },
        ink: '#191F28',
      },
      fontFamily: {
        sans: [
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Apple SD Gothic Neo"',
          '"Malgun Gothic"',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 2px 10px rgba(25,31,40,0.07)',
        sheet: '0 -8px 32px rgba(0,0,0,0.18)',
        fab: '0 8px 20px rgba(255,107,26,0.42)',
      },
    },
  },
  plugins: [],
};
