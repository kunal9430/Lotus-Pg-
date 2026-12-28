// Salted SHA-256 with the browser's Web Crypto API. Plaintext is never stored or logged.
// Note: this is a client-side gate, not server security. See README.
const AUTH_KEY = 'lotus-admin-auth'
export const ADMIN_EMAIL = 'pradeepayush1974@gmail.com'
const ENV_HASH = (import.meta.env.VITE_ADMIN_PASS_HASH || '').trim()

const toHex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('')

async function sha256(text) {
  if (!globalThis.crypto?.subtle) throw new Error('Secure sign-in needs HTTPS (or localhost).')
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
}

const digest = (value, salt) => sha256(salt ? `${salt}:${value}` : value)

export const usesEnvHash = () => ENV_HASH !== ''

function storedRecord() {
  if (ENV_HASH) {
    // Accepts "salt:hash" (recommended) or a bare SHA-256 hex hash.
    const [a, b] = ENV_HASH.toLowerCase().split(':')
    return b ? { salt: a, hash: b } : { salt: '', hash: a }
  }
  try {
    const record = JSON.parse(localStorage.getItem(AUTH_KEY))
    return record?.salt && record?.hash ? record : null
  } catch {
    return null
  }
}

export const needsSetup = () => storedRecord() === null

export async function savePassword(value) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const hash = await digest(value, salt)
  localStorage.setItem(AUTH_KEY, JSON.stringify({ salt, hash }))
}

export async function verifyPassword(value) {
  const record = storedRecord()
  return record !== null && (await digest(value, record.salt)) === record.hash
}

export function passwordChecks(value) {
  return [
    ['At least 10 characters', value.length >= 10],
    ['Upper and lower case letters', /[a-z]/.test(value) && /[A-Z]/.test(value)],
    ['A number', /\d/.test(value)],
    ['A symbol', /[^A-Za-z0-9]/.test(value)],
  ]
}
export const isStrong = (value) => passwordChecks(value).every(([, ok]) => ok)
