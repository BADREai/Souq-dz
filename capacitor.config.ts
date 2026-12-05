import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'dz.souq.app',
  appName: 'Souq DZ',
  webDir: 'dist',
  server: {
    url: 'https://soug-smoky.vercel.app',
    cleartext: false
  }
};

export default config;
