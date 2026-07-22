import { redirect } from 'next/navigation'

// Ancienne page de connexion en doublon → on redirige vers /auth/login,
// la seule maintenue (multilingue, 2FA, mot de passe oublié).
export default function LegacyLoginPage() {
  redirect('/auth/login')
}
