import { useState } from 'react'
import { ArrowLeft, Check, Circle, Lock } from 'lucide-react'
import { ADMIN_EMAIL, needsSetup, savePassword, verifyPassword, passwordChecks, isStrong } from '../utils/crypto'
import { Brand, Field } from './ui'

export default function AdminLogin({ onSuccess, onBack }) {
  const [setup] = useState(needsSetup)
  const [value, setValue] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (setup && !isStrong(value)) return setError('Please meet all the strength rules.')
    if (setup && value !== confirm) return setError('The two entries do not match.')
    setBusy(true)
    try {
      if (setup) await savePassword(value)
      else if (!(await verifyPassword(value))) {
        await new Promise((r) => setTimeout(r, 800))
        setBusy(false)
        return setError('Incorrect password.')
      }
      onSuccess()
    } catch (err) {
      setBusy(false)
      setError(err.message)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
        <Brand />
        <h1 className="flex items-center gap-2 text-xl font-bold"><Lock size={20} />{setup ? 'Create Admin Password' : 'Admin Login'}</h1>
        {setup && <p className="text-sm text-slate-500">First-time setup on this browser. The password protects the records stored here.</p>}
        <Field label="Owner email"><input className="input" type="email" value={ADMIN_EMAIL} readOnly autoComplete="username" /></Field>
        <Field label={setup ? 'New password' : 'Password'}>
          <input className="input" type="password" required autoFocus value={value} onChange={(e) => setValue(e.target.value)}
            autoComplete={setup ? 'new-password' : 'current-password'} />
        </Field>
        {setup && (
          <>
            <Field label="Confirm password">
              <input className="input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </Field>
            <ul className="space-y-1 text-xs">
              {passwordChecks(value).map(([label, ok]) => (
                <li key={label} className={`flex items-center gap-2 ${ok ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {ok ? <Check size={14} /> : <Circle size={14} />}{label}
                </li>
              ))}
            </ul>
          </>
        )}
        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{setup ? 'Create and continue' : 'Sign in'}</button>
        <button type="button" className="btn-outline w-full" onClick={onBack}><ArrowLeft size={16} />Back to website</button>
      </form>
    </main>
  )
}
