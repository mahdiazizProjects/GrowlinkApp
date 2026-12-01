import { Alert, Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@shared/context/AppContext'
import { toLocalDateString } from '@shared/utils/availability'
import { currentStreak, longestStreak } from '@shared/utils/badges'
import type { Goal } from '@shared/types'
import { Button, Card, EmptyState, Row, SectionTitle, Screen, styles } from '@/components/ui'
import { colors, spacing } from '@/lib/theme'

/** The last seven local dates, oldest first. */
function lastWeek(): { date: string; label: string }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { date: toLocalDateString(d), label: d.toLocaleDateString(undefined, { weekday: 'narrow' }) }
  })
}

export default function Growth() {
  const router = useRouter()
  const { goals, habits, habitCompletions, badges, toggleHabitCompletion, removeGoal, updateGoal } = useApp()
  const week = lastWeek()
  const done = new Set(habitCompletions.filter(c => c.completed).map(c => `${c.habitId}|${c.date}`))
  const dates = habitCompletions.filter(c => c.completed).map(c => c.date)
  const visibleGoals = goals.filter(g => g.status !== 'archived')

  const confirmDelete = (goal: Goal) =>
    Alert.alert('Delete goal?', `"${goal.title}" and its habits and check-ins will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeGoal(goal.id) }
    ])

  return (
    <Screen>
      <Row style={{ marginBottom: spacing.md }}>
        <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }}>
          <Text style={[styles.title, { color: colors.warning }]}>🔥 {currentStreak(dates)}</Text>
          <Text style={styles.muted}>Current streak</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }}>
          <Text style={styles.title}>{longestStreak(dates)}</Text>
          <Text style={styles.muted}>Best streak</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }}>
          <Text style={styles.title}>{dates.length}</Text>
          <Text style={styles.muted}>Check-ins</Text>
        </Card>
      </Row>

      <SectionTitle title="My goals" action={<Button small title="New goal" icon="add" variant="ghost" onPress={() => router.push('/goal-new')} />} />
      {visibleGoals.length === 0 && (
        <EmptyState
          icon="leaf-outline"
          title="Start with who you want to become"
          message="A goal is an identity (“I am someone who reads daily”) plus tiny habits that prove it."
          action={<Button title="Create my first goal" onPress={() => router.push('/goal-new')} />}
        />
      )}
      {visibleGoals.map(goal => {
        const goalHabits = habits.filter(h => h.goalId === goal.id)
        return (
          <Card key={goal.id}>
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                {!!goal.identity && <Text style={[styles.muted, { color: colors.primaryDark, fontWeight: '600' }]}>{goal.identity}</Text>}
                <Text style={styles.h2}>{goal.title}</Text>
                {goal.status === 'completed' && <Text style={[styles.muted, { color: colors.success }]}>Completed 🎉</Text>}
              </View>
              <Pressable onPress={() => confirmDelete(goal)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Delete ${goal.title}`}>
                <Ionicons name="trash-outline" size={20} color={colors.textFaint} />
              </Pressable>
            </Row>
            {goalHabits.length === 0 && <Text style={[styles.muted, { marginTop: spacing.sm }]}>No habits yet.</Text>}
            {goalHabits.map(h => (
              <View key={h.id} style={{ marginTop: spacing.md }}>
                <Text style={styles.body}>{h.title}</Text>
                <Text style={styles.muted}>{h.frequency === 'daily' ? 'Daily' : 'Weekly'}{h.duration ? ` · ${h.duration} min` : ''}</Text>
                <Row style={{ marginTop: 6, justifyContent: 'space-between' }} gap={4}>
                  {week.map(d => {
                    const checked = done.has(`${h.id}|${d.date}`)
                    return (
                      <Pressable
                        key={d.date}
                        onPress={() => toggleHabitCompletion(h.id, d.date)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked }}
                        accessibilityLabel={`${h.title} on ${d.date}`}
                        style={{ alignItems: 'center', flex: 1 }}
                      >
                        <Text style={[styles.muted, { fontSize: 11 }]}>{d.label}</Text>
                        <Ionicons name={checked ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={checked ? colors.success : colors.border} />
                      </Pressable>
                    )
                  })}
                </Row>
              </View>
            ))}
            {goal.status !== 'completed' && goalHabits.length > 0 && (
              <Button small variant="ghost" title="Mark goal achieved" icon="trophy-outline" onPress={() => updateGoal(goal.id, { status: 'completed', progress: 100 })} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} />
            )}
          </Card>
        )
      })}

      <SectionTitle title="Badges" />
      {badges.length === 0 ? (
        <Text style={styles.muted}>Check in on a habit to earn your first badge.</Text>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {badges.map(b => (
            <Card key={b.id} style={{ width: '48%', alignItems: 'center', marginBottom: 0 }}>
              <Text style={{ fontSize: 30 }}>{b.icon}</Text>
              <Text style={[styles.body, { fontWeight: '700', textAlign: 'center' }]}>{b.title}</Text>
              <Text style={[styles.muted, { textAlign: 'center' }]}>{b.description}</Text>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  )
}
