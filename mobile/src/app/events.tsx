import { useMemo, useState } from 'react'
import { Image, Text, View } from 'react-native'
import { useApp } from '@shared/context/AppContext'
import type { Event } from '@shared/types'
import { Button, Card, Chip, EmptyState, InfoLine, Row, Screen, styles } from '@/components/ui'
import { timeLabel } from '@/lib/format'
import { spacing } from '@/lib/theme'
import { useNow } from '@/lib/useNow'

/** "YYYY-MM-DD" + "HH:mm" as a local date (new Date("YYYY-MM-DD") would be UTC). */
const startOf = (e: Pick<Event, 'date' | 'time'>) => new Date(`${e.date.slice(0, 10)}T${e.time && e.time.length >= 4 ? e.time : '00:00'}:00`)

function EventCard({ event }: { event: Event }) {
  const { currentUser, venues, toggleEventAttendance } = useApp()
  const [busy, setBusy] = useState(false)
  const venue = event.venueId ? venues.find(v => v.id === event.venueId) : undefined
  const going = !!currentUser && event.attendees.includes(currentUser.id)
  const full = event.maxAttendees > 0 && event.attendees.length >= event.maxAttendees
  const start = startOf(event)
  return (
    <Card>
      {!!event.image && <Image source={{ uri: event.image }} style={{ height: 140, borderRadius: 8, marginBottom: spacing.md }} accessibilityIgnoresInvertColors />}
      <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
        <Chip label={event.type.replace(/-/g, ' ')} />
        <Text style={[styles.muted, { fontWeight: '700' }]}>{event.price ? `$${event.price}` : 'Free'}</Text>
      </Row>
      <Text style={styles.h2}>{event.title}</Text>
      {!!event.description && <Text style={[styles.muted, { marginTop: 4 }]} numberOfLines={3}>{event.description}</Text>}
      <InfoLine icon="calendar-outline" text={`${start.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · ${event.time ? timeLabel(event.time) : ''} · ${event.duration} min`} />
      <InfoLine icon={venue ? 'location-outline' : 'videocam-outline'} text={venue ? `${venue.name}, ${venue.city}` : event.isVirtual ? 'Online' : 'Location to be announced'} />
      <InfoLine icon="people-outline" text={`${event.attendees.length}${event.maxAttendees ? `/${event.maxAttendees}` : ''} going${event.host ? ` · hosted by ${event.host.name}` : ''}`} />
      <Button
        title={going ? "You're going · Cancel" : full ? 'Event full' : 'Join event'}
        variant={going ? 'secondary' : 'primary'}
        disabled={!going && full}
        loading={busy}
        onPress={async () => { setBusy(true); await toggleEventAttendance(event.id); setBusy(false) }}
        style={{ marginTop: spacing.md }}
      />
    </Card>
  )
}

export default function Events() {
  const { events, reloadCatalog } = useApp()
  const now = useNow()
  const upcoming = useMemo(() => events.filter(e => startOf(e).getTime() + e.duration * 60000 >= now), [events, now])
  return (
    <Screen onRefresh={reloadCatalog}>
      {upcoming.length === 0 ? (
        <EmptyState icon="calendar-number-outline" title="No upcoming events" message="New meetups and workshops are announced here." />
      ) : (
        <View>{upcoming.map(e => <EventCard key={e.id} event={e} />)}</View>
      )}
    </Screen>
  )
}
