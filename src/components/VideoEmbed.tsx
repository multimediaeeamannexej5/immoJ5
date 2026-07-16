/**
 * Lecteur YouTube responsive (ratio 16:9), chargé en lazy.
 * Composant serveur — aucune interactivité nécessaire.
 */
export default function VideoEmbed({ id, title }: { id: string; title: string }) {
  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden border border-[var(--bd)] bg-black shadow-lg"
      style={{ paddingBottom: '56.25%' }}
    >
      <iframe
        className="absolute inset-0 w-full h-full"
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        loading="lazy"
      />
    </div>
  )
}
