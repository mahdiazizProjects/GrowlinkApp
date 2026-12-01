import { useEffect, useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as api from '@shared/data/api'
import { DEFAULT_AVAILABILITY_SLOTS } from '@shared/utils/availability'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import type { MentorAvailabilitySlot } from '@shared/types'
import { Button, Card, Loading, Row, Screen, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { timeLabel } from '@/lib/format'
import { colors, spacing } from '@/lib/theme'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const ORDER = [1, 2, 3, 4, 5, 6, 0]

const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Adjusts a time by 30-minute steps within the day. */
function Stepper({ value, onChange, min, max, label }: { value: string; onChange: (v: string) => void; min: number; max: number; label: string }) {
  const v = toMin(value)
  return (
    <Row gap={4}>
      <Pressable onPress={() => onChange(toHHMM(Math.max(min, v - 30)))} disabled={v - 30 < min} accessibilityRole="button" accessibilityLabel={`${label} earlier`} hitSlop={6}>
        <Ionicons name="remove-circle-outline" size={26} color={v - 30 < min ? colors.border : colors.primary} />
      </Pressable>
      <Text style={[styles.body, { minWidth: 72, textAlign: 'center', fontWeight: '600' }]} accessibilityLabel={`${label} ${timeLabel(value)}`}>{timeLabel(value)}</Text>
      <Pressable onPress={() => onChange(toHHMM(Math.min(max, v + 30)))} disabled={v + 30 > max} accessibilityRole="button" accessibilityLabel={`${label} later`} hitSlop={6}>
        <Ionicons name="add-circle-outline" size={26} color={v + 30 > max ? colors.border : colors.primary} />
      </Pressable>
    </Row>
  )
}

export default function Availability() {
  const router = useRouter()
  const toast = useToast()
  const { currentUser, updateMentorAvailability } = useApp()
  const me = currentUser!
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState<Record<number, MentorAvailabilitySlot | null>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    const apply = (slots: MentorAvailabilitySlot[]) => {
      if (cancelled) return
      const map: Record<number, MentorAvailabilitySlot | null> = {}
      for (const d of ORDER) map[d] = slots.find(s => s.dayOfWeek === d) ?? null
      setDays(map)
      setLoading(false)
    }
    // No stored timetable means mentees currently see the default (weekdays 9–5).
    api.getMentorAvailability(me.id)
      .then(av => apply(av && av.slots.length > 0 ? av.slots : DEFAULT_AVAILABILITY_SLOTS))
      .catch(() => apply(DEFAULT_AVAILABILITY_SLOTS))
    return () => { cancelled = true }
  }, [me.id])

  if (loading) return <Loading />

  const set = (day: number, slot: MentorAvailabilitySlot | null) => setDays(prev => ({ ...prev, [day]: slot }))

  const save = async () => {
    const slots = ORDER.map(d => days[d]).filter((s): s is MentorAvailabilitySlot => !!s)
    setSaving(true)
    try {
      await updateMentorAvailability(me.id, {
        mentorId: me.id,
        slots,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
      })
      toast.success(slots.length ? 'Availability saved.' : 'Saved. With no days selected, mentees see weekdays 9–5.')
      router.back()
    } catch (e) {
      toast.error(errorMessage(e, 'Could not save your availability.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <Text style={[styles.muted, { marginBottom: spacing.md }]}>
        Mentees can request 1-hour sessions starting inside these hours. Times are in your phone’s time zone.
      </Text>
      {ORDER.map(d => {
        const slot = days[d]
        return (
          <Card key={d}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={styles.h2}>{DAYS[d]}</Text>
              <Switch
                value={!!slot}
                onValueChange={on => set(d, on ? { dayOfWeek: d, startTime: '09:00', endTime: '17:00' } : null)}
                trackColor={{ true: colors.primary }}
                accessibilityLabel={`Available on ${DAYS[d]}`}
              />
            </Row>
            {slot && (
              <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={styles.muted}>From</Text>
                  <Stepper label="Start" value={slot.startTime} min={6 * 60} max={toMin(slot.endTime) - 60} onChange={v => set(d, { ...slot, startTime: v })} />
                </Row>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={styles.muted}>Until</Text>
                  <Stepper label="End" value={slot.endTime} min={toMin(slot.startTime) + 60} max={23 * 60} onChange={v => set(d, { ...slot, endTime: v })} />
                </Row>
              </View>
            )}
          </Card>
        )
      })}
      <Button title="Save availability" onPress={save} loading={saving} />
    </Screen>
  )
}
