'use client'

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faFacebookF, faInstagram, faYoutube } from '@fortawesome/free-brands-svg-icons'
import { SOCIAL_LINKS } from '@/lib/social'

const ITEMS = [
  { href: SOCIAL_LINKS.facebook,  icon: faFacebookF, label: 'Facebook'  },
  { href: SOCIAL_LINKS.instagram, icon: faInstagram, label: 'Instagram' },
  { href: SOCIAL_LINKS.youtube,   icon: faYoutube,   label: 'YouTube'   },
] as const

/**
 * Boutons réseaux sociaux (Font Awesome).
 * `size` contrôle le diamètre du bouton ; l'icône suit via font-size.
 */
export default function SocialLinks({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {ITEMS.map(s => (
        <a
          key={s.label}
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={s.label}
          className="w-9 h-9 rounded-full bg-[var(--bg-card)] border border-[var(--bd)] flex items-center justify-center text-[15px] text-[var(--tx-2)] hover:text-accent hover:border-accent/40 transition-colors"
        >
          <FontAwesomeIcon icon={s.icon} />
        </a>
      ))}
    </div>
  )
}
