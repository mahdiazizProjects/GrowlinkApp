// Platform hooks for the shared data layer. The web app (Vite) and the mobile app (Expo) each call
// `configureRuntime` once at startup with their own storage, hashing and AWS client factory, so the
// rest of `shared/` never imports a platform-specific module.

/** Storage for local demo mode: browser localStorage on web, AsyncStorage on mobile. */
export interface KeyValueStore {
  getItem(key: string): string | null | Promise<string | null>
  setItem(key: string, value: string): void | Promise<void>
  removeItem(key: string): void | Promise<void>
}

/** The subset of `aws-amplify/auth` the app uses (cloud mode only). */
export interface CloudAuth {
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
