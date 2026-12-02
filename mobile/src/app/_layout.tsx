// Must stay first: wires storage and the backend into the shared code before it loads.
import { prepareData } from '@/lib/setup'
import { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AppProvider, useApp } from '@shared/context/AppContext'
import { ToastProvider, useToast } from '@/components/Toast'
import { Loading } from '@/components/ui'
import { colors } from '@/lib/theme'

function Navigator() {
  const { currentUser, authLoading } = useApp()
  if (authLoading) return <Loading label="Starting GrowLink…" />
  const signedIn = !!currentUser
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
        <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="mentors/[id]" options={{ title: 'Mentor' }} />
        <Stack.Screen name="book/[mentorId]" options={{ title: 'Book a session' }} />
        <Stack.Screen name="session/[id]" options={{ title: 'Session' }} />
        <Stack.Screen name="feedback/[sessionId]" options={{ title: 'Leave feedback', presentation: 'modal' }} />
        <Stack.Screen name="goal-new" options={{ title: 'New goal', presentation: 'modal' }} />
        <Stack.Screen name="profile-edit" options={{ title: 'Edit profile' }} />
        <Stack.Screen name="availability" options={{ title: 'My availability' }} />
        <Stack.Screen name="events" options={{ title: 'Events' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="delete-account" options={{ title: 'Delete account' }} />
      </Stack.Protected>
    </Stack>
  )
}

function Providers() {
  const toast = useToast()
  return (
    <AppProvider notifier={toast}>
      <Navigator />
    </AppProvider>
  )
}

export default function RootLayout() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    prepareData().finally(() => setReady(true))
  }, [])
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <ToastProvider>{ready ? <Providers /> : <Loading label="Starting GrowLink…" />}</ToastProvider>
    </SafeAreaProvider>
  )
}
