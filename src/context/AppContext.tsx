import type { ReactNode } from 'react'
import { AppProvider as SharedAppProvider } from '../../shared/context/AppContext'
import { useToast } from '../components/ui/Toast'

// eslint-disable-next-line react-refresh/only-export-components
export { useApp } from '../../shared/context/AppContext'

/** Shared app state, reporting messages through the web toast system. */
export function AppProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  return <SharedAppProvider notifier={toast}>{children}</SharedAppProvider>
}
