/** Turns an unknown thrown value into a message a person can read. */
export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error) return error
  return fallback
}

/** How the shared app state shows short success/error messages (toasts on web, snackbars on mobile). */
export interface Notifier {
  success: (message: string) => void
  error: (message: string) => void
  info: (message: string) => void
}

export const consoleNotifier: Notifier = {
  success: m => console.info(m),
  error: m => console.error(m),
  info: m => console.info(m)
}
