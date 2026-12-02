import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@shared/context/AppContext'
import type { Habit } from '@shared/types'
import { Button, Card, Chip, Row, SectionTitle, Screen, TextField, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { colors, spacing } from '@/lib/theme'

interface DraftHabit { title: string; frequency: Habit['frequency']; duration: string; time: string }
const blank = (): DraftHabit => ({ title: '', frequency: 'daily', duration: '5', time: '' })

export default function NewGoal() {
  const router = useRouter()
  const toast = useToast()
  const { currentUser, addGoal, addHabit } = useApp()
  const [identity, setIdentity] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [drafts, setDrafts] = useState<DraftHabit[]>([blank()])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setDraft = (i: number, patch: Partial<DraftHabit>) => setDrafts(prev => prev.map((d, j) => (j === i ? { ...d, ...patch } : d)))

  const save = async () => {
    if (!currentUser) return
    if (!title.trim()) return setError('Give your goal a short title.')
    const habits = drafts.filter(d => d.title.trim())
    setError(null)
    setSaving(true)
    try {
      const goal = await addGoal({
        id: '',
        userId: currentUser.id,
        identity: identity.trim() || undefined,
        title: title.trim(),
        description: description.trim() || undefined,
        progress: 0,
        status: habits.length > 0 ? 'active' : 'draft'
      })
      if (!goal) return
      for (const d of habits) {
        await addHabit({
          id: '',
          goalId: goal.id,
          userId: currentUser.id,
          title: d.title.trim(),
          frequency: d.frequency,
          duration: Math.max(1, Number(d.duration) || 5),
          cue: { time: d.time.trim() || undefined },
          status: 'active',
          createdAt: '',
          updatedAt: ''
        })
      }
      toast.success(habits.length ? 'Goal created. Check in from Home each day.' : 'Goal saved as a draft. Add habits to make it active.')
      router.back()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <TextField label="Who are you becoming? (optional)" value={identity} onChangeText={setIdentity} placeholder="Someone who reads every day" hint="The identity this goal proves." />
      <TextField label="Goal" value={title} onChangeText={setTitle} placeholder="Read 12 books this year" />
      <TextField label="Why it matters (optional)" value={description} onChangeText={setDescription} multiline />

      <SectionTitle title="Tiny habits" />
      <Text style={[styles.muted, { marginBottom: spacing.md }]}>Make them so small you can’t say no: two minutes is plenty to start.</Text>
      {drafts.map((d, i) => (
        <Card key={i}>
          <Row style={{ justifyContent: 'space-between', marginBottom: spacing.sm }}>
            <Text style={styles.label}>Habit {i + 1}</Text>
            {drafts.length > 1 && (
              <Pressable onPress={() => setDrafts(prev => prev.filter((_, j) => j !== i))} accessibilityRole="button" accessibilityLabel={`Remove habit ${i + 1}`} hitSlop={8}>
                <Ionicons name="close" size={20} color={colors.textMuted} />
              </Pressable>
            )}
          </Row>
          <TextField label="What will you do?" value={d.title} onChangeText={t => setDraft(i, { title: t })} placeholder="Read one page" />
          <Row style={{ marginBottom: spacing.md }}>
            <Chip label="Daily" selected={d.frequency === 'daily'} onPress={() => setDraft(i, { frequency: 'daily' })} />
            <Chip label="Weekly" selected={d.frequency === 'weekly'} onPress={() => setDraft(i, { frequency: 'weekly' })} />
          </Row>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <TextField label="Minutes" value={d.duration} onChangeText={t => setDraft(i, { duration: t.replace(/[^0-9]/g, '') })} keyboardType="number-pad" />
            </View>
            <View style={{ flex: 2 }}>
              <TextField label="When (optional)" value={d.time} onChangeText={t => setDraft(i, { time: t })} placeholder="After breakfast" />
            </View>
          </Row>
        </Card>
      ))}
      <Button title="Add another habit" icon="add" variant="secondary" onPress={() => setDrafts(prev => [...prev, blank()])} style={{ marginBottom: spacing.lg }} />
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Button title="Save goal" onPress={save} loading={saving} />
    </Screen>
  )
}
