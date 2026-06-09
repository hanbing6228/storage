import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rearbase.storage',
  appName: '大后方',
  webDir: 'www',
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#0a0a0f',
    scheme: 'RearBase',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 1800,
      backgroundColor: '#0a0a0f',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0a0a0f',
    },
  },
};

export default config;
