import { useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import * as api from '@shared/data/api'
import { useApp } from '@shared/context/AppContext'
import { toLocalDateString } from '@shared/utils/availability'
import { errorMessage } from '@shared/utils/errors'
import type { Session, User } from '@shared/types'
import { Avatar, Button, Card, Chip, EmptyState, Loading, Row, SectionTitle, Screen, TextField, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { timeLabel } from '@/lib/format'
import { colors, radius, spacing } from '@/lib/theme'

const DURATION = 60
const DAYS_AHEAD = 14

export default function Book() {
  const { mentorId } = useLocalSearchParams<{ mentorId: string }>()
  const router = useRouter()
  const toast = useToast()
  const { currentUser, venues, addSession, loadMentorAvailability, getAvailableSlotsForMentor } = useApp()
  const [mentor, setMentor] = useState<User | null | undefined>(undefined)
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [type, setType] = useState<'virtual' | 'in-person'>('virtual')
  const [venueId, setVenueId] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [topic, setTopic] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    api.getUser(mentorId).then(u => { if (!cancelled) setMentor(u) }).catch(() => { if (!cancelled) setMentor(null) })
    // The mentor's weekly timetable plus everyone's bookings, so taken times are never offered.
    loadMentorAvailability(mentorId).finally(() => { if (!cancelled) setLoadingSlots(false) })
    return () => { cancelled = true }
  }, [mentorId, loadMentorAvailability])

  const days = useMemo(() => {
    const out: { date: string; label: string; weekday: string; slots: string[] }[] = []
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      const key = toLocalDateString(d)
      out.push({
        date: key,
        label: String(d.getDate()),
        weekday: i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' }),
        slots: getAvailableSlotsForMentor(mentorId, key, DURATION)
      })
    }
    return out
  }, [mentorId, getAvailableSlotsForMentor])


  if (mentor === undefined || loadingSlots) return <Loading label="Checking availability…" />
  if (!mentor) return <EmptyState icon="person-outline" title="Mentor not found" />

  // Until the user picks a day, show the first one with free time.
  const selectedDate = date ?? days.find(d => d.slots.length > 0)?.date ?? days[0]?.date ?? null
  const slots = days.find(d => d.date === selectedDate)?.slots ?? []

  const book = async () => {
    if (!currentUser || !selectedDate || !time) return
    if (!topic.trim()) return setError('Tell your mentor what you would like to cover.')
    if (type === 'in-person' && !venueId) return setError('Choose a venue for an in-person session.')
    // Someone else may have just taken this time.
    if (!getAvailableSlotsForMentor(mentor.id, selectedDate, DURATION).includes(time)) {
      setTime(null)
      return setError('That time was just taken. Please pick another.')
    }
    setError(null)
    setSaving(true)
    try {
      const session: Session = {
        id: '',
        mentorId: mentor.id,
        menteeId: currentUser.id,
        type,
        venueId: type === 'in-person' ? venueId ?? undefined : undefined,
        date: new Date(`${selectedDate}T${time}:00`).toISOString(),
        time,
        duration: DURATION,
        status: 'PENDING',
        notes: topic.trim(),
        topic: topic.trim()
      }
      await addSession(session)
      toast.success(`Request sent to ${mentor.name}. You'll be notified when they confirm.`)
      router.replace('/sessions')
    } catch (e) {
      setError(errorMessage(e, 'Could not book the session.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: `Book ${mentor.name.split(' ')[0]}` }} />
      <Card>
        <Row gap={12}>
          <Avatar name={mentor.name} uri={mentor.avatar} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={styles.h2}>{mentor.name}</Text>
            <Text style={styles.muted}>{DURATION}-minute session · mentor confirms the request</Text>
          </View>
        </Row>
      </Card>

      <SectionTitle title="How would you like to meet?" />
      <Row>
        <Chip label="Video call" icon="videocam" selected={type === 'virtual'} onPress={() => setType('virtual')} />
        <Chip label="In person" icon="location" selected={type === 'in-person'} onPress={() => setType('in-person')} />
      </Row>
      {type === 'in-person' && (
        <View style={{ marginTop: spacing.md }}>
          {venues.map(v => (
            <Card key={v.id} onPress={() => setVenueId(v.id)} accessibilityLabel={`${v.name}, ${v.city}`} style={venueId === v.id ? { borderColor: colors.primary, borderWidth: 2 } : undefined}>
              <Text style={styles.h2}>{v.name}</Text>
              <Text style={styles.muted}>{[v.address, v.city].filter(Boolean).join(', ')}</Text>
            </Card>
          ))}
        </View>
      )}

      <SectionTitle title="Pick a day" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: 4 }}>
        {days.map(d => {
          const selected = d.date === selectedDate
          const free = d.slots.length > 0
          return (
            <Pressable
              key={d.date}
              onPress={() => { setDate(d.date); setTime(null) }}
              accessibilityRole="button"
              accessibilityLabel={`${d.weekday} ${d.label}, ${free ? `${d.slots.length} times free` : 'no free times'}`}
              accessibilityState={{ selected }}
              style={{
                width: 60,
                paddingVertical: 10,
                borderRadius: radius.md,
                alignItems: 'center',
                backgroundColor: selected ? colors.primary : '#fff',
                borderWidth: 1,
                borderColor: selected ? colors.primary : colors.border,
                opacity: free || selected ? 1 : 0.45
              }}
            >
              <Text style={{ fontSize: 12, color: selected ? '#fff' : colors.textMuted }}>{d.weekday}</Text>
              <Text style={{ fontSize: 20, fontWeight: '700', color: selected ? '#fff' : colors.text }}>{d.label}</Text>
            </Pressable>
          )
        })}
      </ScrollView>

      <SectionTitle title="Pick a time" />
      {slots.length === 0 ? (
        <Text style={styles.muted}>No free times on this day. Try another day.</Text>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {slots.map(s => <Chip key={s} label={timeLabel(s)} selected={time === s} onPress={() => setTime(s)} />)}
        </View>
      )}

      <View style={{ marginTop: spacing.lg }}>
        <TextField label="What would you like to cover?" value={topic} onChangeText={setTopic} multiline maxLength={500} placeholder="e.g. Preparing for product manager interviews" />
      </View>
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Button title="Send booking request" icon="send" onPress={book} loading={saving} disabled={!selectedDate || !time} />
    </Screen>
  )
}
