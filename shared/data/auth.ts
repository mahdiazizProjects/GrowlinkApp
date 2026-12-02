// Authentication facade shared by web and mobile. Cloud mode delegates to Amplify Auth (Cognito).
// Local demo mode keeps accounts in device storage so the app can be used without AWS; those
// accounts are for development only and are not a security boundary.

import { getRuntime, isCloud, setSignedInUser, type CloudAuth, type SocialProvider } from './runtime'

export type { SocialProvider } from './runtime'
import { newId } from './localStore'

export interface AuthIdentity {
  userId: string
  email: string
  name?: string
  /** Member of the ADMIN Cognito group (always true for local demo accounts). */
  isAdmin: boolean
}

interface LocalAccount {
  id: string
  email: string
  name: string
  salt: string
  hash: string
}

const ACCOUNTS_KEY = 'growlink.local.accounts.v1'
const SESSION_KEY = 'growlink.local.session.v1'

function cloud(): CloudAuth {
  const auth = getRuntime().cloudAuth
  if (!auth) throw new Error('Cloud sign-in is not configured.')
  return auth
}

async function readAccounts(): Promise<LocalAccount[]> {
  try {
    return JSON.parse((await getRuntime().storage.getItem(ACCOUNTS_KEY)) || '[]') as LocalAccount[]
  } catch {
    return []
  }
}

async function writeAccounts(accounts: LocalAccount[]): Promise<void> {
  await getRuntime().storage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

const digest = (salt: string, password: string) => getRuntime().sha256(`${salt}:${password}`)

/**
 * Demo mode only: a ready-made account for app-store reviewers, who cannot create accounts
 * themselves. It exists only on the device and gives access to nothing beyond that device.
 */
export const DEMO_REVIEW_ACCOUNT = { email: 'review@growlink.app', password: 'GrowLink-Review-2026', name: 'GrowLink Reviewer' }

async function ensureReviewAccount(): Promise<void> {
  const accounts = await readAccounts()
  if (accounts.some(a => a.email === DEMO_REVIEW_ACCOUNT.email)) return
  const salt = newId()
  accounts.push({
    id: 'demo-reviewer',
    email: DEMO_REVIEW_ACCOUNT.email,
    name: DEMO_REVIEW_ACCOUNT.name,
    salt,
    hash: await digest(salt, DEMO_REVIEW_ACCOUNT.password)
  })
  await writeAccounts(accounts)
}

const normalize = (email: string) => email.trim().toLowerCase()

export async function signIn(email: string, password: string): Promise<void> {
  if (isCloud()) {
    const result = await cloud().signIn({ username: normalize(email), password })
    if (result.nextStep?.signInStep === 'CONFIRM_SIGN_UP') {
      const err = new Error('Please verify your email before signing in.')
      err.name = 'UserNotConfirmedException'
      throw err
    }
    return
  }
  await ensureReviewAccount()
  const account = (await readAccounts()).find(a => a.email === normalize(email))
  if (!account || (await digest(account.salt, password)) !== account.hash) {
    throw new Error('Incorrect email or password.')
  }
  await getRuntime().storage.setItem(SESSION_KEY, account.id)
}

/** Social providers that work right now (none in demo mode). */
export function availableSocialProviders(): SocialProvider[] {
  return isCloud() ? getRuntime().socialProviders ?? [] : []
}

/**
 * Starts "Continue with Google/Apple". On the web the page navigates away and comes back signed in;
 * on mobile a browser sheet opens and the promise resolves once it returns. Either way the shared app
 * state hears a `signInWithRedirect` event and loads the user.
 */
export async function signInWithProvider(provider: SocialProvider): Promise<void> {
  if (!availableSocialProviders().includes(provider)) {
    throw new Error(
      isCloud()
        ? `Sign in with ${provider} isn't switched on for this app yet.`
        : `Sign in with ${provider} works once the app is connected to the GrowLink backend. In demo mode, use email instead.`
    )
  }
  try {
    await cloud().signInWithRedirect({ provider })
  } catch (error) {
    // A previous session is still active: sign out locally first, then try again once.
    if ((error as { name?: string })?.name === 'UserAlreadyAuthenticatedException') {
      await cloud().signOut()
      await cloud().signInWithRedirect({ provider })
      return
    }
    throw error
  }
}

export async function signUp(params: { email: string; password: string; name: string }): Promise<{ needsConfirmation: boolean }> {
  const email = normalize(params.email)
  if (isCloud()) {
    const result = await cloud().signUp({
      username: email,
      password: params.password,
      options: { userAttributes: { email, name: params.name } }
    })
    return { needsConfirmation: result.nextStep?.signUpStep === 'CONFIRM_SIGN_UP' }
  }
  if (params.password.length < 8) throw new Error('Password must be at least 8 characters.')
  const accounts = await readAccounts()
  if (accounts.some(a => a.email === email)) throw new Error('An account with this email already exists.')
  const salt = newId()
  accounts.push({ id: newId(), email, name: params.name.trim(), salt, hash: await digest(salt, params.password) })
  await writeAccounts(accounts)
  return { needsConfirmation: false }
}

export async function confirmSignUp(email: string, code: string): Promise<void> {
  if (!isCloud()) return
  await cloud().confirmSignUp({ username: normalize(email), confirmationCode: code.trim() })
}

export async function resendSignUpCode(email: string): Promise<void> {
  if (!isCloud()) return
  await cloud().resendSignUpCode({ username: normalize(email) })
}

/** Starts a password reset. Returns false when resets are not available (local mode). */
export async function requestPasswordReset(email: string): Promise<boolean> {
  if (!isCloud()) return false
  await cloud().resetPassword({ username: normalize(email) })
  return true
}

export async function confirmPasswordReset(email: string, code: string, newPassword: string): Promise<void> {
  if (!isCloud()) throw new Error('Password reset is not available in local mode.')
  await cloud().confirmResetPassword({ username: normalize(email), confirmationCode: code.trim(), newPassword })
}

/** The signed-in identity, or null when nobody is signed in. */
export async function getIdentity(): Promise<AuthIdentity | null> {
  if (isCloud()) {
    try {
      const auth = cloud()
      const authUser = await auth.getCurrentUser()
      const [attributes, session] = await Promise.all([auth.fetchUserAttributes(), auth.fetchAuthSession()])
      const groups = session.tokens?.accessToken?.payload['cognito:groups']
      const isAdmin = Array.isArray(groups) && groups.includes('ADMIN')
      setSignedInUser(authUser.userId, isAdmin)
      return {
        userId: authUser.userId,
        email: attributes.email || authUser.signInDetails?.loginId || authUser.username,
        name: attributes.name,
        isAdmin
      }
    } catch {
      setSignedInUser(null)
      return null
    }
  }
  let id: string | null = null
  try {
    id = await getRuntime().storage.getItem(SESSION_KEY)
  } catch {
    setSignedInUser(null)
    return null
  }
  const account = id ? (await readAccounts()).find(a => a.id === id) : undefined
  // Demo mode has no admin group, so every local account can try the admin page.
  setSignedInUser(account?.id ?? null, true)
  return account ? { userId: account.id, email: account.email, name: account.name, isAdmin: true } : null
}

/**
 * Deletes the sign-in account itself (Cognito user, or the local demo account) and signs out.
 * Call api.deleteAllUserData first: once the account is gone its records can no longer be removed.
 */
export async function deleteSignInAccount(userId: string): Promise<void> {
  if (isCloud()) {
    await cloud().deleteUser()
    setSignedInUser(null)
    return
  }
  await writeAccounts((await readAccounts()).filter(a => a.id !== userId))
  await getRuntime().storage.removeItem(SESSION_KEY)
  setSignedInUser(null)
}

export async function signOut(): Promise<void> {
  setSignedInUser(null)
  if (isCloud()) {
    await cloud().signOut()
    return
  }
  await getRuntime().storage.removeItem(SESSION_KEY)
}
