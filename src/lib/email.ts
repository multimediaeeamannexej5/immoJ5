import { google } from 'googleapis'

// ── Envoi via l'API Gmail (HTTP) ────────────────────────────────────────────
// On utilise l'API REST Gmail (et non le SMTP) car les hébergeurs serverless
// comme Vercel bloquent les ports SMTP sortants (465/587). L'API HTTP passe,
// et l'email part réellement depuis le compte Gmail (excellente délivrabilité).
//
// Variables requises (OAuth2) : GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET,
// GMAIL_REFRESH_TOKEN. Voir scripts/get-gmail-token.mjs pour les générer.
const oauth2 = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
)
oauth2.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN })
const gmail = google.gmail({ version: 'v1', auth: oauth2 })

const FROM = `EEAM Annexe J5 <${process.env.GMAIL_USER}>`
const SITE  = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

// Extrait le prénom d'un nom complet ("Jean Dupont" → "Jean") pour les salutations.
function firstNameOf(name: string): string {
  const first = (name ?? '').trim().split(/\s+/)[0]
  return first || (name ?? '').trim()
}

// Construit un message MIME (HTML, UTF-8) encodé en base64url pour l'API Gmail.
function buildRawEmail(opts: { from: string; to: string; subject: string; html: string; replyTo?: string }): string {
  const subject = `=?UTF-8?B?${Buffer.from(opts.subject, 'utf8').toString('base64')}?=`
  const body = Buffer.from(opts.html, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n')
  const headers = [`From: ${opts.from}`, `To: ${opts.to}`]
  if (opts.replyTo) headers.push(`Reply-To: ${opts.replyTo}`)
  headers.push(
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
  )
  const message = [...headers, '', body].join('\r\n')
  return Buffer.from(message, 'utf8').toString('base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

// Envoie un email HTML via l'API Gmail (remplace transporter.sendMail).
async function sendViaGmail(opts: { from?: string; to: string; subject: string; html: string; replyTo?: string }) {
  const raw = buildRawEmail({
    from:    opts.from ?? FROM,
    to:      opts.to,
    subject: opts.subject,
    html:    opts.html,
    replyTo: opts.replyTo,
  })
  await gmail.users.messages.send({ userId: 'me', requestBody: { raw } })
}

// ── Styles communs ─────────────────────────────────────────────────────────
const emailWrapper = (content: string) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f0f3f8;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f3f8;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #dde3ee;">

        <!-- Header -->
        <tr>
          <td style="background:#0A0B10;padding:24px 32px;text-align:center;">
            <span style="color:#ffffff;font-size:20px;font-weight:700;letter-spacing:-0.5px;">
              EEAM <span style="color:#1A7A8A;">Annexe J5</span>
            </span>
            <br/>
            <span style="color:#6b7280;font-size:12px;">Projet Immobilier</span>
          </td>
        </tr>

        <!-- Contenu -->
        <tr>
          <td style="padding:32px;">
            ${content}
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;border-top:1px solid #dde3ee;padding:20px 32px;text-align:center;">
            <p style="margin:0;color:#94a3b8;font-size:12px;">
              © ${new Date().getFullYear()} EEAM Annexe J5. Tous droits réservés.<br/>
              <a href="${SITE}" style="color:#1A7A8A;text-decoration:none;">${SITE}</a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
`

const btnStyle = 'display:inline-block;padding:12px 28px;background:#BE1E2D;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;font-size:14px;'

// ══════════════════════════════════════════════════════════════════════════
// 1. Confirmation de paiement validé
// ══════════════════════════════════════════════════════════════════════════
export async function sendPaymentConfirmationEmail({
  toEmail,
  donorName,
  amount,
  donationId,
}: {
  toEmail:    string
  donorName:  string
  amount:     number
  donationId: string
}) {
  const formatted = new Intl.NumberFormat('fr-MA', {
    style: 'currency', currency: 'MAD', minimumFractionDigits: 2,
  }).format(amount)

  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Don confirmé ✓</h2>
    <p style="margin:0 0 12px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(donorName)}</strong>,</p>
    <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">
      Nous espérons que vous allez bien. C&apos;est avec joie que nous vous confirmons
      la bonne réception de votre don.
    </p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Votre don de <strong style="color:#BE1E2D;">${formatted}</strong> a été vérifié et validé par notre équipe.
      Que Dieu bénisse votre générosité !
    </p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#166534;font-size:13px;">
        🙏 Merci pour votre contribution au Projet Immobilier de l'EEAM Annexe J5.
        Chaque don nous rapproche de notre objectif.
      </p>
    </div>
    <p style="margin:0 0 24px;color:#64748b;font-size:13px;">Référence : <code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px;">${donationId}</code></p>
    <a href="${SITE}/dashboard" style="${btnStyle}">Voir mon tableau de bord</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Si vous avez des questions, contactez-nous à <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `✓ Don de ${formatted} confirmé — EEAM Annexe J5`,
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 2. Rappel mensuel (don en attente / aucun don ce mois)
// ══════════════════════════════════════════════════════════════════════════
export async function sendMonthlyReminderEmail({
  toEmail,
  donorName,
  hasPendingDonation,
}: {
  toEmail:            string
  donorName:          string
  hasPendingDonation: boolean
}) {
  const month = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

  const msgBody = hasPendingDonation
    ? `Votre don du mois de <strong>${month}</strong> est en attente de validation.
       Notre équipe le traitera très prochainement.`
    : `Nous n'avons pas encore reçu votre don pour le mois de <strong>${month}</strong>.
       Si vous souhaitez contribuer ce mois-ci, il est encore temps !`

  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Rappel — ${month}</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(donorName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">${msgBody}</p>
    <div style="background:#fefce8;border:1px solid #fde68a;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#854d0e;font-size:13px;">
        📌 Votre soutien mensuel est précieux pour atteindre notre objectif de 2 405 000 MAD.
      </p>
    </div>
    <a href="${SITE}/donate" style="${btnStyle}">Faire un don maintenant</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Pour vous désabonner de ces rappels, contactez-nous à
      <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `Rappel don mensuel — ${month} — EEAM Annexe J5`,
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 3. Email de bienvenue (création de compte)
// ══════════════════════════════════════════════════════════════════════════
export async function sendWelcomeEmail({
  toEmail,
  fullName,
}: {
  toEmail:  string
  fullName: string
}) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Bienvenue dans la communauté 🎉</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(fullName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Votre compte a été créé avec succès sur la plateforme de dons de
      l&apos;<strong>EEAM Annexe J5</strong>.<br/>
      Vous pouvez dès maintenant vous connecter et contribuer au projet immobilier.
    </p>
    <div style="background:#fef3f2;border:1px solid #fecaca;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#991b1b;font-size:14px;font-weight:600;">
        🙏 Merci de rejoindre notre communauté.<br/>
        <span style="font-weight:400;">C&apos;est à nous de bâtir la maison de Dieu !</span>
      </p>
    </div>
    <a href="${SITE}/auth/login" style="${btnStyle}">Accéder à mon espace</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Si vous n&apos;avez pas créé ce compte, contactez-nous à
      <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: '🙏 Bienvenue sur la plateforme EEAM Annexe J5',
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 4. Rejet de paiement
// ══════════════════════════════════════════════════════════════════════════
export async function sendRejectionEmail({
  toEmail, donorName, amount, donationId, adminNotes,
}: {
  toEmail:     string
  donorName:   string
  amount:      number
  donationId:  string
  adminNotes?: string
}) {
  const formatted = new Intl.NumberFormat('fr-MA', {
    style: 'currency', currency: 'MAD', minimumFractionDigits: 2,
  }).format(amount)

  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Paiement non validé ⚠️</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(donorName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Nous avons examiné votre versement de <strong style="color:#BE1E2D;">${formatted}</strong>,
      mais nous n&apos;avons pas pu le valider.
    </p>
    ${adminNotes ? `
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#9a3412;font-size:13px;">📋 <strong>Motif :</strong> ${adminNotes}</p>
    </div>` : ''}
    <p style="margin:0 0 24px;color:#64748b;font-size:13px;">
      Veuillez soumettre à nouveau votre paiement en vous assurant que le reçu est lisible
      et correspond au bon montant.<br/>
      Référence : <code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px;">${donationId}</code>
    </p>
    <a href="${SITE}/donate" style="${btnStyle}">Soumettre à nouveau</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Pour toute question : <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `⚠️ Votre paiement de ${formatted} n'a pas été validé — EEAM Annexe J5`,
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 5. Paiement en retard
// ══════════════════════════════════════════════════════════════════════════
export async function sendOverdueEmail({
  toEmail, donorName, amount, donationId,
}: {
  toEmail:    string
  donorName:  string
  amount:     number
  donationId: string
}) {
  const formatted = new Intl.NumberFormat('fr-MA', {
    style: 'currency', currency: 'MAD', minimumFractionDigits: 2,
  }).format(amount)

  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Paiement en retard ⏰</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(donorName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Votre paiement de <strong style="color:#BE1E2D;">${formatted}</strong> est marqué en retard.
      Nous vous invitons à régulariser votre situation dès que possible.
    </p>
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#9a3412;font-size:13px;">
        ⏰ Votre engagement mensuel est important pour la progression du projet. Chaque contribution compte !
      </p>
    </div>
    <p style="margin:0 0 24px;color:#64748b;font-size:13px;">
      Référence : <code style="background:#f1f5f9;padding:2px 6px;border-radius:4px;font-size:12px;">${donationId}</code>
    </p>
    <a href="${SITE}/donate" style="${btnStyle}">Régulariser mon paiement</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Pour toute question : <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `⏰ Paiement en retard — EEAM Annexe J5`,
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 6. Engagement complété (pack entièrement payé)
// ══════════════════════════════════════════════════════════════════════════
export async function sendCompletionEmail({
  toEmail, donorName, packName, totalAmount,
}: {
  toEmail:     string
  donorName:   string
  packName:    string
  totalAmount: number
}) {
  const formatted = new Intl.NumberFormat('fr-MA', {
    style: 'currency', currency: 'MAD', minimumFractionDigits: 2,
  }).format(totalAmount)

  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Engagement complété 🎉</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(donorName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Félicitations ! Vous avez complété votre engagement pour le pack
      <strong style="color:#1A7A8A;">${packName}</strong>.
      Votre contribution totale de <strong style="color:#BE1E2D;">${formatted}</strong>
      a été entièrement validée.
    </p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0;color:#166534;font-size:14px;font-weight:600;">
        🙏 Merci infiniment pour votre fidélité et votre générosité !<br/>
        <span style="font-weight:400;">Que Dieu bénisse votre famille et récompense votre sacrifice.</span>
      </p>
    </div>
    <a href="${SITE}/dashboard" style="${btnStyle}">Voir mon tableau de bord</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Pour toute question : <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `🎉 Engagement complété — Merci ${donorName} ! — EEAM Annexe J5`,
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 7. Code de vérification 2FA
// ══════════════════════════════════════════════════════════════════════════
export async function send2FACodeEmail({
  toEmail,
  fullName,
  code,
}: {
  toEmail:  string
  fullName: string
  code:     string
}) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Code de vérification 🔐</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(fullName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Voici votre code de vérification à usage unique.
      Il expire dans <strong>10 minutes</strong>.
    </p>
    <div style="background:#f8fafc;border:2px solid #1A7A8A;border-radius:16px;padding:28px;text-align:center;margin-bottom:24px;">
      <div style="font-size:42px;font-weight:800;letter-spacing:14px;color:#0f172a;font-family:monospace;">${code}</div>
    </div>
    <p style="margin:0 0 12px;color:#64748b;font-size:13px;">
      Ne partagez jamais ce code avec quiconque.
      Si vous n&apos;avez pas tenté de vous connecter, ignorez cet email et changez votre mot de passe.
    </p>
    <p style="margin:0;color:#94a3b8;font-size:12px;">
      Ce code est valable <strong>10 minutes</strong> et ne peut être utilisé qu&apos;une seule fois.
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `🔐 Votre code de connexion : ${code} — EEAM Annexe J5`,
    html,
  })
}

// ── Notifications à l'équipe (Super Admin + Trésorier) ─────────────────────
// Les noms et notes viennent des donateurs : on les échappe avant de les
// mettre dans le HTML.
function esc(v: string | null | undefined): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
function mad(amount: number): string {
  return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD', minimumFractionDigits: 2 }).format(amount)
}

/** Nouveau paiement à valider (donateur avec ou sans compte, ou saisi par le Responsable financier) */
export async function sendStaffNewPaymentEmail({
  to, source, donorName, amount, method, notes,
}: {
  to:        string[]
  source:    'donor' | 'anonymous' | 'finance_manager'
  donorName: string
  amount:    number
  method:    string
  notes?:    string | null
}) {
  if (!to.length) return
  const origin = {
    donor:           'Un donateur inscrit a envoyé un paiement.',
    anonymous:       'Un don sans compte vient d’être envoyé.',
    finance_manager: 'Le Responsable financier a enregistré un paiement.',
  }[source]

  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Nouveau paiement à valider</h2>
    <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">${origin}</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;color:#334155;">
      <tr><td style="padding:6px 0;color:#64748b;">Donateur</td><td style="padding:6px 0;"><strong>${esc(donorName)}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Montant</td><td style="padding:6px 0;"><strong style="color:#BE1E2D;">${mad(amount)}</strong></td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Mode de paiement</td><td style="padding:6px 0;">${esc(method)}</td></tr>
      ${notes ? `<tr><td style="padding:6px 0;color:#64748b;">Note</td><td style="padding:6px 0;">${esc(notes)}</td></tr>` : ''}
    </table>
    <p style="margin:0 0 20px;color:#334155;font-size:14px;">Vérifiez le reçu puis validez ou rejetez le paiement.</p>
    <a href="${SITE}/admin/donations" style="${btnStyle}">Ouvrir les dons</a>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      to.join(', '),
    subject: `Nouveau paiement à valider : ${mad(amount)} — EEAM Annexe J5`,
    html,
  })
}

/** Demande de changement de pack d'un donateur */
export async function sendStaffPackChangeEmail({
  to, donorName, currentPack, requestedPack, note,
}: {
  to:            string[]
  donorName:     string
  currentPack:   string
  requestedPack: string
  note?:         string | null
}) {
  if (!to.length) return
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Demande de changement de pack</h2>
    <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">
      <strong>${esc(donorName)}</strong> souhaite changer de pack.
    </p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;color:#334155;">
      <tr><td style="padding:6px 0;color:#64748b;">Pack actuel</td><td style="padding:6px 0;">${esc(currentPack)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b;">Pack demandé</td><td style="padding:6px 0;"><strong>${esc(requestedPack)}</strong></td></tr>
      ${note ? `<tr><td style="padding:6px 0;color:#64748b;">Message</td><td style="padding:6px 0;">${esc(note)}</td></tr>` : ''}
    </table>
    <a href="${SITE}/admin/commitments" style="${btnStyle}">Voir la demande</a>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      to.join(', '),
    subject: `Demande de changement de pack — ${donorName} — EEAM Annexe J5`,
    html,
  })
}

/** Réponse à une demande de changement de pack */
export async function sendPackChangeDecisionEmail({
  toEmail, donorName, approved, currentPack, requestedPack, monthlyAmount,
}: {
  toEmail:       string
  donorName:     string
  approved:      boolean
  currentPack:   string
  requestedPack: string
  monthlyAmount: number   // mensualité du pack en vigueur après la décision
}) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">${approved ? 'Changement de pack accepté' : 'Changement de pack refusé'}</h2>
    <p style="margin:0 0 12px;color:#475569;font-size:14px;">Bonjour <strong>${esc(firstNameOf(donorName))}</strong>,</p>
    <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">
      ${approved
        ? `Votre demande a été acceptée : vous passez du pack <strong>${esc(currentPack)}</strong> au pack <strong>${esc(requestedPack)}</strong>.`
        : `Votre demande pour passer au pack <strong>${esc(requestedPack)}</strong> n'a pas été acceptée. Vous gardez votre pack actuel, <strong>${esc(currentPack)}</strong>.`}
    </p>
    <p style="margin:0 0 24px;color:#334155;font-size:15px;line-height:1.6;">
      Votre mensualité est de <strong style="color:#BE1E2D;">${mad(monthlyAmount)}</strong>.
    </p>
    <a href="${SITE}/dashboard" style="${btnStyle}">Voir mon espace donateur</a>
    <p style="margin:24px 0 0;color:#94a3b8;font-size:12px;">
      Une question ? Écrivez-nous à <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `${approved ? 'Votre changement de pack est accepté' : 'Votre demande de changement de pack'} — EEAM Annexe J5`,
    html,
  })
}

/** Prévient un donateur que son compte a été supprimé */
export async function sendDonorDeletionEmail({
  toEmail, donorName, reason,
}: {
  toEmail:   string
  donorName: string
  reason?:   string | null
}) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Suppression de votre compte</h2>
    <p style="margin:0 0 12px;color:#475569;font-size:14px;">Bonjour <strong>${esc(firstNameOf(donorName))}</strong>,</p>
    <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">
      Nous vous informons que votre compte donateur sur la plateforme de l'EEAM Annexe J5 a été supprimé
      par l'équipe d'administration. Vous ne pourrez plus vous connecter avec ce compte.
    </p>
    ${reason ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 18px;margin-bottom:16px;">
      <p style="margin:0 0 4px;color:#64748b;font-size:12px;">Motif</p>
      <p style="margin:0;color:#334155;font-size:14px;">${esc(reason)}</p>
    </div>` : ''}
    <p style="margin:0 0 16px;color:#334155;font-size:15px;line-height:1.6;">
      Les dons déjà effectués restent enregistrés dans la comptabilité du projet.
      Merci pour votre générosité.
    </p>
    <p style="margin:0;color:#94a3b8;font-size:12px;">
      Pour toute question, contactez-nous à <a href="mailto:${process.env.GMAIL_USER}" style="color:#1A7A8A;">${process.env.GMAIL_USER}</a>
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: 'Suppression de votre compte — EEAM Annexe J5',
    html,
  })
}

// ── Code de confirmation : réinitialisation des finances (Super Admin) ─────
export async function sendFinanceResetCodeEmail({
  toEmail,
  fullName,
  code,
}: {
  toEmail:  string
  fullName: string
  code:     string
}) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Réinitialisation des finances ⚠️</h2>
    <p style="margin:0 0 20px;color:#475569;font-size:14px;">Bonjour <strong>${firstNameOf(fullName)}</strong>,</p>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Une réinitialisation des données financières a été demandée depuis votre compte Super Admin.
      Pour la confirmer, saisissez ce code. Il expire dans <strong>10 minutes</strong>.
    </p>
    <div style="background:#fef2f2;border:2px solid #dc2626;border-radius:16px;padding:28px;text-align:center;margin-bottom:24px;">
      <div style="font-size:42px;font-weight:800;letter-spacing:14px;color:#0f172a;font-family:monospace;">${code}</div>
    </div>
    <p style="margin:0;color:#64748b;font-size:13px;">
      Si vous n&apos;êtes pas à l&apos;origine de cette demande, ne saisissez pas ce code et changez votre mot de passe.
    </p>
  `)

  await sendViaGmail({
    from:    FROM,
    to:      toEmail,
    subject: `⚠️ Code de réinitialisation des finances : ${code} — EEAM Annexe J5`,
    html,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 8. Test de connexion SMTP (utilitaire admin)
// ══════════════════════════════════════════════════════════════════════════
export async function verifyEmailConnection(): Promise<boolean> {
  try {
    // On vérifie juste que le refresh token permet d'obtenir un access token.
    // (getProfile exigerait un scope de lecture qu'on n'accorde pas ; le scope
    //  gmail.send suffit pour l'envoi.)
    const { token } = await oauth2.getAccessToken()
    return !!token
  } catch {
    return false
  }
}

// Échappe le HTML des valeurs saisies par l'utilisateur (anti-injection dans l'email).
function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// ══════════════════════════════════════════════════════════════════════════
// 9. Notification interne — nouveau message de contact
// ══════════════════════════════════════════════════════════════════════════
export async function sendContactNotificationEmail({
  name, email, subject, message,
}: {
  name?:    string
  email?:   string
  subject?: string
  message:  string
}) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Nouveau message de contact</h2>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Un message a été envoyé depuis le formulaire de contact du site.
    </p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 20px;margin-bottom:20px;">
      <p style="margin:0 0 8px;color:#334155;font-size:14px;"><strong>Nom :</strong> ${escapeHtml(name || '—')}</p>
      <p style="margin:0 0 8px;color:#334155;font-size:14px;"><strong>Email :</strong> ${escapeHtml(email || '—')}</p>
      <p style="margin:0;color:#334155;font-size:14px;"><strong>Sujet :</strong> ${escapeHtml(subject || '—')}</p>
    </div>
    <div style="background:#ffffff;border-left:3px solid #1A7A8A;padding:12px 16px;">
      <p style="margin:0;color:#0f172a;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(message)}</p>
    </div>
  `)

  await sendViaGmail({
    to:      process.env.GMAIL_USER || '',
    subject: `Nouveau message de contact${subject ? ` — ${subject}` : ''}`,
    html,
    replyTo: email || undefined,
  })
}

// ══════════════════════════════════════════════════════════════════════════
// 10. Notification interne — nouvel abonné newsletter
// ══════════════════════════════════════════════════════════════════════════
export async function sendNewsletterNotificationEmail({ email }: { email: string }) {
  const html = emailWrapper(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Nouvel abonné à la newsletter</h2>
    <p style="margin:0 0 20px;color:#334155;font-size:15px;line-height:1.6;">
      Une personne s'est inscrite pour recevoir les actualités de l'EEAM Annexe J5 :
    </p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px 20px;">
      <p style="margin:0;color:#166534;font-size:15px;font-weight:600;">${escapeHtml(email)}</p>
    </div>
  `)

  await sendViaGmail({
    to:      process.env.GMAIL_USER || '',
    subject: 'Nouvel abonné à la newsletter — EEAM Annexe J5',
    html,
  })
}
