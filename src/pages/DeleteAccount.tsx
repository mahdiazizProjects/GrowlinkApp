import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { errorMessage } from '../components/ui/Toast'

/**
 * Account deletion. Signed in: delete now. Signed out: explains how, so this page also serves as
 * the public "how to delete your account" link that Google Play asks for.
 */
export default function DeleteAccount() {
  const { currentUser, deleteAccount, authLoading } = useApp()
  const navigate = useNavigate()
  const [confirmText, setConfirmText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const ready = confirmText.trim().toUpperCase() === 'DELETE'

  const run = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready) return
    setError(null)
    setBusy(true)
    try {
      await deleteAccount()
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, 'Could not delete your account. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-4">Delete your GrowLink account</h1>
      {done ? (
        <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-5 text-green-800">
          Your account and its data have been deleted.{' '}
          <button className="underline font-semibold" onClick={() => navigate('/')}>Back to GrowLink</button>
        </div>
      ) : (
        <>
          <p className="text-gray-700 mb-3">
            Deleting your account permanently removes your profile, goals, habits, reflections, sessions,
            feedback, messages and notifications. It can’t be undone.
          </p>
          <p className="text-gray-700 mb-6">
            You can also delete your account in the GrowLink Android app: <strong>Me → Delete account</strong>.
          </p>
          {!authLoading && !currentUser ? (
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-gray-700 mb-4">Sign in to delete your account.</p>
              <Link
                to="/auth"
                state={{ from: '/delete-account' }}
                className="inline-block rounded-xl bg-primary-600 px-5 py-2.5 font-semibold text-white hover:bg-primary-700"
              >
                Sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={run} className="rounded-xl border border-red-200 bg-white p-5 space-y-4">
              <p className="text-gray-700">
                Signed in as <strong>{currentUser?.email || currentUser?.name}</strong>.
              </p>
              <label className="block">
                <span className="block text-sm font-semibold text-gray-700 mb-2">Type DELETE to confirm</span>
                <input
                  value={confirmText}
                  onChange={e => setConfirmText(e.target.value)}
                  autoComplete="off"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                />
              </label>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={!ready || busy}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                <Trash2 size={18} /> {busy ? 'Deleting…' : 'Delete my account'}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  )
}
