import { useState } from 'react'
import { Download, Upload, Trash2, Globe } from 'lucide-react'
import { uid, today, downloadJson, publicSnapshot, isValidBackup, upgrade } from '../utils/storage'
import { usesEnvHash, verifyPassword, savePassword, isStrong } from '../utils/crypto'
import { Field } from '../components/ui'

const detailFields = [
  ['headline', 'Landing page headline'], ['notice', 'Notice banner (empty hides it)'], ['rentNote', 'Rent highlight'],
  ['deposit2', '2-Seater security deposit (₹)', 'number'], ['deposit3', '3-Seater security deposit (₹)', 'number'],
  ['name', 'PG name'], ['owner', 'Owner name'], ['phone', 'Phone / WhatsApp (with +91)'], ['email', 'Email', 'email'],
  ['address', 'Address'], ['plusCode', 'Google Plus Code'], ['mapsUrl', 'Google Maps link', 'url'],
]

const Section = ({ title, children }) => <section className="card space-y-3"><h2 className="text-lg font-bold">{title}</h2>{children}</section>

function ChangePassword() {
  const empty = { current: '', next: '', confirm: '' }
  const [form, setForm] = useState(empty)
  const [message, setMessage] = useState('')
  if (usesEnvHash()) return <p className="text-sm">The password comes from the <code>VITE_ADMIN_PASS_HASH</code> GitHub secret. Update that secret and redeploy to change it.</p>
  const submit = async (e) => {
    e.preventDefault()
    if (!(await verifyPassword(form.current))) return setMessage('Current password is incorrect.')
    if (!isStrong(form.next)) return setMessage('Use 10+ characters with upper and lower case, a number and a symbol.')
    if (form.next !== form.confirm) return setMessage('New entries do not match.')
    await savePassword(form.next)
    setForm(empty)
    setMessage('Password changed.')
  }
  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      {[['current', 'Current Password'], ['next', 'New Password'], ['confirm', 'Confirm New Password']].map(([key, label]) => (
        <Field key={key} label={label}>
          <input className="input" type="password" required autoComplete={key === 'current' ? 'current-password' : 'new-password'} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        </Field>
      ))}
      <button className="btn-primary sm:col-start-1">Change password</button>
      {message && <p role="status" className="text-sm font-medium sm:col-span-2">{message}</p>}
    </form>
  )
}

export default function Settings({ state, setState }) {
  const [details, setDetails] = useState(state.details)
  const [photo, setPhoto] = useState({ url: '', title: '', category: 'Rooms' })
  const [saved, setSaved] = useState('')

  const addPhoto = (e) => {
    e.preventDefault()
    setState((s) => ({ ...s, gallery: [...s.gallery, { ...photo, id: uid() }] }))
    setPhoto({ url: '', title: '', category: photo.category })
  }
  const editPhoto = (id, patch) => setState((s) => ({ ...s, gallery: s.gallery.map((g) => (g.id === id ? { ...g, ...patch } : g)) }))

  const importFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = JSON.parse(await file.text())
      if (!isValidBackup(data)) throw new Error('invalid')
      if (!window.confirm('Replace ALL records on this device with this backup?')) return
      setState(upgrade(data))
      setDetails(data.details)
      window.alert('Backup imported.')
    } catch {
      window.alert('That file is not a valid Lotus PG backup.')
    }
  }

  const clearSamples = () => {
    if (!window.confirm('Remove all sample residents and their rent and electricity records?')) return
    setState((s) => {
      const ids = new Set(s.tenants.filter((t) => t.sample).map((t) => t.id))
      return {
        ...s,
        tenants: s.tenants.filter((t) => !ids.has(t.id)),
        rent: s.rent.filter((r) => !ids.has(r.tenantId)),
        bills: s.bills.map((b) => ({ ...b, shares: b.shares.filter((x) => !ids.has(x.tenantId)) })).filter((b) => b.shares.length),
      }
    })
  }

  return (
    <>
      <Section title="PG details and notice">
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault()
          setState((s) => ({ ...s, details: { ...details, deposit2: Number(details.deposit2), deposit3: Number(details.deposit3) } }))
          setSaved('Saved.')
        }}>
          {detailFields.map(([key, label, type = 'text']) => (
            <Field key={key} label={label}>
              <input className="input" type={type} required={key !== 'notice'} value={details[key]} onChange={(e) => { setDetails({ ...details, [key]: e.target.value }); setSaved('') }} />
            </Field>
          ))}
          <button className="btn-primary">Save details</button>
          <p role="status" className="self-center text-sm">{saved}</p>
        </form>
        <p className="text-xs text-slate-500">Rent shown on the website is the lowest per-bed rent for each room type. Edit it in Rooms.</p>
      </Section>

      <Section title="Photo gallery">
        <form className="grid gap-3 sm:grid-cols-4" onSubmit={addPhoto}>
          <div className="sm:col-span-2"><Field label="Photo URL (https://… or ./gallery/name.jpg)"><input className="input" required pattern="(https://|\./).+" value={photo.url} onChange={(e) => setPhoto({ ...photo, url: e.target.value })} /></Field></div>
          <Field label="Title"><input className="input" required value={photo.title} onChange={(e) => setPhoto({ ...photo, title: e.target.value })} /></Field>
          <Field label="Category"><select className="input" value={photo.category} onChange={(e) => setPhoto({ ...photo, category: e.target.value })}>{['Rooms', 'Exterior', 'Amenities'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <button className="btn-primary">Add photo</button>
        </form>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {state.gallery.map((g) => (
            <div key={g.id} className="space-y-2 rounded-xl border border-slate-200 p-2 dark:border-slate-800">
              <img src={g.url} alt={g.title} className="aspect-[10/7] w-full rounded-lg object-cover" />
              <input className="input" aria-label="Photo title" value={g.title} onChange={(e) => editPhoto(g.id, { title: e.target.value })} />
              <div className="flex gap-2">
                <select className="input" aria-label="Category" value={g.category} onChange={(e) => editPhoto(g.id, { category: e.target.value })}>{['Rooms', 'Exterior', 'Amenities'].map((c) => <option key={c}>{c}</option>)}</select>
                <button className="btn-danger !p-2" aria-label={`Delete ${g.title}`} onClick={() => window.confirm('Delete this photo?') && setState((s) => ({ ...s, gallery: s.gallery.filter((x) => x.id !== g.id) }))}><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Publish to the public website">
        <p className="text-sm">Your changes are saved only in this browser. To show visitors the current vacancies, rents, photos and notice, download <code>site.json</code>, upload it to <code>public/data/</code> in your GitHub repository and commit. It contains no resident information.</p>
        <button className="btn-accent" onClick={() => downloadJson('site.json', publicSnapshot(state))}><Globe size={16} />Download site.json</button>
      </Section>

      <Section title="Backup">
        <p className="text-sm">The backup includes resident phone and ID numbers. Keep it private and never upload it to GitHub.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => downloadJson(`lotus-pg-backup-${today()}.json`, state)}><Download size={16} />Export Data Backup</button>
          <label className="btn-outline"><Upload size={16} />Import Backup<input type="file" accept="application/json,.json" className="sr-only" onChange={importFile} /></label>
          {state.tenants.some((t) => t.sample) && <button className="btn-danger" onClick={clearSamples}><Trash2 size={16} />Remove sample residents</button>}
        </div>
      </Section>

      <Section title="Change Admin Password"><ChangePassword /></Section>
    </>
  )
}
