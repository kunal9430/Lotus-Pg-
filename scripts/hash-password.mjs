// Prints a salted SHA-256 value for the VITE_ADMIN_PASS_HASH repository secret.
import { randomBytes, createHash } from 'node:crypto'
import readline from 'node:readline'
import { Writable } from 'node:stream'

let hidden = false
const out = new Writable({ write(chunk, _e, cb) { if (!hidden) process.stdout.write(chunk); cb() } })
const rl = readline.createInterface({ input: process.stdin, output: out, terminal: true })

rl.question('New admin password (typing is hidden): ', (value) => {
  rl.close()
  if (value.length < 12) { console.error('\nUse at least 12 characters.'); process.exit(1) }
  const salt = randomBytes(16).toString('hex')
  console.log(`\n\n${salt}:${createHash('sha256').update(`${salt}:${value}`).digest('hex')}`)
})
hidden = true
