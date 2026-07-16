import type { Metadata } from 'next'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import { getI18n } from '@/i18n/server'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://eeam-annexej5.ma'
const CONTACT_EMAIL = 'multimedia.eeam.annexej5@gmail.com'

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description:
    "Politique de confidentialité de l'EEAM Annexe J5 : quelles données nous collectons, pourquoi, et comment exercer vos droits.",
  alternates: { canonical: `${SITE_URL}/confidentialite` },
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-xl font-bold text-[var(--tx-1)] mb-3">{title}</h2>
      <div className="space-y-3 text-[var(--tx-3)] text-sm leading-relaxed">{children}</div>
    </section>
  )
}

function MailLink() {
  return <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent hover:underline">{CONTACT_EMAIL}</a>
}

export default async function PrivacyPage() {
  const { t } = await getI18n()
  const p = t.privacy

  return (
    <main className="bg-[var(--bg-base)] min-h-screen">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--tx-1)] mb-2">
          {p.title}
        </h1>
        <p className="text-[var(--tx-4)] text-sm mb-10">{p.lastUpdated}</p>

        <Section title={p.s1.title}>
          <p>{p.s1.p1}</p>
          <p>{p.s1.p2a} <MailLink />.</p>
        </Section>

        <Section title={p.s2.title}>
          <p>{p.s2.intro}</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{p.s2.li1}</li>
            <li>{p.s2.li2}</li>
            <li>{p.s2.li3}</li>
            <li>{p.s2.li4}</li>
            <li>{p.s2.li5}</li>
            <li>{p.s2.li6}</li>
          </ul>
        </Section>

        <Section title={p.s3.title}>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{p.s3.li1}</li>
            <li>{p.s3.li2}</li>
            <li>{p.s3.li3}</li>
            <li>{p.s3.li4}</li>
            <li>{p.s3.li5}</li>
          </ul>
        </Section>

        <Section title={p.s4.title}>
          <p>{p.s4.p1}</p>
        </Section>

        <Section title={p.s5.title}>
          <p>{p.s5.intro}</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>{p.s5.li1}</li>
            <li>{p.s5.li2}</li>
            <li>{p.s5.li3}</li>
          </ul>
          <p>{p.s5.p1}</p>
        </Section>

        <Section title={p.s6.title}>
          <p>{p.s6.p1}</p>
        </Section>

        <Section title={p.s7.title}>
          <p>{p.s7.p1}</p>
        </Section>

        <Section title={p.s8.title}>
          <p>{p.s8.p1a} <MailLink />. {p.s8.p1b}</p>
        </Section>

        <Section title={p.s9.title}>
          <p>{p.s9.p1}</p>
        </Section>

        <Section title={p.s10.title}>
          <p>{p.s10.p1}</p>
        </Section>
      </div>

      <Footer />
    </main>
  )
}
