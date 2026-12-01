import { useState } from 'react'
import { Text } from 'react-native'
import { useRouter } from 'expo-router'
import * as api from '@shared/data/api'
import { useApp } from '@shared/context/AppContext'
import { errorMessage } from '@shared/utils/errors'
import { Button, Screen, TextField, styles } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { isMentor } from '@/lib/roles'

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
        avatar: avatar.trim()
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
      <TextField label="Headline" value={title} onChangeText={setTitle} placeholder={isMentor(me) ? 'Senior Product Designer' : 'Aspiring data analyst'} />
      <TextField label="About you" value={bio} onChangeText={setBio} multiline maxLength={600} />
      <TextField label="City" value={location} onChangeText={setLocation} placeholder="Kelowna, BC" />
      <TextField label={isMentor(me) ? 'I can help with' : 'Interests'} value={skills} onChangeText={setSkills} placeholder="Product design, Interviews, Leadership" hint="Separate with commas." />
      <TextField label="Photo link (optional)" value={avatar} onChangeText={setAvatar} autoCapitalize="none" keyboardType="url" placeholder="https://…" />
      {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <Button title="Save" onPress={save} loading={saving} />
    </Screen>
  )
}
