/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,json}'],
  theme: {
    extend: {
      colors: {
        paper: '#FFFFFF',
        'paper-2': '#F8F8F8',
        ink: '#0A0A0A',
        'ink-2': '#6E6E6E',
        rule: '#111111',
        'rule-soft': '#E5E5E5',
        frame: '#E8E8E8',
      },
      fontFamily: {
        sans: ['Inter', 'Helvetica Neue', 'Arial', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1440px',
      },
      maxWidth: {
        page: '1560px',
      },
      letterSpacing: {
        meta: '0.14em',
        wide2: '0.18em',
      },
    },
  },
  plugins: [],
};
