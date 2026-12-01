import type { User } from '@shared/types'

const role = (u?: Pick<User, 'role'> | null) => (u?.role || '').toString().toLowerCase()

export const isMentor = (u?: Pick<User, 'role'> | null) => role(u) === 'mentor' || role(u) === 'both'
export const isMentee = (u?: Pick<User, 'role'> | null) => !u || role(u) === 'mentee' || role(u) === 'both' || role(u) === ''

export const firstName = (name?: string) => (name || '').trim().split(/\s+/)[0] || 'there'
