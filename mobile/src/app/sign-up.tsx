import { useState } from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import * as auth from '@shared/data/auth'
import * as api from '@shared/data/api'
import { errorMessage } from '@shared/utils/errors'
import { useApp } from '@shared/context/AppContext'
import { Button, Chip, Screen, TextField, styles } from '@/components/ui'
import { SocialSignIn } from '@/components/SocialSignIn'
import { spacing } from '@/lib/theme'

type Role = 'MENTEE' | 'MENTOR' | 'BOTH'
const ROLES: { value: Role; label: string }[] = [
  { value: 'MENTEE', label: 'Find a mentor' },
  { value: 'MENTOR', label: 'Mentor others' },
  { value: 'BOTH', label: 'Both' }
]

export default function SignUp() {
  const router = useRouter()
  const { refreshCurrentUser, setCurrentUser } = useApp()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('MENTEE')
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Signs the new account in and stores the chosen role and name on the profile. */
  const finish = async () => {
    await auth.signIn(email, password)
    const user = await refreshCurrentUser()
    if (user) {
      const updated = await api.updateUser(user.id, { role, name: name.trim() })
      if (updated) setCurrentUser(updated)
    }
  }

  const run = async (fn: () => Promise<void>, fallback: string) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError(errorMessage(e, fallback))
    } finally {
      setBusy(false)
    }
  }

  const submit = () => run(async () => {
    if (!name.trim()) throw new Error('Please enter your name.')
    if (password.length < 8) throw new Error('Password must be at least 8 characters.')
    const result = await auth.signUp({ email, password, name: name.trim() })
    if (result.needsConfirmation) setVerifying(true)
    else await finish()
  }, 'Unable to create your account.')

  const verify = () => run(async () => {
    await auth.confirmSignUp(email, code)
    await finish()
  }, 'Unable to verify the code.')

  if (verifying) {
    return (
      <Screen>
        <Text style={[styles.body, { marginBottom: spacing.md }]}>We sent a code to {email}. Enter it to finish creating your account.</Text>
        {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
        <TextField label="Verification code" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" />
        <Button title="Verify" onPress={verify} loading={busy} disabled={!code} />
        <Button title="Send a new code" variant="ghost" onPress={() => run(() => auth.resendSignUpCode(email), 'Unable to resend the code.')} />
      </Screen>
    )
  }

  return (
    <Screen>
      <SocialSignIn />
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <TextField label="Full name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" />
      <TextField label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
      <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." />
      <Text style={styles.label}>I want to</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl }} accessibilityRole="radiogroup">
        {ROLES.map(r => <Chip key={r.value} label={r.label} selected={role === r.value} onPress={() => setRole(r.value)} />)}
      </View>
      <Button title="Create account" onPress={submit} loading={busy} disabled={!name || !email || !password} />
      <Button title="I already have an account" variant="ghost" onPress={() => router.replace('/sign-in')} style={{ marginTop: spacing.sm }} />
    </Screen>
  )
}
