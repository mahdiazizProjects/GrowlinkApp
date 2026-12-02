import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { useApp } from '@shared/context/AppContext'
import { getSessionDateTime } from '@shared/utils/sessionTime'
import { isActiveSession } from '@shared/utils/sessionRules'
import { Button, Chip, EmptyState, Screen } from '@/components/ui'
import { SessionCard } from '@/components/SessionCard'
import { isMentee } from '@/lib/roles'
import { spacing } from '@/lib/theme'
import { useNow } from '@/lib/useNow'

type Filter = 'upcoming' | 'past'

export default function Sessions() {
  const router = useRouter()
  const { currentUser, sessions, refreshCurrentUser } = useApp()
  const [filter, setFilter] = useState<Filter>('upcoming')
  const me = currentUser!
  const now = useNow()

  const { upcoming, past } = useMemo(() => {
    const time = (s: (typeof sessions)[number]) => getSessionDateTime(s)?.getTime() ?? 0
    const cutoff = now - 2 * 60 * 60000
    const up = sessions.filter(s => isActiveSession(s) && time(s) >= cutoff).sort((a, b) => time(a) - time(b))
    const upIds = new Set(up.map(s => s.id))
    return { upcoming: up, past: sessions.filter(s => !upIds.has(s.id)).sort((a, b) => time(b) - time(a)) }
  }, [sessions, now])

  const list = filter === 'upcoming' ? upcoming : past

  return (
    <Screen onRefresh={async () => { await refreshCurrentUser() }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg }} accessibilityRole="tablist">
        <Chip label={`Upcoming (${upcoming.length})`} selected={filter === 'upcoming'} onPress={() => setFilter('upcoming')} />
        <Chip label={`Past (${past.length})`} selected={filter === 'past'} onPress={() => setFilter('past')} />
      </View>
      {list.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title={filter === 'upcoming' ? 'No upcoming sessions' : 'No past sessions yet'}
          message={filter === 'upcoming' && isMentee(me) ? 'Book a session with a mentor to get started.' : undefined}
          action={filter === 'upcoming' && isMentee(me) ? <Button title="Find a mentor" onPress={() => router.push('/mentors')} /> : undefined}
        />
      ) : (
        list.map(s => <SessionCard key={s.id} session={s} viewerId={me.id} />)
      )}
    </Screen>
  )
}
