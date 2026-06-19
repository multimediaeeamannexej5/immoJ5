/**
 * Génère le GMAIL_REFRESH_TOKEN pour l'envoi d'emails via l'API Gmail.
 *
 * Prérequis (à faire UNE fois dans Google Cloud Console — voir la procédure
 * fournie par Claude) :
 *   1. Activer l'API Gmail
 *   2. Écran de consentement OAuth (External, statut « En production »)
 *      avec le scope  https://www.googleapis.com/auth/gmail.send
 *   3. Créer un identifiant OAuth « Application Web » avec l'URI de redirection :
 *         http://localhost:5555/oauth2callback
 *   4. Renseigner GMAIL_CLIENT_ID et GMAIL_CLIENT_SECRET dans .env.local
 *
 * Puis lancer :  node scripts/get-gmail-token.mjs
 * Se connecter avec le Gmail de l'église, autoriser, et copier le token affiché.
 */
import http from 'node:http'
import { readFileSync } from 'node:fs'
import { google } from 'googleapis'

// ── Charger .env.local (CLIENT_ID / CLIENT_SECRET) ──────────────────────────
try {
  const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  for (const line of env.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {
  /* pas de .env.local — on continue avec les variables d'env système */
}

const PORT = 5555
const REDIRECT = `http://localhost:${PORT}/oauth2callback`

const clientId     = process.env.GMAIL_CLIENT_ID
const clientSecret = process.env.GMAIL_CLIENT_SECRET

if (!clientId || !clientSecret) {
  console.error('\n❌ GMAIL_CLIENT_ID et/ou GMAIL_CLIENT_SECRET manquants dans .env.local.')
  console.error('   Renseigne-les puis relance : node scripts/get-gmail-token.mjs\n')
  process.exit(1)
}

const oauth2 = new google.auth.OAuth2(clientId, clientSecret, REDIRECT)
const authUrl = oauth2.generateAuthUrl({
  access_type: 'offline',            // pour obtenir un refresh_token
  prompt: 'consent',                 // force la délivrance du refresh_token
  scope: ['https://www.googleapis.com/auth/gmail.send'],
})

const server = http.createServer(async (req, res) => {
  if (!req.url || !req.url.startsWith('/oauth2callback')) {
    res.writeHead(404); res.end('…'); return
  }
  const code = new URL(req.url, REDIRECT).searchParams.get('code')
  if (!code) { res.writeHead(400); res.end('Aucun code reçu.'); return }

  try {
    const { tokens } = await oauth2.getToken(code)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end('<h2>✅ Terminé !</h2><p>Tu peux fermer cet onglet et revenir au terminal.</p>')

    if (tokens.refresh_token) {
      console.log('\n══════════════════════════════════════════════════════════')
      console.log('✅ REFRESH TOKEN obtenu — ajoute cette ligne dans .env.local')
      console.log('   ET dans les variables d\'environnement Vercel :\n')
      console.log('GMAIL_REFRESH_TOKEN=' + tokens.refresh_token)
      console.log('══════════════════════════════════════════════════════════\n')
    } else {
      console.log('\n⚠️  Aucun refresh_token renvoyé. Révoque l\'accès de l\'app dans')
      console.log('   https://myaccount.google.com/permissions puis relance le script.\n')
    }
  } catch (e) {
    res.writeHead(500); res.end('Erreur : ' + e.message)
    console.error('\n❌ Échec de l\'échange du code :', e.message, '\n')
  } finally {
    setTimeout(() => server.close(() => process.exit(0)), 800)
  }
})

server.listen(PORT, () => {
  console.log('\n1) Ouvre cette URL dans ton navigateur (connecté au Gmail de l\'église) :\n')
  console.log('   ' + authUrl + '\n')
  console.log('2) Autorise l\'accès → tu seras redirigé vers localhost, le token s\'affichera ici.\n')
})
