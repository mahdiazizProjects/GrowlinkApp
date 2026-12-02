import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import * as api from '@shared/data/api'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import type { User } from '@shared/types'
import { Avatar, Button, Card, Chip, EmptyState, Loading, Row, SectionTitle, Screen, TextField, styles } from '@/components/ui'
import { colors, spacing } from '@/lib/theme'

export default function MentorProfile() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { currentUser, savedMentorIds, toggleSavedMentor, requestMentorship, mentorshipRequests } = useApp()
  const [mentor, setMentor] = useState<User | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [writing, setWriting] = useState(false)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([api.getUser(id), api.getMentorRating(id).catch(() => null)])
      .then(([user, rating]) => {
        if (cancelled) return
        setMentor(user && rating ? { ...user, rating: rating.rating, reviewCount: rating.count } : user)
      })
      .catch(e => { if (!cancelled) { setError(errorMessage(e, 'Could not load this mentor.')); setMentor(null) } })
    return () => { cancelled = true }
  }, [id])

  if (mentor === undefined) return <Loading />
  if (!mentor) return <EmptyState icon="person-outline" title="Mentor not found" message={error ?? 'This profile may have been removed.'} />

  const saved = savedMentorIds.includes(mentor.id)
  const pending = mentorshipRequests.find(r => r.mentorId === mentor.id && r.menteeId === currentUser?.id && r.status === 'PENDING')
  const isSelf = currentUser?.id === mentor.id

  const send = async () => {
    setSending(true)
    const ok = await requestMentorship(mentor, message.trim())
    setSending(false)
    if (ok) setWriting(false)
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: mentor.name }} />
      <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
        <Avatar name={mentor.name} uri={mentor.avatar} size={96} />
        <Text style={[styles.title, { marginTop: spacing.md, textAlign: 'center' }]}>{mentor.name}</Text>
        {!!mentor.title && <Text style={[styles.muted, { fontSize: 15 }]}>{mentor.title}</Text>}
        <Row style={{ marginTop: spacing.sm }} gap={6}>
          {mentor.rating ? (
            <>
              <Ionicons name="star" size={16} color={colors.gold} />
              <Text style={[styles.body, { fontWeight: '700' }]}>{mentor.rating.toFixed(1)}</Text>
              <Text style={styles.muted}>({mentor.reviewCount} {mentor.reviewCount === 1 ? 'review' : 'reviews'})</Text>
            </>
          ) : <Text style={styles.muted}>New mentor, no reviews yet</Text>}
        </Row>
        {!!mentor.location && (
          <Row style={{ marginTop: 4 }} gap={4}>
            <Ionicons name="location-outline" size={14} color={colors.textMuted} />
            <Text style={styles.muted}>{mentor.location}</Text>
          </Row>
        )}
      </View>

      {!isSelf && (
        <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
          <Button title="Book a session" icon="calendar" onPress={() => router.push(`/book/${mentor.id}`)} />
          <Row>
            <Button title={saved ? 'Saved' : 'Save'} icon={saved ? 'heart' : 'heart-outline'} variant="secondary" onPress={() => toggleSavedMentor(mentor.id)} style={{ flex: 1 }} />
            <Button title={pending ? 'Request sent' : 'Ask to mentor me'} icon="chatbubble-ellipses-outline" variant="secondary" disabled={!!pending} onPress={() => { setMessage(`Hi ${mentor.name.split(' ')[0]}! I'd love your mentorship with ${(mentor.skills || [])[0] || 'my goals'}.`); setWriting(true) }} style={{ flex: 1 }} />
          </Row>
        </View>
      )}

      {writing && (
        <Card>
          <TextField label="Your message" value={message} onChangeText={setMessage} multiline maxLength={1000} />
          <Row>
            <Button title="Send request" onPress={send} loading={sending} disabled={!message.trim()} style={{ flex: 1 }} />
            <Button title="Cancel" variant="secondary" onPress={() => setWriting(false)} style={{ flex: 1 }} />
          </Row>
        </Card>
      )}

      {!!mentor.bio && (
        <>
          <SectionTitle title="About" />
          <Card><Text style={styles.body}>{mentor.bio}</Text></Card>
        </>
      )}

      {(mentor.skills || []).length > 0 && (
        <>
          <SectionTitle title="Can help with" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {(mentor.skills || []).map(s => <Chip key={s} label={s} />)}
          </View>
        </>
      )}
    </Screen>
  )
}
