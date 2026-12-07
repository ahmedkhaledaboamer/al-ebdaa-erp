export default {
  content: [
  './index.html',
  './src/**/*.{js,ts,jsx,tsx}'
],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Al Ebdaa Al Motamayez identity — deep navy + warm gold, matching the public website.
        navy: { DEFAULT: '#0B1F3A', 2: '#173459', 3: '#24466F' },
        primary: { DEFAULT: '#1D4580', hover: '#173A6D', strong: '#112C55', soft: '#E9EFF8' },
        gold: { DEFAULT: '#C9A24B', light: '#F3D58A', dark: '#8A6A24', soft: '#FAF6EC' },
        brand: { navy: '#0B1F3A', gold: '#C9A24B' },
        ink: { DEFAULT: '#0E1726', 2: '#3B4656' },
        muted: '#687283',
        line: { DEFAULT: '#E4E7EB', strong: '#CBD2DA' },
        canvas: '#F8F7F4',
        surface: '#FFFFFF',
        subtle: '#F0F2F5',
        success: { DEFAULT: '#1D8556', soft: '#E7F4ED' },
        warning: { DEFAULT: '#A86B12', soft: '#FBF2E2' },
        danger: { DEFAULT: '#BE3B35', soft: '#FBEBEA' },
        info: { DEFAULT: '#2D6AAE', soft: '#E9F0F9' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(14,23,38,0.04), 0 1px 1px rgba(14,23,38,0.03)',
        pop: '0 12px 32px -8px rgba(14,23,38,0.18), 0 2px 6px rgba(14,23,38,0.06)',
      },
    },
  },
  plugins: [],
};
