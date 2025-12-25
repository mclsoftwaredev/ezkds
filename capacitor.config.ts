import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ezkds.app',
  appName: 'EZ KDS',
  webDir: 'dist',
  server: {
    // Allow cleartext traffic for local development backend
    androidScheme: 'https',
    // Allow connections to your backend URL
    allowNavigation: ['*']
  },
  ios: {
    // iOS-specific settings
    contentInset: 'always'
  },
  android: {
    // Android-specific settings
    allowMixedContent: true,
    // Enable hardware acceleration
    webContentsDebuggingEnabled: true
  }
};

export default config;
