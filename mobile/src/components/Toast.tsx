import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { consoleNotifier, type Notifier } from '@shared/utils/errors'
import { colors, radius, spacing } from '@/lib/theme'

type Kind = 'success' | 'error' | 'info'
interface Item { id: number; kind: Kind; message: string }

const ToastContext = createContext<Notifier>(consoleNotifier)

export const useToast = () => useContext(ToastContext)

const ICON: Record<Kind, { name: keyof typeof Ionicons.glyphMap; color: string; bg: string }> = {
  success: { name: 'checkmark-circle', color: colors.success, bg: '#f0fdf4' },
  error: { name: 'alert-circle', color: colors.danger, bg: '#fef2f2' },
  info: { name: 'information-circle', color: colors.primary, bg: '#fff' }
}

/** Short messages shown at the bottom of the screen; the shared app state reports through it. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([])
  const nextId = useRef(1)
  const insets = useSafeAreaInsets()

  const dismiss = useCallback((id: number) => setItems(prev => prev.filter(i => i.id !== id)), [])
  const push = useCallback((kind: Kind, message: string) => {
    const id = nextId.current++
    setItems(prev => [...prev.slice(-2), { id, kind, message }])
    setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3500)
  }, [dismiss])

  const api = useMemo<Notifier>(() => ({
    success: m => push('success', m),
    error: m => push('error', m),
    info: m => push('info', m)
  }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <View pointerEvents="box-none" style={[styles.stack, { bottom: insets.bottom + 72 }]} accessibilityLiveRegion="polite">
        {items.map(item => {
          const icon = ICON[item.kind]
          return (
            <Pressable key={item.id} onPress={() => dismiss(item.id)} style={[styles.toast, { backgroundColor: icon.bg }]} accessibilityRole="alert">
              <Ionicons name={icon.name} size={20} color={icon.color} />
              <Text style={styles.text}>{item.message}</Text>
            </Pressable>
          )
        })}
      </View>
    </ToastContext.Provider>
  )
}

const styles = StyleSheet.create({
  stack: { position: 'absolute', left: spacing.lg, right: spacing.lg, gap: spacing.sm },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 }
  },
  text: { flex: 1, fontSize: 14, color: colors.text }
})
