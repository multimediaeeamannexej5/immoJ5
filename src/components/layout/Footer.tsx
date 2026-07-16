import Image from 'next/image'
import Link from 'next/link'
import { Mail, Phone } from 'lucide-react'
import SocialLinks from '@/components/SocialLinks'
import NewsletterForm from '@/components/layout/NewsletterForm'
import { getI18n } from '@/i18n/server'

export default async function Footer() {
  const { t } = await getI18n()

  const links = [
    { href: '/',        label: t.nav.home },
    { href: '/donate',  label: t.footer.donate },
    { href: '/about',   label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ]

  return (
    <footer className="bg-[var(--bg-base)] border-t border-[var(--bd)] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

          {/* Brand + réseaux sociaux */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 bg-white p-0.5 shadow-sm overflow-hidden flex-shrink-0">
                <Image
                  src="/images/logo_eeam.jpg"
                  alt="EEAM"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-bold text-[var(--tx-1)] text-lg">
                EEAM<span className="text-accent"> Annexe J5</span>
              </span>
            </div>
            <p className="text-[var(--tx-3)] text-sm leading-relaxed mb-5">
              {t.footer.tagline}
            </p>
            <SocialLinks />
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-[var(--tx-1)] font-semibold mb-4">{t.footer.navigation}</h4>
            <ul className="space-y-2">
              {links.map(link => (
                <li key={link.href}>
                  <Link href={link.href} className="text-[var(--tx-3)] hover:text-accent text-sm transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-[var(--tx-1)] font-semibold mb-4">{t.footer.newsletter}</h4>
            <p className="text-[var(--tx-3)] text-sm mb-3">
              {t.footer.newsletterDesc}
            </p>
            <NewsletterForm />
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[var(--tx-1)] font-semibold mb-4">{t.footer.contact}</h4>
            <ul className="space-y-3">
              <li className="flex items-center gap-2 text-[var(--tx-3)] text-sm">
                <Mail className="w-4 h-4 text-accent flex-shrink-0" />
                <span className="break-all">multimedia.eeam.annexej5@gmail.com</span>
              </li>
              <li className="flex items-center gap-2 text-[var(--tx-3)] text-sm">
                <Phone className="w-4 h-4 text-accent flex-shrink-0" />
                +212 656-045138
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[var(--bd)] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[var(--tx-4)] text-xs">
            © {new Date().getFullYear()} EEAM Annexe J5. {t.footer.rights}
          </p>
          <Link href="/confidentialite" className="text-[var(--tx-4)] hover:text-accent text-xs transition-colors">
            {t.footer.privacy}
          </Link>
        </div>
      </div>
    </footer>
  )
}
