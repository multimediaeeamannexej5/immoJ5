import { Youtube } from 'lucide-react'
import VideoEmbed from '@/components/VideoEmbed'
import { getI18n } from '@/i18n/server'

// Vidéo de présentation affichée sur l'accueil, juste après le carrousel.
export default async function VideoSection() {
  const { t } = await getI18n()
  const v = t.home.video

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 bg-[var(--bg-base)]">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-accent/10 border border-accent/30 text-accent text-sm font-medium mb-4">
            <Youtube className="w-4 h-4" />
            {v.badge}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--tx-1)] mb-3">
            {v.title}
          </h2>
          <p className="text-[var(--tx-3)] text-base max-w-xl mx-auto">
            {v.subtitle}
          </p>
        </div>

        <VideoEmbed id="YpSgIK4ElA4" title={v.title} />
      </div>
    </section>
  )
}
