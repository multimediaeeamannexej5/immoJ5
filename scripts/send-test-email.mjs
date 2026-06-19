/**
 * Envoi d'un email de test via l'API Gmail (même chemin que src/lib/email.ts).
 * Usage : node scripts/send-test-email.mjs [destinataire]
 */
import { readFileSync } from 'node:fs'
import { google } from 'googleapis'

// ── Charger .env.local ──────────────────────────────────────────────────────
for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
}

const TO = process.argv[2] || 'gmlobambi@gmail.com'

const oauth2 = new google.auth.OAuth2(process.env.GMAIL_CLIENT_ID, process.env.GMAIL_CLIENT_SECRET)
oauth2.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN })
const gmail = google.gmail({ version: 'v1', auth: oauth2 })

const from = `EEAM Annexe J5 <${process.env.GMAIL_USER}>`
const subjectRaw = 'Test envoi email — EEAM Annexe J5'
const subject = '=?UTF-8?B?' + Buffer.from(subjectRaw, 'utf8').toString('base64') + '?='
const html = `<div style="font-family:Arial,sans-serif;line-height:1.6">
  <h2 style="color:#1A7A8A">Test réussi ✅</h2>
  <p>Cet email de test a été envoyé via l'<b>API Gmail (HTTP)</b> depuis la configuration locale du site EEAM Annexe J5.</p>
  <p>Si tu reçois ce message, la partie email fonctionne parfaitement — le problème en production vient donc uniquement des variables d'environnement sur Vercel.</p>
  <p style="color:#888;font-size:12px">Exemple de code de vérification : <b>123456</b></p>
</div>`
const body = Buffer.from(html, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n')
const message = [
  `From: ${from}`,
  `To: ${TO}`,
  `Subject: ${subject}`,
  'MIME-Version: 1.0',
  'Content-Type: text/html; charset="UTF-8"',
  'Content-Transfer-Encoding: base64',
  '',
  body,
].join('\r\n')
const raw = Buffer.from(message, 'utf8').toString('base64')
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

try {
  const { token } = await oauth2.getAccessToken()
  console.log('Jeton d\'accès :', token ? 'OK ✓' : 'VIDE ✗')
  const r = await gmail.users.messages.send({ userId: 'me', requestBody: { raw } })
  console.log(`✅ Email envoyé à ${TO} — id: ${r.data.id}`)
} catch (e) {
  console.error('❌ ÉCHEC:', e?.message || String(e))
  if (e?.response?.data) console.error('Détail:', JSON.stringify(e.response.data))
  process.exit(1)
}
