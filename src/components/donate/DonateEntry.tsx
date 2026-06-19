'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Heart, LogIn, ArrowRight, ArrowLeft, UserPlus, Zap } from 'lucide-react'
import QuickDonateSection from '@/components/home/QuickDonateSection'

/**
 * Point d'entrée de la page /don pour les visiteurs non connectés.
 * Affiche deux propositions :
 *   1. Faire un don sans créer de compte → procédure anonyme directe
 *   2. Accéder à son compte (connexion)
 */
export default function DonateEntry() {
  const [mode, setMode] = useState<'choice' | 'anonymous'>('choice')

  /* ── Procédure « sans compte » (réutilise le flux éprouvé) ───────── */
  if (mode === 'anonymous') {
    return (
      <div className="pt-24 pb-4">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setMode('choice')}
            className="inline-flex items-center gap-1.5 text-[var(--tx-3)] hover:text-accent text-sm font-medium transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Autres options
          </button>
        </div>
        <QuickDonateSection />
      </div>
    )
  }

  /* ── Écran de choix ──────────────────────────────────────────────── */
  return (
    <section className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 pt-28 pb-16">
      <div className="max-w-3xl w-full">

        {/* En-tête */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/30 text-accent text-sm font-medium mb-4">
            <Heart className="w-3.5 h-3.5 fill-current" />
            Faire un don
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--tx-1)] mb-3">
            Comment souhaitez-vous contribuer ?
          </h1>
          <p className="text-[var(--tx-3)] text-base max-w-xl mx-auto">
            Donnez en quelques secondes, ou connectez-vous pour suivre vos contributions.
          </p>
        </div>

        {/* Deux propositions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

          {/* Sans créer de compte */}
          <button
            onClick={() => setMode('anonymous')}
            className="group text-left bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-6 hover:border-accent transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/10 flex flex-col"
          >
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mb-4">
              <Zap className="w-5 h-5 text-accent" />
            </div>
            <h2 className="text-[var(--tx-1)] font-bold text-lg mb-2">
              Sans créer de compte
            </h2>
            <p className="text-[var(--tx-3)] text-sm leading-relaxed flex-1">
              Faites un don rapide, sans inscription. Choisissez un montant, payez et
              joignez votre reçu.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-accent text-sm font-bold">
              Continuer sans compte
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>

          {/* Accéder à son compte */}
          <Link
            href="/auth/login"
            className="group text-left bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-6 hover:border-accent transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/10 flex flex-col"
          >
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mb-4">
              <LogIn className="w-5 h-5 text-accent" />
            </div>
            <h2 className="text-[var(--tx-1)] font-bold text-lg mb-2">
              Accéder à mon compte
            </h2>
            <p className="text-[var(--tx-3)] text-sm leading-relaxed flex-1">
              Connectez-vous pour gérer votre engagement mensuel et suivre l&apos;historique
              de vos dons.
            </p>
            <span className="mt-5 inline-flex items-center gap-2 text-accent text-sm font-bold">
              Se connecter
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>

        </div>

        {/* Lien création de compte */}
        <p className="text-center text-[var(--tx-4)] text-sm mt-6">
          Pas encore de compte ?{' '}
          <Link href="/auth/register" className="inline-flex items-center gap-1 text-accent font-medium hover:underline">
            <UserPlus className="w-3.5 h-3.5" />
            Créer un compte gratuit
          </Link>
        </p>

      </div>
    </section>
  )
}
