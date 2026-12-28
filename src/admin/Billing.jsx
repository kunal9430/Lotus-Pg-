import { useState } from 'react'
import { activeIn, ledger, splitAmount, thisMonth, today, uid, rupees } from '../utils/storage'
import { Field, Badge } from '../components/ui'

function RentTracker({ state, setState, month }) {
  const rows = ledger(state, month)
  const update = (entry, patch) => {
    const next = { ...entry, ...patch, id: entry.id || uid() }
    if ('status' in patch) {
      if (next.status === 'Paid') Object.assign(next, { paid: next.amount, date: next.date || today() })
      if (next.status === 'Pending') Object.assign(next, { paid: 0, date: '' })
      if (next.status === 'Partial') Object.assign(next, { paid: next.paid < next.amount ? next.paid : 0, date: next.date || today() })
    } else if ('paid' in patch || 'amount' in patch) {
      next.status = next.paid <= 0 ? 'Pending' : next.paid >= next.amount ? 'Paid' : 'Partial'
    }
    setState((s) => ({ ...s, rent: entry.id ? s.rent.map((r) => (r.id === entry.id ? next : r)) : [...s.rent, next] }))
  }
  if (!rows.length) return <p className="card text-slate-500">No residents for this month.</p>
  return (
    <div className="space-y-3">
      {rows.map(({ tenant, entry }) => (
        <div key={tenant.id} className="card grid items-end gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <div className="self-center">
            <p className="font-bold">{tenant.name}</p>
            <Badge tone={entry.status === 'Paid' ? 'green' : entry.status === 'Partial' ? 'amber' : 'red'}>{entry.status}</Badge>
          </div>
          <Field label="Rent (₹)"><input className="input" type="number" min="0" value={entry.amount} onChange={(e) => update(entry, { amount: Number(e.target.value) })} /></Field>
          <Field label="Amount paid (₹)"><input className="input" type="number" min="0" value={entry.paid} onChange={(e) => update(entry, { paid: Number(e.target.value) })} /></Field>
          <Field label="Payment mode"><select className="input" value={entry.mode} onChange={(e) => update(entry, { mode: e.target.value })}>{['UPI', 'Cash', 'Bank Transfer'].map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Payment date"><input className="input" type="date" value={entry.date} onChange={(e) => update(entry, { date: e.target.value })} /></Field>
          <Field label="Status"><select className="input" value={entry.status} onChange={(e) => update(entry, { status: e.target.value })}>{['Paid', 'Pending', 'Partial'].map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
      ))}
    </div>
  )
}

function ElectricityTracker({ state, setState, month }) {
  const [roomId, setRoomId] = useState(state.rooms[0]?.id ?? '')
  const room = state.rooms.find((r) => r.id === roomId)
  const existing = state.bills.find((b) => b.roomId === roomId && b.month === month)
  const nameOf = (id) => state.tenants.find((t) => t.id === id)?.name ?? 'Removed resident'
  const bills = state.bills.filter((b) => b.month === month)

  const toggle = (billId, tenantId) => setState((s) => ({
    ...s,
    bills: s.bills.map((b) => b.id !== billId ? b : {
      ...b, shares: b.shares.map((x) => x.tenantId !== tenantId ? x : { ...x, status: x.status === 'Paid' ? 'Pending' : 'Paid' }),
    }),
  }))

  if (!room) return <p className="card text-slate-500">Add a room first.</p>
  return (
    <>
      <div className="card space-y-3">
        <Field label="Room">
          <select className="input" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            {state.rooms.map((r) => <option key={r.id} value={r.id}>Room {r.number}</option>)}
          </select>
        </Field>
        <BillForm key={`${roomId}-${month}`} state={state} setState={setState} room={room} month={month} existing={existing} />
      </div>
      {bills.map((b) => (
        <div key={b.id} className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold">Room {state.rooms.find((r) => r.id === b.roomId)?.number} · {rupees(b.total)}</h3>
            <button className="btn-danger" onClick={() => window.confirm('Delete this bill?') && setState((s) => ({ ...s, bills: s.bills.filter((x) => x.id !== b.id) }))}>Delete</button>
          </div>
          <p className="text-sm text-slate-500">{b.prev} → {b.curr} kWh = {+(b.curr - b.prev).toFixed(1)} units × ₹{b.rate}</p>
          {b.shares.map((x) => (
            <div key={x.tenantId} className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-sm dark:border-slate-800">
              <span>{nameOf(x.tenantId)}</span><span className="ml-auto font-semibold">{rupees(x.amount)}</span>
              <button className="cursor-pointer" onClick={() => toggle(b.id, x.tenantId)} title="Change status"><Badge tone={x.status === 'Paid' ? 'green' : 'red'}>{x.status}</Badge></button>
            </div>
          ))}
        </div>
      ))}
    </>
  )
}

function BillForm({ state, setState, room, month, existing }) {
  const [prev, setPrev] = useState(existing?.prev ?? room.meter)
  const [curr, setCurr] = useState(existing?.curr ?? '')
  const [rate, setRate] = useState(existing?.rate ?? 9)
  const [manual, setManual] = useState(null) // { tenantId: amount }
  const [message, setMessage] = useState('')
  const people = existing ? existing.shares.map((x) => x.tenantId) : activeIn(state, room.id).map((t) => t.id)
  const units = curr === '' ? 0 : +(Number(curr) - Number(prev)).toFixed(2)
  const total = Math.max(0, Math.round(units * Number(rate)))
  const equal = splitAmount(total, people.length)
  const amounts = people.map((id, i) => (manual ? Number(manual[id]) || 0 : equal[i]))
  const assigned = amounts.reduce((s, a) => s + a, 0)

  const save = (e) => {
    e.preventDefault()
    if (units < 0) return setMessage('Current reading cannot be lower than the previous reading.')
    if (!people.length) return setMessage('This room has no active residents to bill.')
    if (assigned !== total) return setMessage(`Shares add up to ${rupees(assigned)} but the bill is ${rupees(total)}.`)
    if (existing && !window.confirm('Replace the saved bill for this room and month?')) return
    const shares = people.map((tenantId, i) => {
      const old = existing?.shares.find((x) => x.tenantId === tenantId)
      return { tenantId, amount: amounts[i], status: old && old.amount === amounts[i] ? old.status : 'Pending' }
    })
    const bill = { id: existing?.id ?? uid(), roomId: room.id, month, prev: Number(prev), curr: Number(curr), rate: Number(rate), total, shares }
    const isLatest = !state.bills.some((b) => b.roomId === room.id && b.month > month)
    setState((s) => ({
      ...s,
      bills: [...s.bills.filter((b) => b.id !== bill.id), bill],
      rooms: isLatest ? s.rooms.map((r) => (r.id === room.id ? { ...r, meter: bill.curr } : r)) : s.rooms,
    }))
    setMessage('Bill saved.')
  }

  const field = (label, value, onChange) => (
    <Field label={label}><input className="input" type="number" min="0" step="0.01" required value={value} onChange={(e) => { onChange(e.target.value); setMessage('') }} /></Field>
  )
  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {field('Previous reading', prev, setPrev)}
        {field('Current reading', curr, setCurr)}
        {field('Rate per unit (₹)', rate, setRate)}
      </div>
      <p className="font-semibold">Units consumed: {units} · Total room bill: {rupees(total)}</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={manual !== null} onChange={(e) => setManual(e.target.checked ? Object.fromEntries(people.map((id, i) => [id, equal[i]])) : null)} />
        Override the equal split
      </label>
      <div className="grid gap-2 sm:grid-cols-3">
        {people.map((id, i) => (
          <Field key={id} label={state.tenants.find((t) => t.id === id)?.name ?? 'Resident'}>
            <input className="input" type="number" min="0" step="1" disabled={!manual} value={manual ? manual[id] : equal[i]} onChange={(e) => setManual({ ...manual, [id]: e.target.value })} />
          </Field>
        ))}
      </div>
      {!people.length && <p className="text-sm text-amber-600">No active residents in this room.</p>}
      {message && <p role="status" className="text-sm font-medium">{message}</p>}
      <button className="btn-primary">{existing ? 'Update bill' : 'Save bill'}</button>
    </form>
  )
}

export default function Billing({ state, setState }) {
  const [tab, setTab] = useState('rent')
  const [month, setMonth] = useState(thisMonth)
  return (
    <>
      <div className="flex flex-wrap items-end gap-2">
        <button className={tab === 'rent' ? 'btn-primary' : 'btn-outline'} onClick={() => setTab('rent')}>Room rent</button>
        <button className={tab === 'power' ? 'btn-primary' : 'btn-outline'} onClick={() => setTab('power')}>Electricity sub-meter</button>
        <div className="sm:ml-auto"><Field label="Month / year"><input className="input" type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} /></Field></div>
      </div>
      {tab === 'rent' ? <RentTracker state={state} setState={setState} month={month} /> : <ElectricityTracker state={state} setState={setState} month={month} />}
    </>
  )
}
