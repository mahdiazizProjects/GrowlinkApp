import type { ColorValue } from 'react-native'
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useApp } from '@shared/context/AppContext'
import { isMentee, isMentor } from '@/lib/roles'
import { colors } from '@/lib/theme'

const icon = (name: keyof typeof Ionicons.glyphMap) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />
  }

export default function TabsLayout() {
  const { currentUser, sessions } = useApp()
  const mentee = isMentee(currentUser)
  const mentor = isMentor(currentUser)
  const waiting = currentUser
    ? sessions.filter(s => s.mentorId === currentUser.id && s.status === 'PENDING' && !s.cancelledAt).length
    : 0
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        headerTitleStyle: { fontWeight: '700' }
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="mentors" options={{ title: 'Mentors', tabBarIcon: icon('people-outline'), href: mentee ? undefined : null }} />
      <Tabs.Screen
        name="sessions"
        options={{ title: 'Sessions', tabBarIcon: icon('calendar-outline'), tabBarBadge: mentor && waiting > 0 ? waiting : undefined }}
      />
      <Tabs.Screen name="growth" options={{ title: 'Growth', tabBarIcon: icon('leaf-outline'), href: mentee ? undefined : null }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: icon('person-circle-outline') }} />
    </Tabs>
  )
}
