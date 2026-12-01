import { describe, expect, it } from 'vitest'
import { acceptCancellationUpdate, cancellationUpdate, isActiveSession, rejectCancellationUpdate } from '../../shared/utils/sessionRules'
import type { Session } from '../../shared/types'

const now = new Date('2030-01-07T09:00:00')
const session = (hoursAway: number, status: Session['status'] = 'CONFIRMED'): Session => {
  const start = new Date(now.getTime() + hoursAway * 3600000)
  return { id: 's', mentorId: 'm', menteeId: 'e', type: 'virtual', date: start.toISOString(), time: '', duration: 60, status }
}

describe('cancellationUpdate', () => {
  it('cancels straight away more than 24h ahead', () => {
    const u = cancellationUpdate(session(48), 'mentor', ' Sick ', now)
    expect(u.status).toBe('CANCELLED')
    expect(u.cancelledBy).toBe('mentor')
    expect(u.cancellationReason).toBe('Sick')
  })

  it('only requests cancellation when a mentor cancels a confirmed session within 24h', () => {
    const u = cancellationUpdate(session(5), 'mentor', 'Emergency', now)
    expect(u.status).toBe('CONFIRMED')
    expect(u.cancellationRequestedAt).toBe(now.toISOString())
    expect(u.cancelledAt).toBeUndefined()
  })

  it('lets a mentor decline a pending request at any time', () => {
    expect(cancellationUpdate(session(2, 'PENDING'), 'mentor', 'Busy', now).status).toBe('CANCELLED')
  })

  it('lets a mentee cancel at any time', () => {
    const u = cancellationUpdate(session(1), 'mentee', 'Clash', now)
    expect(u.status).toBe('CANCELLED')
    expect(u.cancelledBy).toBe('mentee')
  })
})

describe('accept and reject', () => {
  it('accepting cancels the session and clears the request', () => {
    const s = { ...session(3), cancellationReason: 'Emergency', cancellationRequestedAt: now.toISOString() }
    const u = acceptCancellationUpdate(s, now)
    expect(u).toMatchObject({ status: 'CANCELLED', cancelledBy: 'mentor', menteeAcceptedCancellation: true, cancellationReason: 'Emergency' })
    expect('cancellationRequestedAt' in u && u.cancellationRequestedAt).toBeFalsy()
  })

  it('rejecting keeps the session on', () => {
    expect(rejectCancellationUpdate()).toMatchObject({ menteeAcceptedCancellation: false })
  })
})

describe('isActiveSession', () => {
  it('treats pending and confirmed sessions as active unless cancelled', () => {
    expect(isActiveSession({ status: 'PENDING' })).toBe(true)
    expect(isActiveSession({ status: 'CONFIRMED', cancelledAt: 'x' })).toBe(false)
    expect(isActiveSession({ status: 'COMPLETED' })).toBe(false)
  })
})
