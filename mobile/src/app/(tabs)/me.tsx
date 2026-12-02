import { Alert, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import Constants from 'expo-constants'
import { useApp } from '@shared/context/AppContext'
import { Avatar, Button, Card, Chip, Row, SectionTitle, Screen, styles } from '@/components/ui'
import { isCloudBackend } from '@/lib/setup'
import { isMentor } from '@/lib/roles'
import { colors, spacing } from '@/lib/theme'

const ROLE_LABEL: Record<string, string> = { mentor: 'Mentor', mentee: 'Mentee', both: 'Mentor & mentee' }

export default function Me() {
  const router = useRouter()
  const { currentUser, logout, sessions } = useApp()
  const me = currentUser!
  const completed = sessions.filter(s => s.status === 'COMPLETED').length

  const signOut = () =>
    Alert.alert('Sign out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => { logout() } }
    ])

  return (
    <Screen>
      <Card style={{ alignItems: 'center' }}>
        <Avatar name={me.name} uri={me.avatar} size={88} />
        <Text style={[styles.title, { marginTop: spacing.md }]}>{me.name}</Text>
        {!!me.title && <Text style={styles.muted}>{me.title}</Text>}
        <Text style={[styles.muted, { marginTop: 4 }]}>{me.email}</Text>
        <Row style={{ marginTop: spacing.md }}>
          <Chip label={ROLE_LABEL[(me.role || 'mentee').toString().toLowerCase()] ?? 'Member'} />
          <Chip label={`${completed} session${completed === 1 ? '' : 's'} completed`} />
        </Row>
        {!!me.bio && <Text style={[styles.body, { marginTop: spacing.md, textAlign: 'center' }]}>{me.bio}</Text>}
        <Button title="Edit profile" icon="create-outline" variant="secondary" onPress={() => router.push('/profile-edit')} style={{ marginTop: spacing.md, alignSelf: 'stretch' }} />
      </Card>

      <SectionTitle title="More" />
      <View style={{ gap: spacing.sm }}>
        {isMentor(me) && <Button title="My availability" icon="time-outline" variant="secondary" onPress={() => router.push('/availability')} />}
        <Button title="Events & meetups" icon="calendar-number-outline" variant="secondary" onPress={() => router.push('/events')} />
        <Button title="Notifications" icon="notifications-outline" variant="secondary" onPress={() => router.push('/notifications')} />
        <Button title="Sign out" icon="log-out-outline" variant="secondary" onPress={signOut} />
        <Button title="Delete account" icon="trash-outline" variant="ghost" onPress={() => router.push('/delete-account')} style={{ marginTop: spacing.md }} />
      </View>

      <Text style={[styles.muted, { textAlign: 'center', marginTop: spacing.xl, color: colors.textFaint }]}>
        GrowLink {Constants.expoConfig?.version ?? ''}{isCloudBackend ? '' : ' · demo mode (data stays on this phone)'}
      </Text>
    </Screen>
  )
}
