import type { Session } from '../types'
import { getSessionDateTime } from './sessionTime'

const DAY_MS = 24 * 60 * 60 * 1000

export const isActiveSession = (s: Pick<Session, 'status' | 'cancelledAt'>) =>
  (s.status === 'PENDING' || s.status === 'CONFIRMED') && !s.cancelledAt

/** Less than 24 hours before the session starts: a mentor can only ask the mentee to agree to cancel. */
export function isWithin24h(session: Session, now = Date.now()): boolean {
  const start = getSessionDateTime(session)
  return !!start && start.getTime() - now < DAY_MS
}

function appendNote(session: Session, note: string): string {
  return session.notes ? `${session.notes}\n\n${note}` : note
}

/**
 * The update for someone cancelling a session. A mentor cancelling within 24 hours only requests it;
 * the session stays on until the mentee accepts. A mentee may withdraw or cancel at any time.
 */
export function cancellationUpdate(session: Session, by: 'mentor' | 'mentee', reason: string, now = new Date()): Partial<Session> {
  const trimmed = reason.trim()
  const late = by === 'mentor' && session.status === 'CONFIRMED' && isWithin24h(session, now.getTime())
  const note = `[Cancelled by ${by}${late ? ' (within 24h – awaiting mentee response)' : ''}]: ${trimmed}`
  if (late) {
    return { status: 'CONFIRMED', notes: appendNote(session, note), cancellationRequestedAt: now.toISOString(), cancellationReason: trimmed }
  }
  return { status: 'CANCELLED', notes: appendNote(session, note), cancelledAt: now.toISOString(), cancelledBy: by, cancellationReason: trimmed }
}

/** Mentee agrees to the mentor's late cancellation request. */
export function acceptCancellationUpdate(session: Session, now = new Date()): Partial<Session> {
  return {
    status: 'CANCELLED',
    cancelledAt: now.toISOString(),
    cancelledBy: 'mentor',
    cancellationReason: session.cancellationReason,
    menteeAcceptedCancellation: true,
    cancellationRequestedAt: undefined
  }
}

/** Mentee refuses the late cancellation; the session stays on. */
export function rejectCancellationUpdate(): Partial<Session> {
  return { menteeAcceptedCancellation: false, cancellationRequestedAt: undefined, cancellationReason: undefined }
}

/** A completed session the mentee has not reviewed yet. */
export const needsFeedback = (s: Session, userId: string) =>
  s.menteeId === userId && s.status === 'COMPLETED' && !s.feedbackSubmitted
