import { createSeed } from '../data/seed'

const DATA_KEY = 'lotus-data'
export const OWNER_KEY = 'lotus-owner'
export const APK_PATH = './downloads/lotus-pg-app.apk'

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

// Local calendar date (toISOString would give yesterday before 05:30 in India).
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const thisMonth = () => today().slice(0, 7)
export const rupees = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`

// Whole-rupee equal split; shares always add up to the total.
export function splitAmount(total, people) {
  if (!people) return []
  const base = Math.floor(total / people)
  return Array.from({ length: people }, (_, i) => base + (i < total - base * people ? 1 : 0))
}

export const activeIn = (state, roomId) => state.tenants.filter((t) => t.status === 'Active' && t.roomId === roomId)
export const vacantIn = (state, room) => Math.max(0, room.type - activeIn(state, room.id).length)

export function summarise(state) {
  return [2, 3].map((type) => {
    const rooms = state.rooms.filter((r) => r.type === type)
    return {
      type,
      rooms: rooms.length,
      vacant: rooms.reduce((sum, r) => sum + vacantIn(state, r), 0),
      rent: rooms.length ? Math.min(...rooms.map((r) => r.rent)) : 0,
    }
  })
}

// Ledger rows for a month: anyone who lived here during it, plus anyone with a saved entry.
export function ledger(state, month) {
  return state.tenants
    .map((t) => {
      const saved = state.rent.find((r) => r.tenantId === t.id && r.month === month)
      const lived = t.checkIn.slice(0, 7) <= month && (!t.checkOut || t.checkOut.slice(0, 7) >= month)
      if (!saved && !lived) return null
      return { tenant: t, entry: saved || { tenantId: t.id, month, amount: t.rent, paid: 0, mode: 'UPI', date: '', status: 'Pending' } }
    })
    .filter(Boolean)
}

// Only what is safe to publish: no resident names, phones, IDs or ledgers.
export const publicSnapshot = (state) => ({
  publishedAt: today(),
  details: state.details,
  availability: summarise(state),
  gallery: state.gallery,
})

export function isValidBackup(data) {
  return Boolean(data && data.version === 1 && data.details &&
    ['rooms', 'tenants', 'rent', 'bills', 'gallery'].every((k) => Array.isArray(data[k])) &&
    data.bills.every((b) => Array.isArray(b.shares)))
}

export function loadState() {
  try {
    const data = JSON.parse(localStorage.getItem(DATA_KEY))
    if (isValidBackup(data)) return data
  } catch { /* fall through to sample data */ }
  return createSeed()
}

export function saveState(state) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function downloadJson(filename, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
