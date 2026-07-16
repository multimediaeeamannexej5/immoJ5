import { Quote } from 'lucide-react'
import type { Testimonial } from '@/types'
import { getI18n } from '@/i18n/server'

type Props = { testimonials: Testimonial[] }

export default async function TestimonialsSection({ testimonials }: Props) {
  if (testimonials.length === 0) return null

  const { t } = await getI18n()
  const ts = t.home.testimonials

  return (
    <section className="py-20 px-4 sm:px-6 lg:px-8 bg-[var(--bg-base)]">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <span className="text-accent text-sm font-semibold uppercase tracking-widest">{ts.badge}</span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[var(--tx-1)] mt-2">{ts.title}</h2>
          <p className="text-[var(--tx-3)] mt-3">{ts.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map(item => {
            const initials = item.author_name
              .split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

            return (
              <div key={item.id}
                className="bg-[var(--bg-card)] border border-[var(--bd)] rounded-2xl p-6 hover:border-accent/30 transition-colors">
                <Quote className="w-6 h-6 text-accent/40 mb-4" />
                <p className="text-[var(--tx-2)] text-sm leading-relaxed mb-6 italic">
                  &ldquo;{item.content}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  {item.avatar_url ? (
                    <img src={item.avatar_url} alt={item.author_name}
                      className="w-9 h-9 rounded-full object-cover border border-accent/30" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center">
                      <span className="text-accent text-xs font-bold">{initials}</span>
                    </div>
                  )}
                  <div>
                    <div className="text-[var(--tx-1)] text-sm font-medium">{item.author_name}</div>
                    <div className="text-[var(--tx-4)] text-xs">{ts.donor}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
