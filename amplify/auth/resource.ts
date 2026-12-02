import { defineAuth, secret } from '@aws-amplify/backend';

/*
 * Sign-in methods
 * ---------------
 * Email + password is always on. "Continue with Google" and "Continue with Apple" are switched on
 * per environment, so a deploy never fails just because their credentials haven't been created yet:
 *
 *   ENABLE_GOOGLE_SIGN_IN=true   needs secrets GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET
 *   ENABLE_APPLE_SIGN_IN=true    needs secrets SIWA_CLIENT_ID, SIWA_KEY_ID, SIWA_PRIVATE_KEY, SIWA_TEAM_ID
 *   WEB_APP_URLS                 comma-separated website origins, e.g. https://main.d123.amplifyapp.com
 *
 * Set the variables and secrets in the Amplify console (Hosting → Environment variables / Secrets), or
 * for a sandbox: `ENABLE_GOOGLE_SIGN_IN=true npx ampx sandbox` and `npx ampx sandbox secret set NAME`.
 * See docs/SOCIAL_SIGN_IN.md for creating the Google and Apple credentials.
 */

const env = (name: string) => (process.env[name] || '').trim()
const googleEnabled = env('ENABLE_GOOGLE_SIGN_IN') === 'true'
const appleEnabled = env('ENABLE_APPLE_SIGN_IN') === 'true'

// Where the identity provider may send people back to after signing in or out.
const webOrigins = [
  'http://localhost:5173',
  ...env('WEB_APP_URLS').split(',').map(u => u.trim().replace(/\/+$/, '')).filter(Boolean)
]
const callbackUrls = [...webOrigins.map(o => `${o}/auth`), 'growlink://callback/']
const logoutUrls = [...webOrigins.map(o => `${o}/`), 'growlink://signout/']

export const auth = defineAuth({
  loginWith: {
    email: true,
    ...((googleEnabled || appleEnabled) && {
      externalProviders: {
        ...(googleEnabled && {
          google: {
            clientId: secret('GOOGLE_CLIENT_ID'),
            clientSecret: secret('GOOGLE_CLIENT_SECRET'),
            scopes: ['openid', 'email', 'profile'],
            attributeMapping: { email: 'email', fullname: 'name', profilePicture: 'picture' }
          }
        }),
        ...(appleEnabled && {
          signInWithApple: {
            clientId: secret('SIWA_CLIENT_ID'),
            keyId: secret('SIWA_KEY_ID'),
            privateKey: secret('SIWA_PRIVATE_KEY'),
            teamId: secret('SIWA_TEAM_ID'),
            scopes: ['email', 'name'],
            attributeMapping: { email: 'email', fullname: 'name' }
          }
        }),
        scopes: ['OPENID', 'EMAIL', 'PROFILE'],
        callbackUrls,
        logoutUrls
      }
    })
  },
  // Add a user to ADMIN in the Cognito console to let them review mentor applications,
  // read contact messages and manage venues and events (see the /admin page).
  groups: ['ADMIN'],
});
