/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FF6F0F',
          dark: '#E85D04',
          light: '#FFF4EC',
        },
        ink: '#212529',
        sub: '#6B7280',
        faint: '#868E96',
        line: '#ECEEF0',
        canvas: '#FFFFFF',
        soft: '#F2F3F5',
      },
      fontFamily: {
        sans: [
          "'Pretendard Variable'",
          'Pretendard',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Apple SD Gothic Neo"',
          '"Malgun Gothic"',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(33,37,41,0.04)',
        sheet: '0 -6px 24px rgba(33,37,41,0.12)',
        fab: '0 4px 12px rgba(255,111,15,0.25)',
      },
    },
  },
  plugins: [],
};
