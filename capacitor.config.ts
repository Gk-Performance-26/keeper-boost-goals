import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gkperformancehub.app',
  appName: 'GKPerformanceHub',
  webDir: 'dist',
  // O fundo da app antes de o conteúdo carregar: sem isto há um clarão branco ao abrir.
  backgroundColor: '#08070D',
  plugins: {
    // A app é sempre escura: as horas e a bateria têm de aparecer a branco.
    SystemBars: { style: 'DARK' },
  },
};

export default config;
