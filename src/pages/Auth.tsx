import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, User, Sparkles, ArrowRight, RefreshCw } from 'lucide-react'
import * as auth from '../services/auth'
import { isCloudBackend } from '../services/backend'
import { useApp } from '../context/AppContext'
import * as api from '../services/api'
import { errorMessage } from '../components/ui/Toast'

type Mode = 'signIn' | 'signUp' | 'confirm' | 'forgot' | 'reset'
type RoleOption = 'MENTOR' | 'MENTEE' | 'BOTH'

const inputClass = 'w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none'

export default function Auth() {
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser, authLoading, refreshCurrentUser, setCurrentUser } = useApp()
  const [mode, setMode] = useState<Mode>('signIn')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [signInData, setSignInData] = useState({ email: '', password: '' })
  const [signUpData, setSignUpData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'MENTEE' as RoleOption
  })
  const [confirmCode, setConfirmCode] = useState('')
  const [resetData, setResetData] = useState({ email: '', code: '', password: '' })

  // Where to go after signing in: back to the page that asked for it, or the dashboard.
  const from = (location.state as { from?: string } | null)?.from
  const destination = from && from !== '/auth' ? from : '/dashboard'

  // Google/Apple leave the page and come back here. Someone who started from
  // "Create account" goes on to choose a role, like an email sign-up does.
  const SOCIAL_SIGN_UP_KEY = 'growlink.socialSignUp'
  const [socialBusy, setSocialBusy] = useState<auth.SocialProvider | null>(null)
  const socialProviders = auth.availableSocialProviders()
  const startSocial = async (provider: auth.SocialProvider) => {
    setError(null)
    setSocialBusy(provider)
    try {
      try { sessionStorage.setItem(SOCIAL_SIGN_UP_KEY, mode === 'signUp' ? '1' : '') } catch { /* storage unavailable */ }
      await auth.signInWithProvider(provider)
    } catch (err) {
      setError(errorMessage(err, `Could not continue with ${provider}.`))
      setSocialBusy(null)
    }
  }

  // Already signed in (for example after a refresh): no reason to show the form.
  const [busyWithFlow, setBusyWithFlow] = useState(false)
  useEffect(() => {
    if (authLoading || !currentUser || busyWithFlow) return
    let fromSocialSignUp = false
    try {
      fromSocialSignUp = sessionStorage.getItem(SOCIAL_SIGN_UP_KEY) === '1'
      sessionStorage.removeItem(SOCIAL_SIGN_UP_KEY)
    } catch { /* storage unavailable */ }
    navigate(fromSocialSignUp ? '/setup' : destination, { replace: true })
  }, [authLoading, currentUser, busyWithFlow, destination, navigate])

  const switchMode = (next: Mode) => {
    setError(null)
    setSuccessMessage(null)
    setMode(next)
  }

  const run = async (fn: () => Promise<void>, fallback: string) => {
    setError(null)
    setSuccessMessage(null)
    setLoading(true)
    setBusyWithFlow(true)
    try {
      await fn()
    } catch (err) {
      setError(errorMessage(err, fallback))
    } finally {
      setLoading(false)
      setBusyWithFlow(false)
    }
  }

  const handleSignIn = (event: React.FormEvent) => {
    event.preventDefault()
    return run(async () => {
      try {
        await auth.signIn(signInData.email, signInData.password)
      } catch (err) {
        if ((err as { name?: string })?.name === 'UserNotConfirmedException') {
          // Account exists but the email was never verified: resume verification.
          setSignUpData(prev => ({ ...prev, email: signInData.email, password: signInData.password }))
          await auth.resendSignUpCode(signInData.email).catch(() => undefined)
          setMode('confirm')
          setSuccessMessage('Your email is not verified yet. We sent you a new code.')
          return
        }
        throw err
      }
      const user = await refreshCurrentUser()
      if (!user) throw new Error('Signed in, but your profile could not be loaded. Please try again.')
      navigate(destination, { replace: true })
    }, 'Unable to sign in. Please try again.')
  }

  /** Signs the new account in, stores the chosen role and continues to profile setup. */
  const finishSignUp = async () => {
    await auth.signIn(signUpData.email, signUpData.password)
    const user = await refreshCurrentUser()
    if (user) {
      const updatedUser = await api.updateUser(user.id, { role: signUpData.role, name: signUpData.name })
      if (updatedUser) setCurrentUser(updatedUser)
    }
    navigate('/setup', { replace: true })
  }

  const handleSignUp = (event: React.FormEvent) => {
    event.preventDefault()
    return run(async () => {
      const result = await auth.signUp({ email: signUpData.email, password: signUpData.password, name: signUpData.name })
      if (result.needsConfirmation) {
        setMode('confirm')
        setSuccessMessage('Check your email for the verification code.')
      } else {
        await finishSignUp()
      }
    }, 'Unable to create account. Please try again.')
  }

  const handleConfirm = (event: React.FormEvent) => {
    event.preventDefault()
    return run(async () => {
      await auth.confirmSignUp(signUpData.email, confirmCode)
      await finishSignUp()
    }, 'Unable to confirm the code. Please try again.')
  }

  const handleResend = () => run(async () => {
    await auth.resendSignUpCode(signUpData.email)
    setSuccessMessage('A new code was sent to your email.')
  }, 'Unable to resend the code.')

  const handleForgot = (event: React.FormEvent) => {
    event.preventDefault()
    return run(async () => {
      const started = await auth.requestPasswordReset(resetData.email)
      if (!started) {
        setError('Password reset is not available in local demo mode. Create a new demo account instead.')
        return
      }
      setMode('reset')
      setSuccessMessage('If that email has an account, a reset code is on its way.')
    }, 'Unable to start the password reset.')
  }

  const handleReset = (event: React.FormEvent) => {
    event.preventDefault()
    return run(async () => {
      await auth.confirmPasswordReset(resetData.email, resetData.code, resetData.password)
      setSignInData({ email: resetData.email, password: '' })
      setMode('signIn')
      setSuccessMessage('Password updated. Sign in with your new password.')
    }, 'Unable to reset the password.')
  }

  const title = {
    signIn: 'Sign in',
    signUp: 'Create account',
    confirm: 'Verify email',
    forgot: 'Reset password',
    reset: 'Choose a new password'
  }[mode]

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-10 items-start">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-full text-sm font-semibold">
            <Sparkles size={16} />
            Secure access
          </div>
          <h1 className="text-4xl font-bold text-gray-900">
            {mode === 'signUp' || mode === 'confirm' ? 'Create your GrowLink account' : 'Welcome back to GrowLink'}
          </h1>
          <p className="text-lg text-gray-600">
            Access mentoring sessions, growth tools, and a curated community experience.
          </p>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">Why sign up?</h2>
            <ul className="text-sm text-gray-600 space-y-2">
              <li>Personalized mentor recommendations.</li>
              <li>Track goals, habits, and reflections in one space.</li>
              <li>Unlock mentor dashboards and analytics.</li>
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-gray-900">{title}</h2>
            {mode !== 'confirm' && (
              <button
                type="button"
                onClick={() => switchMode(mode === 'signIn' ? 'signUp' : 'signIn')}
                className="text-sm text-primary-600 hover:text-primary-700 font-semibold"
              >
                {mode === 'signIn' ? 'Create account' : 'Have an account?'}
              </button>
            )}
          </div>

          {!isCloudBackend && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
              Local demo mode: accounts live only in this browser. Do not reuse a real password.
            </p>
          )}
          {error && <p role="alert" className="text-sm text-red-600 mb-4">{error}</p>}
          {(mode === 'signIn' || mode === 'signUp') && (
            <div className="mb-5">
              <div className="space-y-2">
                {(['Google', 'Apple'] as const).map(provider => {
                  const enabled = socialProviders.includes(provider)
                  return (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => startSocial(provider)}
                      disabled={socialBusy !== null}
                      aria-disabled={!enabled}
                      className={`w-full flex items-center justify-center gap-3 rounded-xl px-4 py-3 font-semibold transition ${
                        provider === 'Apple'
                          ? 'bg-black text-white hover:bg-gray-900'
                          : 'bg-white text-gray-800 border border-gray-400 hover:bg-gray-50'
                      } ${enabled ? '' : 'opacity-60'} disabled:cursor-wait`}
                    >
                      {provider === 'Google' ? <GoogleMark /> : <AppleMark />}
                      {socialBusy === provider ? 'Opening…' : `Continue with ${provider}`}
                    </button>
                  )
                })}
              </div>
              {socialProviders.length === 0 && (
                <p className="text-xs text-gray-500 mt-2 text-center">
                  Google and Apple sign-in turn on once the app is connected to the GrowLink backend.
                </p>
              )}
              <div className="flex items-center gap-3 mt-5 text-xs text-gray-500">
                <span className="flex-1 h-px bg-gray-200" />or use email<span className="flex-1 h-px bg-gray-200" />
              </div>
            </div>
          )}
          {successMessage && <p role="status" className="text-sm text-green-600 mb-4">{successMessage}</p>}

          {mode === 'signIn' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Mail className="inline mr-2" size={16} />
                  Email
                </label>
                <input
                  type="email"
                  aria-label="Email"
                  autoComplete="email"
                  value={signInData.email}
                  onChange={(event) => setSignInData(prev => ({ ...prev, email: event.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Lock className="inline mr-2" size={16} />
                  Password
                </label>
                <input
                  type="password"
                  aria-label="Password"
                  autoComplete="current-password"
                  value={signInData.password}
                  onChange={(event) => setSignInData(prev => ({ ...prev, password: event.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? 'Signing in...' : 'Sign in'}
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => { setResetData(prev => ({ ...prev, email: signInData.email })); switchMode('forgot') }}
                className="w-full text-sm text-primary-600 hover:text-primary-700 font-semibold"
              >
                Forgot your password?
              </button>
            </form>
          )}

          {mode === 'signUp' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <User className="inline mr-2" size={16} />
                  Full name
                </label>
                <input
                  type="text"
                  aria-label="Full name"
                  autoComplete="name"
                  value={signUpData.name}
                  onChange={(event) => setSignUpData(prev => ({ ...prev, name: event.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Mail className="inline mr-2" size={16} />
                  Email
                </label>
                <input
                  type="email"
                  aria-label="Email"
                  autoComplete="email"
                  value={signUpData.email}
                  onChange={(event) => setSignUpData(prev => ({ ...prev, email: event.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Lock className="inline mr-2" size={16} />
                  Password
                </label>
                <input
                  type="password"
                  aria-label="Password"
                  autoComplete="new-password"
                  minLength={8}
                  value={signUpData.password}
                  onChange={(event) => setSignUpData(prev => ({ ...prev, password: event.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">At least 8 characters.</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Role
                </label>
                <select
                  aria-label="Role"
                  value={signUpData.role}
                  onChange={(event) => setSignUpData(prev => ({ ...prev, role: event.target.value as RoleOption }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                >
                  <option value="MENTEE">Mentee</option>
                  <option value="MENTOR">Mentor</option>
                  <option value="BOTH">Both</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? 'Creating account...' : 'Create account'}
                <ArrowRight size={18} />
              </button>
            </form>
          )}

          {mode === 'confirm' && (
            <form onSubmit={handleConfirm} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Verification code
                </label>
                <input
                  type="text"
                  aria-label="Verification code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={confirmCode}
                  onChange={(event) => setConfirmCode(event.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? 'Confirming...' : 'Confirm & continue'}
                <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={handleResend}
                disabled={loading}
                className="w-full px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw size={18} />
                Resend code
              </button>
            </form>
          )}
          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-sm text-gray-600">Enter your email and we will send you a code to reset your password.</p>
              <input
                type="email"
                aria-label="Email"
                autoComplete="email"
                placeholder="you@example.com"
                value={resetData.email}
                onChange={(event) => setResetData(prev => ({ ...prev, email: event.target.value }))}
                className={inputClass}
                required
              />
              <button type="submit" disabled={loading} className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed">
                {loading ? 'Sending...' : 'Send reset code'}
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <input
                type="text"
                aria-label="Reset code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Code from your email"
                value={resetData.code}
                onChange={(event) => setResetData(prev => ({ ...prev, code: event.target.value }))}
                className={inputClass}
                required
              />
              <input
                type="password"
                aria-label="New password"
                autoComplete="new-password"
                minLength={8}
                placeholder="New password"
                value={resetData.password}
                onChange={(event) => setResetData(prev => ({ ...prev, password: event.target.value }))}
                className={inputClass}
                required
              />
              <button type="submit" disabled={loading} className="w-full px-6 py-3 bg-primary-600 text-white rounded-lg font-semibold hover:bg-primary-700 transition-colors disabled:opacity-70 disabled:cursor-not-allowed">
                {loading ? 'Saving...' : 'Update password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

function AppleMark() {
  return (
    <svg aria-hidden="true" width="16" height="18" viewBox="0 0 814 1000" fill="currentColor">
      <path d="M788 341c-6 4-108 62-108 190 0 148 130 200 134 202-1 3-21 72-69 142-43 62-88 124-156 124s-86-40-165-40c-77 0-104 41-166 41s-106-57-156-127C44 791 0 671 0 557c0-183 119-280 236-280 62 0 114 41 153 41 37 0 95-43 166-43 27 0 124 2 188 66zM554 170c29-35 50-83 50-131 0-7-1-14-2-19-48 2-104 32-138 72-27 30-52 78-52 127 0 7 1 15 2 17 3 1 8 1 13 1 43 0 97-29 127-67z" />
    </svg>
  )
}
