/**
 * Cookie de double authentification signé (HMAC-SHA256).
 *
 * Avant : le cookie valait simplement "1". N'importe qui connaissant un mot de
 * passe pouvait poser lui-même tfa_v=1 dans son navigateur et sauter la 2FA.
 * Maintenant : la valeur est liée à l'utilisateur et à une date d'expiration,
 * et signée avec un secret serveur. Fonctionne côté Node et dans le middleware
 * (Web Crypto).
 *
 * Secret : TFA_COOKIE_SECRET si défini, sinon la clé service_role (jamais
 * exposée au navigateur).
 */

export const TFA_COOKIE = 'tfa_v'
export const TFA_MAX_AGE_S = 24 * 60 * 60

function secret(): string {
  const s = process.env.TFA_COOKIE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!s) throw new Error('TFA_COOKIE_SECRET ou SUPABASE_SERVICE_ROLE_KEY manquant')
  return s
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function hmac(message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  )
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(message)))
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Valeur du cookie pour cet utilisateur, valable TFA_MAX_AGE_S secondes */
export async function signTfaCookie(userId: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + TFA_MAX_AGE_S
  const payload = `${userId}.${exp}`
  return `${payload}.${await hmac(payload)}`
}

/** Vrai seulement si le cookie a été signé par le serveur pour CET utilisateur et n'a pas expiré */
export async function verifyTfaCookie(value: string | undefined, userId: string | undefined): Promise<boolean> {
  if (!value || !userId) return false
  const parts = value.split('.')
  if (parts.length !== 3) return false
  const [uid, expStr, sig] = parts
  if (uid !== userId) return false
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false
  try {
    return safeEqual(sig, await hmac(`${uid}.${expStr}`))
  } catch {
    return false
  }
}
