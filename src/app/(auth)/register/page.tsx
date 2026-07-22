import { redirect } from 'next/navigation'

// Ancien formulaire d'inscription en doublon.
// On redirige vers le formulaire officiel (/auth/register) : lui seul porte
// la protection anti-robot (honeypot + Turnstile), le multilingue et les
// champs Prénom/Nom. Laisser ce doublon actif ouvrirait une porte aux bots.
export default function LegacyRegisterPage() {
  redirect('/auth/register')
}
