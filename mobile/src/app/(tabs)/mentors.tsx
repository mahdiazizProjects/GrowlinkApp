import { useCallback, useEffect, useMemo, useState } from 'react'
import { FlatList, Pressable, Text, TextInput, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import * as api from '@shared/data/api'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import type { User } from '@shared/types'
import { Avatar, Card, Chip, EmptyState, Loading, Row, styles } from '@/components/ui'
import { colors, radius, spacing } from '@/lib/theme'

export default function Mentors() {
  const router = useRouter()
  const { currentUser, savedMentorIds, toggleSavedMentor } = useApp()
  const [mentors, setMentors] = useState<User[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [skill, setSkill] = useState<string | null>(null)
  const [savedOnly, setSavedOnly] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      const list = await api.listMentors()
      setMentors(list.filter(m => m.id !== currentUser?.id))
      setError(null)
    } catch (e) {
      setError(errorMessage(e, 'Could not load mentors.'))
      setMentors([])
    }
  }, [currentUser?.id])

  useEffect(() => {
    let cancelled = false
    api.listMentors()
      .then(list => { if (!cancelled) { setMentors(list.filter(m => m.id !== currentUser?.id)); setError(null) } })
      .catch(e => { if (!cancelled) { setError(errorMessage(e, 'Could not load mentors.')); setMentors([]) } })
    return () => { cancelled = true }
  }, [currentUser?.id])

  const skills = useMemo(() => {
    const counts = new Map<string, number>()
    for (const m of mentors || []) for (const s of m.skills || []) counts.set(s, (counts.get(s) || 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([s]) => s)
  }, [mentors])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (mentors || []).filter(m =>
      (!savedOnly || savedMentorIds.includes(m.id)) &&
      (!skill || (m.skills || []).includes(skill)) &&
      (!q || [m.name, m.title, m.bio, m.location, ...(m.skills || [])].some(f => (f || '').toLowerCase().includes(q)))
    )
  }, [mentors, query, skill, savedOnly, savedMentorIds])

  if (mentors === null) return <Loading label="Finding mentors…" />

  return (
    <SafeAreaView style={styles.screen} edges={[]}>
      <FlatList
        data={visible}
        keyExtractor={m => m.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
        refreshing={refreshing}
        onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false) }}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md }}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search by name, skill or city"
                placeholderTextColor={colors.textFaint}
                accessibilityLabel="Search mentors"
                style={{ flex: 1, paddingVertical: 12, paddingHorizontal: spacing.sm, fontSize: 15, color: colors.text }}
              />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md }}>
              <Chip label="Saved" icon="heart" selected={savedOnly} onPress={() => setSavedOnly(v => !v)} />
              {skills.map(s => <Chip key={s} label={s} selected={skill === s} onPress={() => setSkill(skill === s ? null : s)} />)}
            </View>
            {error && <Text style={[styles.error, { marginTop: spacing.md }]}>{error}</Text>}
          </View>
        }
        ListEmptyComponent={<EmptyState icon="people-outline" title={mentors.length ? 'No mentors match' : 'No mentors yet'} message={mentors.length ? 'Try a different search or skill.' : 'New mentors are joining soon.'} />}
        renderItem={({ item: m }) => {
          const saved = savedMentorIds.includes(m.id)
          return (
            <Card onPress={() => router.push(`/mentors/${m.id}`)} accessibilityLabel={`${m.name}, ${m.title || 'mentor'}`}>
              <Row style={{ alignItems: 'flex-start' }} gap={12}>
                <Avatar name={m.name} uri={m.avatar} size={56} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.h2} numberOfLines={1}>{m.name}</Text>
                  {!!m.title && <Text style={styles.muted} numberOfLines={1}>{m.title}</Text>}
                  <Row style={{ marginTop: 4 }} gap={4}>
                    {m.rating ? (
                      <>
                        <Ionicons name="star" size={14} color={colors.gold} />
                        <Text style={[styles.muted, { color: colors.text, fontWeight: '600' }]}>{m.rating.toFixed(1)}</Text>
                        <Text style={styles.muted}>({m.reviewCount} {m.reviewCount === 1 ? 'review' : 'reviews'})</Text>
                      </>
                    ) : (
                      <Text style={styles.muted}>New mentor</Text>
                    )}
                    {!!m.location && <Text style={styles.muted} numberOfLines={1}> · {m.location}</Text>}
                  </Row>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {(m.skills || []).slice(0, 3).map(s => <Chip key={s} label={s} />)}
                  </View>
                </View>
                <Pressable onPress={() => toggleSavedMentor(m.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={saved ? `Remove ${m.name} from saved` : `Save ${m.name}`}>
                  <Ionicons name={saved ? 'heart' : 'heart-outline'} size={24} color={saved ? colors.danger : colors.textMuted} />
                </Pressable>
              </Row>
            </Card>
          )
        }}
      />
    </SafeAreaView>
  )
}
