import Link from 'next/link'
import { Heart, Target, Building2, CheckCircle2, CreditCard, Users, ArrowRight, Youtube } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import VideoEmbed from '@/components/VideoEmbed'
import { formatMAD } from '@/lib/utils'
import { getI18n } from '@/i18n/server'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'À propos du Projet Immobilier',
  description:
    "Découvrez la vision et les objectifs du Projet Immobilier de l'Église Évangélique au Maroc — Annexe J5. Un projet de foi collectif pour bâtir notre lieu de culte permanent.",
  openGraph: {
    title:       'À propos du Projet Immobilier | EEAM Annexe J5',
    description: "La vision, les objectifs et les engagements de l'EEAM Annexe J5 pour son projet de construction.",
    images: [{ url: '/images/paroisse1.png', alt: 'EEAM Annexe J5' }],
  },
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://eeam-annexej5.ma'}/about`,
  },
}

export default async function AboutPage() {
  const { t } = await getI18n()
  const a = t.about

  return (
    <main className="bg-[var(--bg-base)] min-h-screen">
      <Navbar />

      {/* ── Hero ──────────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(26,122,138,0.10),transparent)]" />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/30 text-accent text-sm font-medium mb-6">
            <Heart className="w-3.5 h-3.5 fill-current" />
            {a.hero.badge}
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[var(--tx-1)] leading-tight mb-6">
            {a.hero.titleBefore}{' '}
            <span className="text-accent">{a.hero.titleHighlight}</span>
          </h1>
          <p className="text-[var(--tx-3)] text-lg sm:text-xl max-w-3xl mx-auto leading-relaxed">
            {a.hero.subtitle}
          </p>
        </div>
      </section>

      {/* ── Notre vision ──────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-8 sm:p-10">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
                <Target className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-1">{a.vision.title}</h2>
                <div className="w-12 h-1 bg-accent rounded-full" />
              </div>
            </div>
            <div className="space-y-4 text-[var(--tx-2)] leading-relaxed text-base sm:text-lg">
              <p>{a.vision.p1}</p>
              <p>{a.vision.p2}</p>
              <blockquote className="pl-4 border-l-4 border-accent my-6 italic text-[var(--tx-3)]">
                &ldquo;{a.vision.quote}&rdquo;
                <span className="block mt-1 text-sm not-italic font-medium text-accent">{a.vision.quoteRef}</span>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pourquoi un nouveau temple ─────────────────────────────────── */}
      <section className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start gap-4 mb-8">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-1">{a.why.title}</h2>
              <div className="w-12 h-1 bg-emerald-500 rounded-full" />
            </div>
          </div>
          <p className="text-[var(--tx-2)] text-base sm:text-lg leading-relaxed mb-8">
            {a.why.intro}
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            {a.why.cards.map(item => (
              <div key={item.title} className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-xl p-5 flex gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-[var(--tx-1)] font-semibold text-sm mb-1">{item.title}</p>
                  <p className="text-[var(--tx-3)] text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Le Projet Immobilier ───────────────────────────────────────── */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-br from-accent/10 to-accent/5 border border-accent/25 rounded-2xl p-8 sm:p-10">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center flex-shrink-0">
                <CreditCard className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-1">{a.project.title}</h2>
                <div className="w-12 h-1 bg-accent rounded-full" />
              </div>
            </div>
            <p className="text-[var(--tx-2)] text-base sm:text-lg leading-relaxed mb-6">
              {a.project.p1}
            </p>
            <div className="bg-[var(--bg-base)] border border-accent/20 rounded-xl p-6 text-center">
              <p className="text-[var(--tx-4)] text-sm uppercase tracking-wider mb-1">{a.project.amountLabel}</p>
              <p className="text-4xl sm:text-5xl font-bold text-accent">{formatMAD(2405000)}</p>
              <p className="text-[var(--tx-4)] text-sm mt-2">
                {a.project.amountNote}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Nos engagements ───────────────────────────────────────────── */}
      <section className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start gap-4 mb-8">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center flex-shrink-0">
              <Users className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-1">{a.commitments.title}</h2>
              <div className="w-12 h-1 bg-blue-500 rounded-full" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {a.commitments.cards.map((item, i) => (
              <div key={item.title} className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-xl p-5 flex gap-4">
                <span className="text-3xl font-black text-[var(--bd)] leading-none flex-shrink-0">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="text-[var(--tx-1)] font-semibold text-sm mb-1">{item.title}</p>
                  <p className="text-[var(--tx-3)] text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Comment contribuer ────────────────────────────────────────── */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-2">{a.how.title}</h2>
          <div className="w-12 h-1 bg-accent rounded-full mb-8" />
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            {a.how.steps.map(item => (
              <div key={item.step} className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-xl p-5">
                <p className="text-accent text-xs font-bold uppercase tracking-wider mb-1">{item.step}</p>
                <p className="text-[var(--tx-1)] font-semibold mb-2">{item.title}</p>
                <p className="text-[var(--tx-3)] text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/donate"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-accent text-white font-bold hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20">
              <Heart className="w-4 h-4 fill-current" />
              {a.how.ctaDonate}
            </Link>
            <Link href="/auth/register"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--bd)] text-[var(--tx-1)] font-medium hover:border-accent transition-colors">
              {a.how.ctaRegister}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Ensemble construisons l'avenir ────────────────────────────── */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-8 sm:p-10 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-4">
              {a.together.title}
            </h2>
            <p className="text-[var(--tx-2)] text-base sm:text-lg leading-relaxed max-w-2xl mx-auto mb-6">
              {a.together.p1}
            </p>
            <p className="text-accent font-semibold text-lg">
              {a.together.tagline}
            </p>
          </div>
        </div>
      </section>

      {/* ── Nos vidéos ────────────────────────────────────────────────── */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/30 text-accent text-sm font-medium mb-4">
              <Youtube className="w-4 h-4" />
              {a.videos.badge}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-2">{a.videos.title}</h2>
            <p className="text-[var(--tx-3)]">{a.videos.subtitle}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { id: 'yPa7kvpXKtA', title: a.videos.v1 },
              { id: 'gCSIZtGHoas', title: a.videos.v2 },
              { id: 's5j9n0u7D38', title: a.videos.v3 },
            ].map(v => (
              <div key={v.id}>
                <VideoEmbed id={v.id} title={v.title} />
                <p className="text-[var(--tx-2)] text-sm font-medium mt-2.5">{v.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
