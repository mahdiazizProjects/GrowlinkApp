import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import type { Session } from '@shared/types'
import { Avatar, Card, InfoLine, Row, StatusBadge, styles } from '@/components/ui'
import { sessionWhen } from '@/lib/format'

/** One session, from the point of view of `viewerId` (shows the other person). */
export function SessionCard({ session, viewerId }: { session: Session; viewerId: string }) {
  const router = useRouter()
  const iAmMentor = session.mentorId === viewerId
  const other = iAmMentor ? session.mentee : session.mentor
  const label = session.cancellationRequestedAt && session.status === 'CONFIRMED' ? 'Cancellation requested' : undefined
  return (
    <Card onPress={() => router.push(`/session/${session.id}`)} accessibilityLabel={`Session with ${other?.name || 'someone'}`}>
      <Row style={{ alignItems: 'flex-start' }} gap={12}>
        <Avatar name={other?.name} uri={other?.avatar} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={styles.h2} numberOfLines={1}>{other?.name || (iAmMentor ? 'Mentee' : 'Mentor')}</Text>
          {!!session.topic && <Text style={styles.muted} numberOfLines={2}>{session.topic}</Text>}
          <InfoLine icon="time-outline" text={sessionWhen(session)} />
          <InfoLine icon={session.type === 'virtual' ? 'videocam-outline' : 'location-outline'} text={session.type === 'virtual' ? 'Video call' : 'In person'} />
          <View style={{ marginTop: 8 }}>
            <StatusBadge status={session.status} label={label} />
          </View>
        </View>
      </Row>
    </Card>
  )
}
