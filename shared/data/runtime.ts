// Platform hooks for the shared data layer. The web app (Vite) and the mobile app (Expo) each call
// `configureRuntime` once at startup with their own storage, hashing and AWS client factory, so the
// rest of `shared/` never imports a platform-specific module.

/** Storage for local demo mode: browser localStorage on web, AsyncStorage on mobile. */
export interface KeyValueStore {
  getItem(key: string): string | null | Promise<string | null>
  setItem(key: string, value: string): void | Promise<void>
  removeItem(key: string): void | Promise<void>
}

/** Social identity providers the app can offer ("Continue with Google/Apple"). */
export type SocialProvider = 'Google' | 'Apple'

/** Sign-in lifecycle events the app reacts to (from Amplify's Hub in cloud mode). */
export type AuthEvent = 'signedIn' | 'signedOut' | 'signInWithRedirect' | 'signInWithRedirect_failure'

/** The subset of `aws-amplify/auth` the app uses (cloud mode only). */
export interface CloudAuth {
  signInWithRedirect(input: { provider: SocialProvider }): Promise<void>
  signIn(input: { username: string; password: string }): Promise<{ nextStep?: { signInStep?: string } }>
  signUp(input: { username: string; password: string; options: { userAttributes: { email: string; name: string } } }): Promise<{ nextStep?: { signUpStep?: string } }>
  confirmSignUp(input: { username: string; confirmationCode: string }): Promise<unknown>
  resendSignUpCode(input: { username: string }): Promise<unknown>
  resetPassword(input: { username: string }): Promise<unknown>
  confirmResetPassword(input: { username: string; confirmationCode: string; newPassword: string }): Promise<unknown>
  getCurrentUser(): Promise<{ userId: string; username: string; signInDetails?: { loginId?: string } }>
  fetchUserAttributes(): Promise<Record<string, string | undefined>>
  fetchAuthSession(): Promise<{ tokens?: { accessToken?: { payload: Record<string, unknown> } } }>
  signOut(): Promise<void>
  /** Deletes the signed-in Cognito user. */
  deleteUser(): Promise<void>
}

export interface Runtime {
  /** True when an Amplify backend is configured; false for local demo mode. */
  isCloud: boolean
  /** Builds an Amplify Data client for the given auth mode (cloud mode only). */
  createDataClient?: (authMode: 'userPool' | 'apiKey') => unknown
  cloudAuth?: CloudAuth
  storage: KeyValueStore
  /** Hex SHA-256 of a string (local demo passwords). */
  sha256: (text: string) => Promise<string>
  /** Social providers switched on in the backend (from amplify_outputs.json). Empty in demo mode. */
  socialProviders?: SocialProvider[]
  /** Subscribes to sign-in events; returns an unsubscribe function. */
  listenForAuthEvents?: (listener: (event: AuthEvent, detail?: unknown) => void) => () => void
}

/** Reads the enabled social providers from Amplify's generated outputs. */
export function socialProvidersFromOutputs(outputs: Record<string, unknown> | null | undefined): SocialProvider[] {
  const oauth = (outputs?.auth as { oauth?: { identity_providers?: string[] } } | undefined)?.oauth
  const ids = oauth?.identity_providers ?? []
  const out: SocialProvider[] = []
  if (ids.includes('GOOGLE')) out.push('Google')
  if (ids.includes('SIGN_IN_WITH_APPLE')) out.push('Apple')
  return out
}

const memoryStore = (): KeyValueStore => {
  const map = new Map<string, string>()
  return {
    getItem: k => map.get(k) ?? null,
    setItem: (k, v) => { map.set(k, v) },
    removeItem: k => { map.delete(k) }
  }
}

let runtime: Runtime = {
  isCloud: false,
  storage: memoryStore(),
  sha256: async () => { throw new Error('configureRuntime() was not called') }
}

export function configureRuntime(next: Runtime): void {
  runtime = next
}

export const getRuntime = (): Runtime => runtime
export const isCloud = (): boolean => runtime.isCloud

// ---------------------------------------------------------------------------
// Who is calling. Signed-in requests use the Cognito user pool so per-user access rules apply;
// signed-out requests use the public API key, which can only read public catalogue data.
// ---------------------------------------------------------------------------

let signedInUserId: string | null = null
let adminFlag = false

export function setSignedInUser(userId: string | null, isAdmin = false): void {
  signedInUserId = userId
  adminFlag = !!userId && isAdmin
}

export const getSignedInUserId = (): string | null => signedInUserId
export const isSignedInAdmin = (): boolean => adminFlag
