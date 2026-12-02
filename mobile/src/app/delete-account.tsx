import { useState } from 'react'
import { Text, View } from 'react-native'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import { Button, Card, Screen, TextField, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { colors, spacing } from '@/lib/theme'

/** Permanent account deletion (required by Google Play for apps with sign-up). */
export default function DeleteAccount() {
  const { currentUser, deleteAccount } = useApp()
  const toast = useToast()
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)
  const ready = confirmText.trim().toUpperCase() === 'DELETE'

  const run = async () => {
    setBusy(true)
    try {
      await deleteAccount()
      toast.success('Your account has been deleted.')
    } catch (err) {
      toast.error(errorMessage(err, 'Could not delete your account. Please try again.'))
      setBusy(false)
    }
  }

  return (
    <Screen>
      <Card style={{ borderColor: colors.danger }}>
        <Text style={styles.title}>Delete your account</Text>
        <Text style={[styles.body, { marginTop: spacing.sm }]}>
          This permanently deletes {currentUser?.email ? `the account for ${currentUser.email}` : 'your account'} and everything
          in it: your profile, goals, habits, reflections, sessions, feedback, messages and notifications.
        </Text>
        <Text style={[styles.body, { marginTop: spacing.sm }]}>This can’t be undone.</Text>
      </Card>
      <View style={{ marginTop: spacing.lg }}>
        <TextField
          label="Type DELETE to confirm"
          value={confirmText}
          onChangeText={setConfirmText}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Button title="Delete my account" icon="trash-outline" variant="danger" onPress={run} disabled={!ready} loading={busy} />
      </View>
    </Screen>
  )
}
