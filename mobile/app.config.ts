import type { ExpoConfig } from 'expo/config'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Uses the same Amplify backend as the website when amplify_outputs.json is in the repo root
// (or in this folder). Without it the app runs in on-device demo mode.
function loadAmplifyOutputs(): Record<string, unknown> | null {
  if (process.env.EXPO_PUBLIC_FORCE_LOCAL === 'true') return null
  for (const file of [join(__dirname, 'amplify_outputs.json'), join(__dirname, '..', 'amplify_outputs.json')]) {
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  }
  return null
}

const config: ExpoConfig = {
  name: 'GrowLink',
  slug: 'growlink',
  scheme: 'growlink',
  version: '1.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  backgroundColor: '#f9fafb',
  ios: {
    bundleIdentifier: 'app.growlink.mobile',
    supportsTablet: true
  },
  android: {
    package: 'app.growlink.mobile',
    versionCode: 2,
    adaptiveIcon: {
      backgroundColor: '#0284c7',
      foregroundImage: './assets/android-icon-foreground.png',
      monochromeImage: './assets/android-icon-monochrome.png'
    },
    predictiveBackGestureEnabled: false,
    // Added by libraries or the template but never used by GrowLink; Play flags unneeded permissions.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.USE_BIOMETRIC',
      'android.permission.USE_FINGERPRINT'
    ]
  },
  web: {
    favicon: './assets/favicon.png'
  },
  plugins: ['expo-router', 'expo-web-browser'],
  experiments: {
    typedRoutes: true
  },
  extra: {
    amplifyOutputs: loadAmplifyOutputs()
  }
}

export default config
