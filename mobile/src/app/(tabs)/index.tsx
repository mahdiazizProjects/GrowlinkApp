import { useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { Tabs, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@shared/context/AppContext'
import { getSessionDateTime } from '@shared/utils/sessionTime'
import { toLocalDateString } from '@shared/utils/availability'
import { currentStreak } from '@shared/utils/badges'
import { cancellationUpdate, isActiveSession, needsFeedback } from '@shared/utils/sessionRules'
import { errorMessage } from '@shared/utils/errors'
import type { Session } from '@shared/types'
import { Avatar, Button, Card, EmptyState, Row, SectionTitle, Screen, styles } from '@/components/ui'
import { SessionCard } from '@/components/SessionCard'
import { useToast } from '@/components/Toast'
import { firstName, isMentee, isMentor } from '@/lib/roles'
import { sessionWhen } from '@/lib/format'
import { colors, spacing } from '@/lib/theme'
import { useNow } from '@/lib/useNow'

function Bell() {
  const router = useRouter()
  const { currentUser, getUnreadNotificationCount } = useApp()
  const unread = currentUser ? getUnreadNotificationCount(currentUser.id) : 0
  return (
    <Pressable
      onPress={() => router.push('/notifications')}
      accessibilityRole="button"
      accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      style={{ marginRight: spacing.lg, padding: 4 }}
      hitSlop={8}
    >
      <Ionicons name="notifications-outline" size={24} color={colors.text} />
      {unread > 0 && (
        <View style={{ position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
          <Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      )}
    </Pressable>
  )
}

function RequestCard({ session }: { session: Session }) {
  const router = useRouter()
  const { updateSession } = useApp()
  const toast = useToast()
  const [busy, setBusy] = useState<'approve' | 'decline' | null>(null)
  const act = async (kind: 'approve' | 'decline') => {
    setBusy(kind)
    try {
      if (kind === 'approve') await updateSession(session.id, { status: 'CONFIRMED' })
      else await updateSession(session.id, cancellationUpdate(session, 'mentor', 'Declined by mentor'))
      toast.success(kind === 'approve' ? 'Session confirmed.' : 'Request declined.')
    } catch (e) {
      toast.error(errorMessage(e, 'Could not update the request.'))
    } finally {
      setBusy(null)
    }
  }
  return (
    <Card onPress={() => router.push(`/session/${session.id}`)} accessibilityLabel={`Request from ${session.mentee?.name || 'a mentee'}`}>
      <Row gap={12}>
        <Avatar name={session.mentee?.name} uri={session.mentee?.avatar} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={styles.h2}>{session.mentee?.name || 'A mentee'}</Text>
          <Text style={styles.muted}>{sessionWhen(session)}</Text>
          {!!session.topic && <Text style={styles.muted} numberOfLines={2}>“{session.topic}”</Text>}
        </View>
      </Row>
      <Row style={{ marginTop: spacing.md }}>
        <Button small title="Approve" variant="success" icon="checkmark" onPress={() => act('approve')} loading={busy === 'approve'} disabled={!!busy} style={{ flex: 1 }} />
        <Button small title="Decline" variant="secondary" onPress={() => act('decline')} loading={busy === 'decline'} disabled={!!busy} style={{ flex: 1 }} />
      </Row>
    </Card>
  )
}

export default function Home() {
  const router = useRouter()
  const { currentUser, sessions, habits, habitCompletions, goals, toggleHabitCompletion, mentorshipRequests, respondToMentorshipRequest, refreshCurrentUser } = useApp()
  const me = currentUser!
  const now = useNow()
  const today = toLocalDateString(new Date(now))

  const upcoming = useMemo(() => sessions
    .filter(s => isActiveSession(s) && (getSessionDateTime(s)?.getTime() ?? 0) > now - 60 * 60000)
    .sort((a, b) => (getSessionDateTime(a)?.getTime() ?? 0) - (getSessionDateTime(b)?.getTime() ?? 0)), [sessions, now])

  const requests = upcoming.filter(s => s.mentorId === me.id && s.status === 'PENDING')
  const next = upcoming.find(s => s.status === 'CONFIRMED')
  const feedbackDue = sessions.filter(s => needsFeedback(s, me.id))
  const pendingMentorships = mentorshipRequests.filter(r => r.mentorId === me.id && r.status === 'PENDING')
  const activeGoalIds = new Set(goals.filter(g => g.status === 'active').map(g => g.id))
  const todaysHabits = habits.filter(h => h.status === 'active' && h.frequency === 'daily' && activeGoalIds.has(h.goalId))
  const doneToday = new Set(habitCompletions.filter(c => c.date === today && c.completed).map(c => c.habitId))
  const streak = currentStreak(habitCompletions.filter(c => c.completed).map(c => c.date))

  return (
    <Screen onRefresh={async () => { await refreshCurrentUser() }}>
      <Tabs.Screen options={{ headerTitle: 'GrowLink', headerRight: () => <Bell /> }} />
      <Text style={styles.title}>Hi {firstName(me.name)} 👋</Text>
      <Text style={[styles.muted, { marginBottom: spacing.md }]}>
        {isMentor(me) && requests.length > 0
          ? `${requests.length} session request${requests.length > 1 ? 's' : ''} waiting for you.`
          : 'Here is what is next on your growth journey.'}
      </Text>

      {!me.title && !me.bio && (
        <Card onPress={() => router.push('/profile-edit')} accessibilityLabel="Complete your profile" style={{ backgroundColor: colors.primaryLight, borderColor: colors.primary }}>
          <Row>
            <Ionicons name="person-circle-outline" size={24} color={colors.primaryDark} />
            <Text style={[styles.body, { flex: 1 }]}>Complete your profile: choose whether you mentor, and tell people a bit about yourself.</Text>
          </Row>
        </Card>
      )}

      {isMentor(me) && requests.length > 0 && (
        <>
          <SectionTitle title="Session requests" />
          {requests.map(s => <RequestCard key={s.id} session={s} />)}
        </>
      )}

      {pendingMentorships.length > 0 && (
        <>
          <SectionTitle title="Mentorship requests" />
          {pendingMentorships.map(r => (
            <Card key={r.id}>
              <Text style={styles.body} numberOfLines={4}>“{r.message}”</Text>
              <Row style={{ marginTop: spacing.md }}>
                <Button small title="Accept" variant="success" onPress={() => respondToMentorshipRequest(r.id, 'ACCEPTED')} style={{ flex: 1 }} />
                <Button small title="Decline" variant="secondary" onPress={() => respondToMentorshipRequest(r.id, 'DECLINED')} style={{ flex: 1 }} />
              </Row>
            </Card>
          ))}
        </>
      )}

      {feedbackDue.length > 0 && (
        <Card style={{ backgroundColor: colors.goldLight, borderColor: colors.gold }} onPress={() => router.push(`/feedback/${feedbackDue[0].id}`)} accessibilityLabel="Leave feedback">
          <Row>
            <Ionicons name="star" size={22} color={colors.gold} />
            <Text style={[styles.body, { flex: 1 }]}>How was your session with {feedbackDue[0].mentor?.name || 'your mentor'}? Tap to leave feedback.</Text>
          </Row>
        </Card>
      )}

      <SectionTitle title="Next session" />
      {next ? (
        <SessionCard session={next} viewerId={me.id} />
      ) : (
        <Card>
          <EmptyState
            icon="calendar-outline"
            title="Nothing booked yet"
            message={isMentee(me) ? 'Find a mentor and book your first session.' : 'Mentees will appear here once they book you.'}
            action={isMentee(me) ? <Button title="Find a mentor" onPress={() => router.push('/mentors')} /> : <Button title="Set my availability" variant="secondary" onPress={() => router.push('/availability')} />}
          />
        </Card>
      )}

      {isMentee(me) && (
        <>
          <SectionTitle title="Today's habits" action={streak > 0 ? <Text style={[styles.muted, { color: colors.warning, fontWeight: '700' }]}>🔥 {streak}-day streak</Text> : undefined} />
          {todaysHabits.length === 0 ? (
            <Card>
              <EmptyState icon="leaf-outline" title="No daily habits yet" message="Create a goal and add small daily habits to build momentum." action={<Button title="Create a goal" variant="secondary" onPress={() => router.push('/goal-new')} />} />
            </Card>
          ) : (
            <Card>
              {todaysHabits.map(h => {
                const done = doneToday.has(h.id)
                return (
                  <Pressable
                    key={h.id}
                    onPress={() => toggleHabitCompletion(h.id, today)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                    accessibilityLabel={h.title}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 10 }}
                  >
                    <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={done ? colors.success : colors.textFaint} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.body, done && { color: colors.textMuted, textDecorationLine: 'line-through' }]}>{h.title}</Text>
                      {!!h.duration && <Text style={styles.muted}>{h.duration} min{h.cue?.time ? ` · ${h.cue.time}` : ''}</Text>}
                    </View>
                  </Pressable>
                )
              })}
            </Card>
          )}
        </>
      )}

      <SectionTitle title="Explore" />
      <Row>
        <Button title="Events" icon="calendar-number-outline" variant="secondary" onPress={() => router.push('/events')} style={{ flex: 1 }} />
        {isMentee(me) && <Button title="Mentors" icon="people-outline" variant="secondary" onPress={() => router.push('/mentors')} style={{ flex: 1 }} />}
      </Row>
    </Screen>
  )
}
