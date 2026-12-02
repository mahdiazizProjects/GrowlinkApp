import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Button, styles } from '@/components/ui'
import { isCloudBackend } from '@/lib/setup'
import { colors, spacing } from '@/lib/theme'

const POINTS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'people', text: 'Book sessions with curated mentors' },
  { icon: 'location', text: 'Meet in person at partner libraries and venues' },
  { icon: 'leaf', text: 'Turn goals into daily habits and track your streak' }
]

export default function Welcome() {
  const router = useRouter()
  return (
    <SafeAreaView style={[styles.screen, { padding: spacing.xl, justifyContent: 'space-between' }]}>
      <View style={{ marginTop: spacing.xxl }}>
        <View style={{ width: 64, height: 64, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg }}>
          <Ionicons name="leaf" size={34} color="#fff" />
        </View>
        <Text style={[styles.title, { fontSize: 32 }]}>GrowLink</Text>
        <Text style={[styles.body, { color: colors.textMuted, marginTop: spacing.sm, fontSize: 17 }]}>
          Mentorship that meets you in real life.
        </Text>
        <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
          {POINTS.map(p => (
            <View key={p.text} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Ionicons name={p.icon} size={22} color={colors.primary} />
              <Text style={styles.body}>{p.text}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: spacing.md }}>
        {!isCloudBackend && (
          <Text style={[styles.muted, { textAlign: 'center' }]}>
            Demo mode: accounts and data stay on this phone.
          </Text>
        )}
        <Button title="Create account" onPress={() => router.push('/sign-up')} />
        <Button title="I already have an account" variant="secondary" onPress={() => router.push('/sign-in')} />
      </View>
    </SafeAreaView>
  )
}
