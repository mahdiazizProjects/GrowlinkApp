import { useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as auth from '@shared/data/auth'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import { useToast } from '@/components/Toast'
import { colors, radius, spacing } from '@/lib/theme'

const PROVIDERS: { id: auth.SocialProvider; label: string; icon: keyof typeof Ionicons.glyphMap; bg: string; fg: string; border: string }[] = [
  { id: 'Google', label: 'Continue with Google', icon: 'logo-google', bg: '#fff', fg: '#1f1f1f', border: '#747775' },
  { id: 'Apple', label: 'Continue with Apple', icon: 'logo-apple', bg: '#000', fg: '#fff', border: '#000' }
]

/**
 * "Continue with Google / Apple". Opens the provider in a secure browser sheet; when it returns,
 * the shared app state loads the account and the navigator moves into the app.
 */
export function SocialSignIn() {
  const toast = useToast()
  const { refreshCurrentUser } = useApp()
  const [busy, setBusy] = useState<auth.SocialProvider | null>(null)
  const available = auth.availableSocialProviders()

  const start = async (provider: auth.SocialProvider) => {
    setBusy(provider)
    try {
      await auth.signInWithProvider(provider)
      await refreshCurrentUser()
    } catch (e) {
      const name = (e as { name?: string })?.name
      // Closing the browser sheet is not an error worth shouting about.
      if (name !== 'UserCancelledException') toast.error(errorMessage(e, `Could not sign in with ${provider}.`))
    } finally {
      setBusy(null)
    }
  }

  return (
    <View style={{ gap: spacing.sm }}>
      {PROVIDERS.map(p => {
        const enabled = available.includes(p.id)
        return (
          <Pressable
            key={p.id}
            onPress={() => start(p.id)}
            disabled={!!busy}
            accessibilityRole="button"
            accessibilityLabel={p.label}
            accessibilityState={{ disabled: !!busy, busy: busy === p.id }}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: p.bg, borderColor: p.border },
              !enabled && { opacity: 0.6 },
              pressed && { opacity: 0.8 }
            ]}
          >
            {busy === p.id ? (
              <ActivityIndicator color={p.fg} />
            ) : (
              <>
                <Ionicons name={p.icon} size={18} color={p.fg} />
                <Text style={[styles.text, { color: p.fg }]}>{p.label}</Text>
              </>
            )}
          </Pressable>
        )
      })}
      {available.length === 0 && (
        <Text style={styles.note}>Google and Apple sign-in turn on once the app is connected to the GrowLink backend.</Text>
      )}
      <View style={styles.dividerRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.line} />
        <Text style={styles.or}>or use email</Text>
        <View style={styles.line} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 48,
    borderRadius: radius.sm,
    borderWidth: 1
  },
  text: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.md },
  line: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  or: { fontSize: 12, color: colors.textMuted }
})
