import { useState } from 'react'
import { Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import * as api from '@shared/data/api'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import { Button, Chip, Screen, TextField, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { spacing } from '@/lib/theme'

type Role = 'MENTEE' | 'MENTOR' | 'BOTH'
const ROLES: { value: Role; label: string }[] = [
  { value: 'MENTEE', label: 'Find a mentor' },
  { value: 'MENTOR', label: 'Mentor others' },
  { value: 'BOTH', label: 'Both' }
]

export default function ProfileEdit() {
  const router = useRouter()
  const toast = useToast()
  const { currentUser, setCurrentUser } = useApp()
  const me = currentUser!
  const [name, setName] = useState(me.name)
  const [title, setTitle] = useState(me.title || '')
  const [bio, setBio] = useState(me.bio || '')
  const [location, setLocation] = useState(me.location || '')
  const [skills, setSkills] = useState((me.skills || []).join(', '))
  const [avatar, setAvatar] = useState(me.avatar || '')
  const [role, setRole] = useState<Role>(((me.role || 'MENTEE').toString().toUpperCase() as Role) || 'MENTEE')
  const mentoring = role !== 'MENTEE'
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    if (!name.trim()) return setError('Your name cannot be empty.')
    if (avatar.trim() && !/^https:\/\//i.test(avatar.trim())) return setError('The photo link must start with https://')
    setError(null)
    setSaving(true)
    try {
      const updated = await api.updateUser(me.id, {
        name: name.trim(),
        title: title.trim(),
        bio: bio.trim(),
        location: location.trim(),
        skills: skills.split(',').map(s => s.trim()).filter(Boolean),
        avatar: avatar.trim(),
        role
      })
      if (updated) setCurrentUser(updated)
      toast.success('Profile updated.')
      router.back()
    } catch (e) {
      setError(errorMessage(e, 'Could not save your profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <TextField label="Name" value={name} onChangeText={setName} autoComplete="name" />
      <Text style={styles.label}>I want to</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg }} accessibilityRole="radiogroup">
        {ROLES.map(r => <Chip key={r.value} label={r.label} selected={role === r.value} onPress={() => setRole(r.value)} />)}
      </View>
      <TextField label="Headline" value={title} onChangeText={setTitle} placeholder={mentoring ? 'Senior Product Designer' : 'Aspiring data analyst'} />
      <TextField label="About you" value={bio} onChangeText={setBio} multiline maxLength={600} />
      <TextField label="City" value={location} onChangeText={setLocation} placeholder="Kelowna, BC" />
      <TextField label={mentoring ? 'I can help with' : 'Interests'} value={skills} onChangeText={setSkills} placeholder="Product design, Interviews, Leadership" hint="Separate with commas." />
      <TextField label="Photo link (optional)" value={avatar} onChangeText={setAvatar} autoCapitalize="none" keyboardType="url" placeholder="https://…" />
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Button title="Save" onPress={save} loading={saving} />
    </Screen>
  )
}
