// Matches the website's palette (Tailwind primary = sky).
export const colors = {
  primary: '#0284c7',
  primaryDark: '#0369a1',
  primaryLight: '#e0f2fe',
  gold: '#f59e0b',
  goldLight: '#fef3c7',
  success: '#16a34a',
  successLight: '#dcfce7',
  danger: '#dc2626',
  dangerLight: '#fee2e2',
  warning: '#b45309',
  warningLight: '#fef3c7',
  text: '#111827',
  textMuted: '#4b5563',
  textFaint: '#9ca3af',
  border: '#e5e7eb',
  background: '#f9fafb',
  card: '#ffffff'
} as const

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const
export const font = { small: 13, body: 15, large: 17, title: 22, hero: 28 } as const
