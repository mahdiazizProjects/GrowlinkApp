import { useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle
} from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import type { Session } from '@shared/types'
import { colors, font, radius, spacing } from '@/lib/theme'

export type IconName = keyof typeof Ionicons.glyphMap

/** Scrollable page with safe-area padding and optional pull-to-refresh. */
export function Screen({
  children,
  scroll = true,
  onRefresh,
  edges = ['bottom'],
  contentStyle
}: {
  children: ReactNode
  scroll?: boolean
  onRefresh?: () => Promise<void> | void
  edges?: Edge[]
  contentStyle?: StyleProp<ViewStyle>
}) {
  const [refreshing, setRefreshing] = useState(false)
  const refresh = onRefresh
    ? async () => {
        setRefreshing(true)
        try {
          await onRefresh()
        } finally {
          setRefreshing(false)
        }
      }
    : undefined
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.screenContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[colors.primary]} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, { flex: 1 }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  )
}

export function Card({ children, style, onPress, accessibilityLabel }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}
      >
        {children}
      </Pressable>
    )
  }
  return <View style={[styles.card, style]}>{children}</View>
}

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost'

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  small
}: {
  title: string
  onPress: () => void
  variant?: ButtonVariant
  icon?: IconName
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  small?: boolean
}) {
  const palette = {
    primary: { bg: colors.primary, fg: '#fff', border: colors.primary },
    secondary: { bg: '#fff', fg: colors.text, border: colors.border },
    danger: { bg: colors.danger, fg: '#fff', border: colors.danger },
    success: { bg: colors.success, fg: '#fff', border: colors.success },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' }
  }[variant]
  const isDisabled = disabled || loading
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: palette.bg, borderColor: palette.border },
        pressed && { opacity: 0.85 },
        isDisabled && { opacity: 0.55 },
        style
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 18} color={palette.fg} />}
          <Text style={[styles.buttonText, small && { fontSize: font.small }, { color: palette.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  )
}

export function TextField({ label, hint, error, ...props }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textFaint}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, error ? { borderColor: colors.danger } : null, props.style]}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  )
}

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {icon && <Ionicons name={icon} size={14} color={selected ? '#fff' : colors.primaryDark} />}
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  )
}

export function Avatar({ name, uri, size = 48 }: { name?: string; uri?: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  if (uri && !failed) {
    return <Image source={{ uri }} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.4 }}>{(name || '?').trim().charAt(0).toUpperCase()}</Text>
    </View>
  )
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText} accessibilityRole="header">{title}</Text>
      {action}
    </View>
  )
}

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={40} color={colors.textFaint} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {message && <Text style={styles.emptyMessage}>{message}</Text>}
      {action}
    </View>
  )
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.empty} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.emptyMessage}>{label}</Text>
    </View>
  )
}

const STATUS: Record<Session['status'], { label: string; fg: string; bg: string }> = {
  PENDING: { label: 'Awaiting approval', fg: colors.warning, bg: colors.warningLight },
  CONFIRMED: { label: 'Confirmed', fg: colors.success, bg: colors.successLight },
  COMPLETED: { label: 'Completed', fg: colors.primaryDark, bg: colors.primaryLight },
  CANCELLED: { label: 'Cancelled', fg: colors.textMuted, bg: '#f3f4f6' }
}

export function StatusBadge({ status, label }: { status: Session['status']; label?: string }) {
  const s = STATUS[status] ?? STATUS.PENDING
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.badgeText, { color: s.fg }]}>{label ?? s.label}</Text>
    </View>
  )
}

export function Stars({ value, onChange, size = 28 }: { value: number; onChange?: (v: number) => void; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole={onChange ? 'adjustable' : 'text'} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Pressable
          key={n}
          onPress={onChange ? () => onChange(n) : undefined}
          disabled={!onChange}
          accessibilityRole="button"
          accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
          accessibilityState={{ selected: value === n }}
          hitSlop={6}
        >
          <Ionicons name={n <= value ? 'star' : 'star-outline'} size={size} color={colors.gold} />
        </Pressable>
      ))}
    </View>
  )
}

export function Row({ children, style, gap = spacing.sm }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
}

export function InfoLine({ icon, text }: { icon: IconName; text: string }) {
  return (
    <Row style={{ marginTop: 4 }} gap={6}>
      <Ionicons name={icon} size={15} color={colors.textMuted} />
      <Text style={styles.muted}>{text}</Text>
    </Row>
  )
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  screenContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 }
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: 1
  },
  buttonSmall: { minHeight: 36, paddingHorizontal: spacing.md },
  buttonText: { fontSize: font.body, fontWeight: '600' },
  label: { fontSize: font.small, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: font.body,
    color: colors.text
  },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  errorText: { fontSize: 12, color: colors.danger, marginTop: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight
  },
  chipSelected: { backgroundColor: colors.primary },
  chipText: { fontSize: font.small, color: colors.primaryDark, fontWeight: '600' },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, marginBottom: spacing.sm },
  sectionTitleText: { fontSize: font.large, fontWeight: '700', color: colors.text },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyTitle: { fontSize: font.large, fontWeight: '600', color: colors.text, textAlign: 'center' },
  emptyMessage: { fontSize: font.body, color: colors.textMuted, textAlign: 'center' },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  badgeText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: font.title, fontWeight: '700', color: colors.text },
  h2: { fontSize: font.large, fontWeight: '700', color: colors.text },
  body: { fontSize: font.body, color: colors.text, lineHeight: 22 },
  muted: { fontSize: font.small, color: colors.textMuted },
  error: { fontSize: font.small, color: colors.danger, marginBottom: spacing.sm }
})
