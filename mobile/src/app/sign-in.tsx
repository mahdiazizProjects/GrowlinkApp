import { useState } from 'react'
import { Text } from 'react-native'
import { useRouter } from 'expo-router'
import * as auth from '@shared/data/auth'
import { errorMessage } from '@shared/utils/errors'
import { useApp } from '@shared/context/AppContext'
import { Button, Screen, TextField, styles } from '@/components/ui'
import { SocialSignIn } from '@/components/SocialSignIn'
import { isCloudBackend } from '@/lib/setup'
import { spacing } from '@/lib/theme'

type Mode = 'signIn' | 'verify' | 'forgot' | 'reset'

export default function SignIn() {
  const router = useRouter()
  const { refreshCurrentUser } = useApp()
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const run = async (fn: () => Promise<void>, fallback: string) => {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await fn()
    } catch (e) {
      setError(errorMessage(e, fallback))
    } finally {
      setBusy(false)
    }
  }

  const signIn = () => run(async () => {
    try {
      await auth.signIn(email, password)
    } catch (e) {
      if ((e as { name?: string }).name === 'UserNotConfirmedException') {
        await auth.resendSignUpCode(email).catch(() => undefined)
        setMode('verify')
        setNotice('Your email is not verified yet. We sent you a new code.')
        return
      }
      throw e
    }
    const user = await refreshCurrentUser()
    if (!user) throw new Error('Signed in, but your profile could not be loaded. Please try again.')
    // The navigator switches to the app automatically once the user is set.
  }, 'Unable to sign in.')

  const verify = () => run(async () => {
    await auth.confirmSignUp(email, code)
    await auth.signIn(email, password)
    await refreshCurrentUser()
  }, 'Unable to verify the code.')

  const forgot = () => run(async () => {
    const started = await auth.requestPasswordReset(email)
    if (!started) {
      setError('Password reset is not available in demo mode. Create a new demo account instead.')
      return
    }
    setMode('reset')
    setNotice('If that email has an account, a reset code is on its way.')
  }, 'Unable to start the password reset.')

  const reset = () => run(async () => {
    await auth.confirmPasswordReset(email, code, newPassword)
    setPassword('')
    setCode('')
    setMode('signIn')
    setNotice('Password updated. Sign in with your new password.')
  }, 'Unable to reset the password.')

  return (
    <Screen>
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      {notice && <Text style={[styles.muted, { marginBottom: spacing.md }]}>{notice}</Text>}
      {mode === 'signIn' && <SocialSignIn />}
      <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" editable={mode === 'signIn' || mode === 'forgot'} />

      {mode === 'signIn' && (
        <>
          <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={signIn} />
          <Button title="Sign in" onPress={signIn} loading={busy} disabled={!email || !password} />
          <Button title="Forgot your password?" variant="ghost" onPress={() => { setError(null); setMode('forgot') }} style={{ marginTop: spacing.sm }} />
          <Button title="Create an account" variant="ghost" onPress={() => router.replace('/sign-up')} />
          {!isCloudBackend && <Text style={[styles.muted, { textAlign: 'center', marginTop: spacing.md }]}>Demo mode: don’t reuse a real password.</Text>}
        </>
      )}

      {mode === 'verify' && (
        <>
          <TextField label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" />
          <Button title="Verify and sign in" onPress={verify} loading={busy} disabled={!code} />
          <Button title="Send a new code" variant="ghost" onPress={() => run(async () => { await auth.resendSignUpCode(email); setNotice('A new code was sent.') }, 'Unable to resend the code.')} />
        </>
      )}

      {mode === 'forgot' && (
        <>
          <Text style={[styles.muted, { marginBottom: spacing.md }]}>We’ll email you a code to reset your password.</Text>
          <Button title="Send reset code" onPress={forgot} loading={busy} disabled={!email} />
          <Button title="Back to sign in" variant="ghost" onPress={() => setMode('signIn')} />
        </>
      )}

      {mode === 'reset' && (
        <>
          <TextField label="Reset code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" />
          <TextField label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry autoComplete="new-password" hint="At least 8 characters." />
          <Button title="Update password" onPress={reset} loading={busy} disabled={!code || newPassword.length < 8} />
        </>
      )}
    </Screen>
  )
}
