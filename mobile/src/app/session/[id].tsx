import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useApp } from '@shared/context/AppContext'
import { getSessionDateTime } from '@shared/utils/sessionTime'
import { acceptCancellationUpdate, cancellationUpdate, isActiveSession, isWithin24h, needsFeedback, rejectCancellationUpdate } from '@shared/utils/sessionRules'
import { errorMessage } from '@shared/utils/errors'
import type { Session } from '@shared/types'
import { Avatar, Button, Card, EmptyState, InfoLine, Row, SectionTitle, Screen, StatusBadge, TextField, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { sessionWhen } from '@/lib/format'
import { colors, spacing } from '@/lib/theme'
import { useNow } from '@/lib/useNow'

/** Only web links can be opened or saved, so a stored value can never run a script or app link. */
function safeUrl(value?: string): string | null {
  if (!value) return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

export default function SessionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const toast = useToast()
  const { currentUser, sessions, venues, updateSession, getMentorSessionNotes, addMentorSessionNotes, updateMentorSessionNotes } = useApp()
  const session = sessions.find(s => s.id === id)
  const [busy, setBusy] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const [editingLink, setEditingLink] = useState(false)
  const [link, setLink] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)
  const now = useNow()
  const notes = session ? getMentorSessionNotes(session.id) : null
  const [summary, setSummary] = useState(notes?.summary ?? '')
  const [followUps, setFollowUps] = useState(notes?.followUps ?? '')

  if (!currentUser) return null
  if (!session) return <EmptyState icon="calendar-outline" title="Session not found" message="It may have been removed." />

  const me = currentUser
  const iAmMentor = session.mentorId === me.id
  const other = iAmMentor ? session.mentee : session.mentor
  const venue = session.venueId ? venues.find(v => v.id === session.venueId) : undefined
  const active = isActiveSession(session)
  const start = getSessionDateTime(session)
  const started = !!start && start.getTime() <= now
  const lateRequest = !!session.cancellationRequestedAt && session.status === 'CONFIRMED'
  const joinUrl = safeUrl(session.meetingLink)

  const run = async (key: string, updates: Partial<Session>, done: string) => {
    setBusy(key)
    try {
      await updateSession(session.id, updates)
      toast.success(done)
      return true
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update the session.'))
      return false
    } finally {
      setBusy(null)
    }
  }

  const confirmCancel = async () => {
    if (!reason.trim()) return
    const update = cancellationUpdate(session, iAmMentor ? 'mentor' : 'mentee', reason)
    const requested = update.status === 'CONFIRMED'
    if (await run('cancel', update, requested ? 'Cancellation requested. Your mentee needs to accept it.' : 'Session cancelled.')) {
      setCancelling(false)
      setReason('')
    }
  }

  const saveLink = async () => {
    const url = safeUrl(link)
    if (!url) return setLinkError('Paste a full link starting with https://')
    setLinkError(null)
    if (await run('link', { meetingLink: url }, 'Call link saved. Your mentee has been notified.')) setEditingLink(false)
  }

  const saveNotes = async () => {
    setBusy('notes')
    const data = { sessionId: session.id, mentorId: me.id, summary: summary.trim(), followUps: followUps.trim() }
    if (notes) await updateMentorSessionNotes(notes.id, data)
    else await addMentorSessionNotes({ ...data, id: '', createdAt: '', updatedAt: '' })
    setBusy(null)
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: other?.name ? `With ${other.name.split(' ')[0]}` : 'Session' }} />
      <Card>
        <Row gap={12}>
          <Avatar name={other?.name} uri={other?.avatar} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.muted}>{iAmMentor ? 'Mentee' : 'Mentor'}</Text>
            <Text style={styles.h2}>{other?.name || 'Unknown'}</Text>
          </View>
          <StatusBadge status={session.status} label={lateRequest ? 'Cancellation requested' : undefined} />
        </Row>
        <View style={{ marginTop: spacing.md }}>
          <InfoLine icon="time-outline" text={sessionWhen(session)} />
          <InfoLine icon={session.type === 'virtual' ? 'videocam-outline' : 'location-outline'} text={session.type === 'virtual' ? 'Video call' : venue ? `${venue.name}, ${[venue.address, venue.city].filter(Boolean).join(', ')}` : 'In person, venue to be confirmed'} />
        </View>
        {!!session.topic && (
          <>
            <Text style={[styles.label, { marginTop: spacing.md }]}>Topic</Text>
            <Text style={styles.body}>{session.topic}</Text>
          </>
        )}
        {session.status === 'CANCELLED' && !!session.cancellationReason && (
          <Text style={[styles.muted, { marginTop: spacing.md }]}>Cancelled{session.cancelledBy ? ` by ${session.cancelledBy}` : ''}: {session.cancellationReason}</Text>
        )}
      </Card>

      {/* Late cancellation request from the mentor */}
      {lateRequest && (
        <Card style={{ backgroundColor: colors.warningLight, borderColor: colors.gold }}>
          <Text style={[styles.body, { fontWeight: '600' }]}>
            {iAmMentor ? 'You asked to cancel this session.' : `${other?.name || 'Your mentor'} asked to cancel this session.`}
          </Text>
          {!!session.cancellationReason && <Text style={[styles.body, { marginTop: 4 }]}>Reason: {session.cancellationReason}</Text>}
          {iAmMentor ? (
            <Text style={[styles.muted, { marginTop: spacing.sm }]}>Waiting for your mentee to accept or refuse.</Text>
          ) : (
            <Row style={{ marginTop: spacing.md }}>
              <Button small title="Accept" variant="secondary" loading={busy === 'accept'} disabled={!!busy} onPress={() => run('accept', acceptCancellationUpdate(session), 'Session cancelled.')} style={{ flex: 1 }} />
              <Button small title="Keep the session" loading={busy === 'reject'} disabled={!!busy} onPress={() => run('reject', rejectCancellationUpdate(), 'The session is still on.')} style={{ flex: 1 }} />
            </Row>
          )}
        </Card>
      )}

      {/* Video call link */}
      {session.type === 'virtual' && active && (
        <Card>
          <Text style={styles.h2}>Video call</Text>
          {joinUrl && !editingLink && (
            <Button title="Join call" icon="videocam" onPress={() => Linking.openURL(joinUrl)} style={{ marginTop: spacing.md }} />
          )}
          {!joinUrl && !editingLink && (
            <Text style={[styles.muted, { marginTop: 4 }]}>
              {iAmMentor ? 'Add your Google Meet, Zoom or Teams link so your mentee can join.' : 'Your mentor will add the call link here before the session.'}
            </Text>
          )}
          {iAmMentor && !editingLink && (
            <Button small variant="ghost" title={joinUrl ? 'Change link' : 'Add link'} onPress={() => { setLink(session.meetingLink || ''); setEditingLink(true) }} style={{ alignSelf: 'flex-start', marginTop: 4 }} />
          )}
          {editingLink && (
            <View style={{ marginTop: spacing.md }}>
              <TextField label="Call link" value={link} onChangeText={setLink} autoCapitalize="none" keyboardType="url" placeholder="https://meet.google.com/abc-defg-hij" error={linkError} />
              <Row>
                <Button small title="Save link" onPress={saveLink} loading={busy === 'link'} style={{ flex: 1 }} />
                <Button small title="Cancel" variant="secondary" onPress={() => setEditingLink(false)} style={{ flex: 1 }} />
              </Row>
            </View>
          )}
        </Card>
      )}

      {/* Actions */}
      <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
        {iAmMentor && session.status === 'PENDING' && active && (
          <Button title="Approve request" icon="checkmark" variant="success" loading={busy === 'approve'} disabled={!!busy} onPress={() => run('approve', { status: 'CONFIRMED' }, 'Session confirmed. Your mentee has been notified.')} />
        )}
        {iAmMentor && session.status === 'CONFIRMED' && !lateRequest && (
          <Button title="Mark as completed" icon="checkmark-done" variant={started ? 'primary' : 'secondary'} loading={busy === 'complete'} disabled={!!busy} onPress={() => run('complete', { status: 'COMPLETED' }, 'Marked complete. Your mentee can now leave feedback.')} />
        )}
        {needsFeedback(session, me.id) && (
          <Button title="Leave feedback" icon="star" onPress={() => router.push(`/feedback/${session.id}`)} />
        )}
        {session.status === 'COMPLETED' && session.feedbackSubmitted && !iAmMentor && (
          <Text style={[styles.muted, { textAlign: 'center' }]}>Thanks, your feedback was sent.</Text>
        )}
        {active && !lateRequest && !cancelling && (
          <Button
            title={iAmMentor ? (session.status === 'PENDING' ? 'Decline request' : 'Cancel session') : session.status === 'PENDING' ? 'Withdraw request' : 'Cancel session'}
            variant="secondary"
            icon="close"
            onPress={() => setCancelling(true)}
          />
        )}
      </View>

      {cancelling && (
        <Card style={{ marginTop: spacing.md }}>
          <Text style={[styles.muted, { marginBottom: spacing.md }]}>
            {iAmMentor && session.status === 'CONFIRMED' && isWithin24h(session, now)
              ? 'It is less than 24 hours away, so your mentee must agree before it is cancelled.'
              : `${other?.name || 'The other person'} will be notified in the app.`}
          </Text>
          <TextField label="Reason" value={reason} onChangeText={setReason} multiline maxLength={300} />
          <Row>
            <Button small title="Confirm" variant="danger" onPress={confirmCancel} loading={busy === 'cancel'} disabled={!reason.trim()} style={{ flex: 1 }} />
            <Button small title="Back" variant="secondary" onPress={() => setCancelling(false)} style={{ flex: 1 }} />
          </Row>
        </Card>
      )}

      {/* Private mentor notes */}
      {iAmMentor && (session.status === 'COMPLETED' || session.status === 'CONFIRMED') && (
        <>
          <SectionTitle title="Your private notes" />
          <Card>
            <TextField label="Summary" value={summary} onChangeText={setSummary} multiline placeholder="What did you cover?" />
            <TextField label="Follow-ups" value={followUps} onChangeText={setFollowUps} multiline placeholder="What should they try before next time?" />
            <Button small title="Save notes" variant="secondary" onPress={saveNotes} loading={busy === 'notes'} disabled={!summary.trim() && !followUps.trim()} />
          </Card>
        </>
      )}
    </Screen>
  )
}
