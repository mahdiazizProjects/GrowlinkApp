import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@shared/context/AppContext'
import type { Notification } from '@shared/types'
import { Card, EmptyState, Row, Screen, styles } from '@/components/ui'
import { relativeTime } from '@/lib/format'
import { colors } from '@/lib/theme'

const ICON: Record<Notification['type'], keyof typeof Ionicons.glyphMap> = {
  'session-booked': 'calendar',
  'session-upcoming': 'alarm',
  'session-update': 'sync',
  'feedback-received': 'star',
  'badge-earned': 'ribbon',
  'mentorship-request': 'people',
  'admin-update': 'megaphone'
}

export default function Notifications() {
  const router = useRouter()
  const { currentUser, notifications, sessions, markNotificationAsRead } = useApp()
  const mine = notifications.filter(n => n.userId === currentUser?.id)

  const open = (n: Notification) => {
    if (!n.read) markNotificationAsRead(n.id)
    if (n.relatedId && sessions.some(s => s.id === n.relatedId)) router.push(`/session/${n.relatedId}`)
  }

  if (mine.length === 0) return <EmptyState icon="notifications-off-outline" title="You're all caught up" message="Booking updates, feedback and requests will show up here." />

  return (
    <Screen>
      {mine.map(n => (
        <Card key={n.id} onPress={() => open(n)} accessibilityLabel={`${n.read ? '' : 'Unread. '}${n.title}. ${n.message}`} style={!n.read ? { borderColor: colors.primary, backgroundColor: '#f0f9ff' } : undefined}>
          <Row style={{ alignItems: 'flex-start' }} gap={12}>
            <Ionicons name={ICON[n.type] ?? 'notifications'} size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.body, { fontWeight: n.read ? '500' : '700' }]}>{n.title}</Text>
              <Text style={[styles.muted, { marginTop: 2 }]}>{n.message}</Text>
              <Text style={[styles.muted, { marginTop: 4, color: colors.textFaint }]}>{relativeTime(n.createdAt)}</Text>
            </View>
          </Row>
        </Card>
      ))}
    </Screen>
  )
}
