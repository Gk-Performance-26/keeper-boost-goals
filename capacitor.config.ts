import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gkperformancehub.app',
  appName: 'GKPerformanceHub',
  webDir: 'dist',
  plugins: {
    // A app é sempre escura: as horas e a bateria têm de aparecer a branco.
    SystemBars: { style: 'DARK' },
  },
};

export default config;
