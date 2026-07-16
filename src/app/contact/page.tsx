import Image from 'next/image'
import Link from 'next/link'
import { Mail, Phone, MapPin, ExternalLink } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import SocialLinks from '@/components/SocialLinks'
import ContactForm from '@/components/ContactForm'
import { getI18n } from '@/i18n/server'

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Nous contacter',
  description:
    "Contactez l'Église Évangélique au Maroc — Annexe J5. Retrouvez nos coordonnées, notre adresse à Rabat et les contacts pour la diaspora.",
  openGraph: {
    title:       'Contact | EEAM Annexe J5',
    description: "Coordonnées et adresse de l'EEAM Annexe J5 à Rabat, Maroc.",
  },
  alternates: {
    canonical: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://eeam-annexej5.ma'}/contact`,
  },
}

type CatKey = 'central' | 'j5' | 'diaspora'

const CONTACTS: { image: string; name: string; catKey: CatKey; phone: string }[] = [
  { image: '/images/paroisse1.png', name: 'Boris ABALO',    catKey: 'central',  phone: '+212 691-052394' },
  { image: '/images/paroisse2.png', name: 'Michelle LAKPA', catKey: 'central',  phone: '+212 634-904551' },
  { image: '/images/J5.png',        name: 'Edgar LADISLAS', catKey: 'j5',       phone: '+212 695-723410' },
  { image: '/images/Diaspora.png',  name: 'Vanne NKOY',     catKey: 'diaspora', phone: '+212 673-623053' },
]

const MAPS_EMBED = 'https://maps.google.com/maps?q=44+avenue+allal+ben+abdellah+Rabat+Maroc&output=embed&hl=fr'
const MAPS_LINK  = 'https://maps.google.com/?q=44+avenue+allal+ben+abdellah+Rabat+Maroc'

export default async function ContactPage() {
  const { t } = await getI18n()
  const c = t.contact

  return (
    <main className="bg-[var(--bg-base)] min-h-screen">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24">

        {/* ── En-tête ───────────────────────────────────────────── */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/30 text-accent text-sm font-medium mb-4">
            <Mail className="w-3.5 h-3.5" />
            {c.badge}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--tx-1)] mb-3">
            {c.title}
          </h1>
          <p className="text-[var(--tx-3)] text-base sm:text-lg max-w-2xl">
            {c.subtitle}
          </p>
        </div>

        {/* ── Infos église + Carte ──────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-14">

          {/* Infos */}
          <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-7 flex flex-col gap-6">
            {/* Logo + nom */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-white p-1 shadow-sm overflow-hidden flex-shrink-0">
                <Image src="/images/logo_eeam.jpg" alt="EEAM" width={44} height={44}
                  className="w-full h-full object-contain" />
              </div>
              <div>
                <p className="text-[var(--tx-1)] font-bold text-base leading-tight">EEAM Annexe J5</p>
                <p className="text-[var(--tx-4)] text-xs">Église Évangélique au Maroc</p>
              </div>
            </div>

            {/* Adresse */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <MapPin className="w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="text-[var(--tx-1)] text-sm font-medium">{c.address}</p>
                <p className="text-[var(--tx-3)] text-sm mt-0.5 leading-relaxed">
                  44 avenue Allal Ben Abdellah Hassan<br />
                  Rabat, Maroc
                </p>
                <Link href={MAPS_LINK} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-accent text-xs font-medium mt-2 hover:underline">
                  {c.seeOnMaps} <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* Email */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Mail className="w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="text-[var(--tx-1)] text-sm font-medium">{c.email}</p>
                <a href="mailto:multimedia.eeam.annexej5@gmail.com"
                  className="text-[var(--tx-3)] text-sm mt-0.5 hover:text-accent transition-colors break-all">
                  multimedia.eeam.annexej5@gmail.com
                </a>
              </div>
            </div>

            {/* Téléphone église */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Phone className="w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="text-[var(--tx-1)] text-sm font-medium">{c.phone}</p>
                <a href="tel:+212656045138"
                  className="text-[var(--tx-3)] text-sm mt-0.5 hover:text-accent transition-colors">
                  +212 656-045138
                </a>
              </div>
            </div>

            {/* Fr. Albert */}
            <div className="pt-4 border-t border-[var(--bd)]">
              <p className="text-[var(--tx-4)] text-xs uppercase tracking-widest mb-2">{c.adminRole}</p>
              <p className="text-[var(--tx-1)] text-sm font-semibold">Fr. Albert</p>
              <p className="text-[var(--tx-4)] text-xs mt-0.5">{c.assistantRole}</p>
            </div>

            {/* Réseaux sociaux */}
            <div className="pt-4 border-t border-[var(--bd)]">
              <p className="text-[var(--tx-4)] text-xs uppercase tracking-widest mb-3">{c.followUs}</p>
              <SocialLinks />
            </div>
          </div>

          {/* Carte Google Maps */}
          <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl overflow-hidden min-h-[320px]">
            <iframe
              src={MAPS_EMBED}
              width="100%"
              height="100%"
              style={{ minHeight: '320px', border: 0, display: 'block' }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="EEAM Annexe J5 — Rabat"
            />
          </div>
        </div>

        {/* ── Formulaire de contact ─────────────────────────────── */}
        <div className="mb-14">
          <h2 className="text-[var(--tx-1)] font-bold text-xl mb-2">{c.formTitle}</h2>
          <p className="text-[var(--tx-3)] text-sm mb-8">
            {c.formSubtitle}
          </p>
          <div className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-7">
            <ContactForm />
          </div>
        </div>

        {/* ── Contacts par zone ────────────────────────────────── */}
        <div>
          <h2 className="text-[var(--tx-1)] font-bold text-xl mb-2">{c.contactsTitle}</h2>
          <p className="text-[var(--tx-3)] text-sm mb-8">
            {c.contactsSubtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CONTACTS.map(person => (
              <div key={person.name}
                className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl overflow-hidden hover:border-accent/30 transition-colors group">

                {/* Badge catégorie */}
                <div className={`px-4 py-2 text-xs font-semibold uppercase tracking-widest ${
                  person.catKey === 'diaspora'
                    ? 'bg-blue-500/10 text-blue-400 border-b border-blue-500/20'
                    : person.catKey === 'j5'
                    ? 'bg-accent/10 text-accent border-b border-accent/20'
                    : 'bg-[var(--bg-base)] text-[var(--tx-4)] border-b border-[var(--bd)]'
                }`}>
                  {c.categories[person.catKey]}
                </div>

                {/* Image (contient déjà le nom + téléphone) */}
                <div className="p-4">
                  <Image
                    src={person.image}
                    alt={person.name}
                    width={400}
                    height={200}
                    className="w-full h-auto rounded-xl"
                  />
                </div>

                {/* Lien d'appel */}
                <div className="px-4 pb-4">
                  <a href={`tel:${person.phone.replace(/[\s-]/g, '')}`}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-accent/10 border border-accent/20 text-accent text-sm font-medium hover:bg-accent/20 transition-colors group-hover:border-accent/40">
                    <Phone className="w-4 h-4" />
                    {c.call}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      <Footer />
    </main>
  )
}
