import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import type { Env, Settings } from './data'
import { saveSetting } from './data'

export type Role = 'owner' | 'setup' | null
export type App = { Bindings: Env; Variables: { settings: Settings; role: Role } }
type Ctx = Context<App>

const DAY = 86_400_000
/** The passkey library is large, and only signing in needs it. Loading it on demand keeps shop pages inside the free plan's 10 ms. */
const webauthn = () => import('@simplewebauthn/server')
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
export const tokenHash = async (text: string) => encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))
const hash = tokenHash
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)))
const cookieName = (c: Ctx, name: string) => (new URL(c.req.url).protocol === 'https:' ? `__Host-${name}` : name)

async function issue(c: Ctx, cookie: string, kind: string, data: string, lasts: number) {
  const token = random()
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    c.env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?, ?)').bind(await hash(token), kind, data, Date.now() + lasts),
  ])
  setCookie(c, cookieName(c, cookie), token, { httpOnly: true, sameSite: 'Lax', path: '/', secure: new URL(c.req.url).protocol === 'https:', maxAge: lasts / 1000 })
}
export async function signOut(c: Ctx) {
  const token = getCookie(c, cookieName(c, 'session'))
  if (token) await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await hash(token)).run()
  deleteCookie(c, cookieName(c, 'session'), { path: '/', secure: new URL(c.req.url).protocol === 'https:' })
}
export async function currentRole(c: Ctx): Promise<Role> {
  const token = getCookie(c, cookieName(c, 'session'))
  if (!token) return null
  const row = await c.env.DB.prepare("SELECT kind FROM sessions WHERE token_hash = ? AND expires_at > ? AND kind IN ('owner', 'setup')").bind(await hash(token), Date.now()).first<{ kind: 'owner' | 'setup' }>()
  // The setup code stops working the moment the shop has an owner.
  return row?.kind === 'setup' && c.get('settings').recovery.hash ? null : (row?.kind ?? null)
}

/** Counts one attempt and says whether it is still allowed. */
export async function allow(c: Ctx, what: string, limit: number, minutes: number, perVisitor = true): Promise<boolean> {
  const key = await hash(`${what}:${perVisitor ? (c.req.header('cf-connecting-ip') ?? '') : 'all'}`)
  const now = Date.now()
  const row = await c.env.DB.prepare(
    `INSERT INTO attempts VALUES (?1, 1, ?2) ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN expires_at < ?3 THEN 1 ELSE count + 1 END, expires_at = CASE WHEN expires_at < ?3 THEN ?2 ELSE expires_at END RETURNING count`,
  ).bind(key, now + minutes * 60_000, now).first<{ count: number }>()
  return (row?.count ?? 1) <= limit
}

export async function unlockSetup(c: Ctx, code: string): Promise<'ok' | 'wrong' | 'wait'> {
  if (!(await allow(c, 'setup', 10, 15)) || !(await allow(c, 'setup', 60, 60, false))) return 'wait'
  const expected = c.env.SETUP_CODE ?? ''
  // Comparing hashes keeps the time taken the same for every wrong code.
  if (expected.length < 8 || (await hash(code.trim())) !== (await hash(expected.trim()))) return 'wrong'
  await issue(c, 'session', 'setup', '', 2 * DAY)
  return 'ok'
}

const LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'
/** Creates a new printed code (about 98 random bits) and forgets the old one. Only its hash is stored. */
export async function newRecoveryCode(c: Ctx): Promise<string> {
  const letters: string[] = []
  while (letters.length < 20) for (const byte of crypto.getRandomValues(new Uint8Array(32))) if (byte < 240 && letters.length < 20) letters.push(LETTERS[byte % 30])
  const code = letters.join('').replace(/(.{5})(?=.)/g, '$1-')
  await saveSetting(c.env.DB, 'recovery', { hash: await hash(letters.join('')) }).run()
  c.get('settings').recovery.hash = 'set'
  return code
}
export async function useRecoveryCode(c: Ctx, code: string): Promise<'ok' | 'wrong' | 'wait'> {
  if (!(await allow(c, 'recovery', 10, 15))) return 'wait'
  const saved = c.get('settings').recovery.hash
  if (!saved || (await hash(code.toUpperCase().replace(/[^A-Z0-9]/g, ''))) !== saved) return 'wrong'
  return 'ok'
}
export const signIn = (c: Ctx) => issue(c, 'session', 'owner', '', 30 * DAY)

type Passkey = { id: string; public_key: string; counter: number; transports: string }
const passkeys = async (c: Ctx) => (await c.env.DB.prepare('SELECT * FROM passkeys').all<Passkey>()).results
export const countPasskeys = async (c: Ctx) => (await passkeys(c)).length
async function takeChallenge(c: Ctx): Promise<string | null> {
  const token = getCookie(c, cookieName(c, 'attempt'))
  if (!token) return null
  const row = await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ? AND kind = 'challenge' AND expires_at > ? RETURNING data").bind(await hash(token), Date.now()).first<{ data: string }>()
  return row?.data ?? null
}

export async function startPasskey(c: Ctx) {
  const name = c.get('settings').shop.name || 'My shop'
  const options = await (await webauthn()).generateRegistrationOptions({
    rpName: name, rpID: new URL(c.req.url).hostname, userName: `${name} owner`, attestationType: 'none',
    authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    excludeCredentials: (await passkeys(c)).map((p) => ({ id: p.id, transports: JSON.parse(p.transports) })),
  })
  await issue(c, 'attempt', 'challenge', options.challenge, 300_000)
  return options
}
export async function finishPasskey(c: Ctx, response: any): Promise<boolean> {
  const challenge = await takeChallenge(c)
  const url = new URL(c.req.url)
  if (!challenge) return false
  const result = await (await webauthn()).verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: url.origin, expectedRPID: url.hostname, requireUserVerification: true }).catch(() => null)
  if (!result?.verified) return false
  const { credential } = result.registrationInfo
  await c.env.DB.prepare('INSERT INTO passkeys VALUES (?, ?, ?, ?, ?)').bind(credential.id, encode(credential.publicKey), credential.counter, JSON.stringify(credential.transports ?? []), Date.now()).run()
  return true
}
export async function startSignIn(c: Ctx) {
  const options = await (await webauthn()).generateAuthenticationOptions({ rpID: new URL(c.req.url).hostname, userVerification: 'required' })
  await issue(c, 'attempt', 'challenge', options.challenge, 300_000)
  return options
}
export async function finishSignIn(c: Ctx, response: any): Promise<boolean> {
  const challenge = await takeChallenge(c)
  const key = (await passkeys(c)).find((p) => p.id === response?.id)
  const url = new URL(c.req.url)
  if (!challenge || !key) return false
  const result = await (await webauthn()).verifyAuthenticationResponse({
    response, expectedChallenge: challenge, expectedOrigin: url.origin, expectedRPID: url.hostname, requireUserVerification: true,
    credential: { id: key.id, publicKey: decode(key.public_key), counter: key.counter, transports: JSON.parse(key.transports) },
  }).catch(() => null)
  if (!result?.verified) return false
  await c.env.DB.prepare('UPDATE passkeys SET counter = ? WHERE id = ?').bind(result.authenticationInfo.newCounter, key.id).run()
  await signIn(c)
  return true
}
