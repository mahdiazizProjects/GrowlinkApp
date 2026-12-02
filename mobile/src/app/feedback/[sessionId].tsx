import { useState } from 'react'
import { Switch, Text, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useApp } from '@shared/context/AppContext'
import { Button, Card, EmptyState, Row, Screen, Stars, TextField, styles } from '@/components/ui'
import { colors, spacing } from '@/lib/theme'

export default function Feedback() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>()
  const router = useRouter()
  const { currentUser, sessions, addSessionFeedback } = useApp()
  const session = sessions.find(s => s.id === sessionId)
  const [rating, setRating] = useState(0)
  const [growthArea, setGrowthArea] = useState('')
  const [growthIdea, setGrowthIdea] = useState('')
  const [wentWell, setWentWell] = useState('')
  const [improve, setImprove] = useState('')
  const [comments, setComments] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!session || !currentUser) return <EmptyState icon="star-outline" title="Session not found" />
  if (session.feedbackSubmitted) return <EmptyState icon="checkmark-circle-outline" title="Feedback already sent" message="Thanks for helping your mentor grow." />

  const submit = async () => {
    if (rating === 0) return setError('Choose a rating from 1 to 5 stars.')
    if (!wentWell.trim() || !improve.trim()) return setError('Please fill in what went well and what could improve.')
    setError(null)
    setSaving(true)
    const ok = await addSessionFeedback({
      id: '',
      sessionId: session.id,
      menteeId: currentUser.id,
      mentorId: session.mentorId,
      rating,
      growthArea: growthArea.trim(),
      growthIdea: growthIdea.trim(),
      whatWentWell: wentWell.trim(),
      whatToImprove: improve.trim(),
      additionalComments: comments.trim() || undefined,
      isAnonymous: anonymous,
      createdAt: '',
      updatedAt: ''
    })
    setSaving(false)
    if (ok) router.back()
  }

  return (
    <Screen>
      <Text style={[styles.body, { marginBottom: spacing.md }]}>How was your session with {session.mentor?.name || 'your mentor'}?</Text>
      <Card style={{ alignItems: 'center' }}>
        <Stars value={rating} onChange={setRating} size={36} />
        <Text style={[styles.muted, { marginTop: spacing.sm }]}>{rating ? `${rating} of 5` : 'Tap a star'}</Text>
      </Card>
      <TextField label="What went well?" value={wentWell} onChangeText={setWentWell} multiline />
      <TextField label="What could be better?" value={improve} onChangeText={setImprove} multiline />
      <TextField label="One area you grew in (optional)" value={growthArea} onChangeText={setGrowthArea} placeholder="e.g. Interview confidence" />
      <TextField label="An idea you'll try next (optional)" value={growthIdea} onChangeText={setGrowthIdea} placeholder="e.g. Practice two mock interviews" />
      <TextField label="Anything else? (optional)" value={comments} onChangeText={setComments} multiline />
      <Row style={{ justifyContent: 'space-between', marginBottom: spacing.lg }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.body}>Send anonymously</Text>
          <Text style={styles.muted}>Your mentor won’t see your name on this feedback.</Text>
        </View>
        <Switch value={anonymous} onValueChange={setAnonymous} trackColor={{ true: colors.primary }} accessibilityLabel="Send anonymously" />
      </Row>
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Button title="Submit feedback" onPress={submit} loading={saving} />
    </Screen>
  )
}
