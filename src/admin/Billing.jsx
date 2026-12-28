import { useState } from 'react'
import { activeIn, ledger, splitAmount, thisMonth, today, uid, rupees, paidOf, balanceOf, statusOf, residentLabel } from '../utils/storage'
import { Field, Badge } from '../components/ui'

const MODES = ['UPI', 'Cash', 'Bank Transfer']

const StatusBadge = ({ item }) => {
  const status = statusOf(item)
  return <Badge tone={status === 'Paid' ? 'green' : status === 'Partial' ? 'amber' : 'red'}>{status}</Badge>
}

// Any number of part payments, each with its own mode and date.
function Payments({ item, name, onChange }) {
  const balance = balanceOf(item)
  const [amount, setAmount] = useState('')
  const [mode, setMode] = useState('UPI')
  const [date, setDate] = useState(today)
  const add = (e) => {
    e.preventDefault()
    const value = amount === '' ? balance : Number(amount)
    onChange([...item.payments, { id: uid(), amount: value, mode, date }])
    setAmount('')
  }
  return (
    <div className="space-y-2 text-sm">
      <p>Paid <b>{rupees(paidOf(item))}</b> · Balance <b>{rupees(balance)}</b>
        {paidOf(item) > item.amount && <span className="text-amber-600"> · Overpaid by {rupees(paidOf(item) - item.amount)}</span>}</p>
      {item.payments.map((p, i) => (
        <div key={p.id ?? i} className="flex items-center justify-between gap-2 rounded-lg bg-slate-100 px-3 py-1.5 dark:bg-slate-800">
          <span>{p.date || 'No date'} · {p.mode} · <b>{rupees(p.amount)}</b></span>
          <button type="button" className="cursor-pointer text-red-600" aria-label={`Remove payment of ${rupees(p.amount)} by ${name}`}
            onClick={() => window.confirm(`Remove this ${rupees(p.amount)} payment?`) && onChange(item.payments.filter((_, n) => n !== i))}>Remove</button>
        </div>
      ))}
      {balance > 0 && (
        <form onSubmit={add} aria-label={`Add payment for ${name}`} className="grid gap-2 sm:grid-cols-4 sm:items-end">
          <Field label="Amount (₹)"><input className="input" type="number" min="1" max={balance} placeholder={balance} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
          <Field label="Mode"><select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Date"><input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <button className="btn-primary">Add payment</button>
        </form>
      )}
    </div>
  )
}

function RentTracker({ state, setState, month }) {
  const rows = ledger(state, month)
  const update = (entry, patch) => {
    const next = { ...entry, ...patch, id: entry.id || uid() }
    setState((s) => ({ ...s, rent: entry.id ? s.rent.map((r) => (r.id === entry.id ? next : r)) : [...s.rent, next] }))
  }
  if (!rows.length) return <p className="card text-slate-500">No residents for this month.</p>
  return (
    <div className="space-y-3">
      {rows.map(({ tenant, entry }) => (
        <div key={`${tenant.id}-${month}`} className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold">{residentLabel(state, tenant.id)}</p>
            <StatusBadge item={entry} />
          </div>
          <div className="max-w-40"><Field label="Rent (₹)"><input className="input" type="number" min="0" value={entry.amount} onChange={(e) => update(entry, { amount: Number(e.target.value) })} /></Field></div>
          <Payments item={entry} name={residentLabel(state, tenant.id)} onChange={(payments) => update(entry, { payments })} />
        </div>
      ))}
    </div>
  )
}

function ElectricityTracker({ state, setState, month }) {
  const [roomId, setRoomId] = useState(state.rooms[0]?.id ?? '')
  const room = state.rooms.find((r) => r.id === roomId)
  const existing = state.bills.find((b) => b.roomId === roomId && b.month === month)
  const bills = state.bills.filter((b) => b.month === month)

  const setPayments = (billId, tenantId, payments) => setState((s) => ({
    ...s,
    bills: s.bills.map((b) => b.id !== billId ? b : {
      ...b, shares: b.shares.map((x) => (x.tenantId !== tenantId ? x : { ...x, payments })),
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
            <button className="btn-danger" onClick={() => window.confirm('Delete this bill and its recorded payments?') && setState((s) => ({ ...s, bills: s.bills.filter((x) => x.id !== b.id) }))}>Delete</button>
          </div>
          <p className="text-sm text-slate-500">{b.prev} → {b.curr} kWh = {+(b.curr - b.prev).toFixed(1)} units × ₹{b.rate}</p>
          {b.shares.map((x) => (
            <div key={x.tenantId} className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{residentLabel(state, x.tenantId)}: {rupees(x.amount)}</span>
                <StatusBadge item={x} />
              </div>
              <Payments item={x} name={residentLabel(state, x.tenantId)} onChange={(payments) => setPayments(b.id, x.tenantId, payments)} />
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
      return { tenantId, amount: amounts[i], payments: old?.payments ?? [] }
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
          <Field key={id} label={residentLabel(state, id)}>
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
