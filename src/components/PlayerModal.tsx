import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { ExternalLink, Play, X } from 'lucide-react'
import { trailerSearchUrl, type MediaItem } from '../lib/media'

interface PlayerModalProps {
  item: MediaItem
  onClose: () => void
  onProgress: (item: MediaItem, percent: number) => void
}

export default function PlayerModal({ item, onClose, onProgress }: PlayerModalProps) {
  const lastSavedRef = useRef(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget
    if (!v.duration || Number.isNaN(v.duration)) return
    const percent = (v.currentTime / v.duration) * 100
    // save at most every ~5 seconds of playback
    if (Math.abs(percent - lastSavedRef.current) >= 2 || percent > 97) {
      lastSavedRef.current = percent
      onProgress(item, Math.min(100, Math.round(percent)))
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex flex-col bg-black/95 backdrop-blur"
      role="dialog"
      aria-label={`Playing ${item.title}`}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg font-bold">{item.title}</h2>
          <p className="text-xs text-white/45">
            {item.streamUrl
              ? 'Public-domain film · streaming from Archive.org'
              : item.trailerYoutubeId
                ? 'Official trailer · YouTube'
                : 'Trailer'}
          </p>
        </div>
        <button
          onClick={onClose}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08] transition hover:bg-[var(--accent)] hover:text-black"
          aria-label="Close player"
        >
          <X size={19} />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-6">
        {item.streamUrl ? (
          <video
            key={item.uid}
            src={item.streamUrl}
            poster={item.poster}
            controls
            autoPlay
            className="max-h-full w-full max-w-5xl rounded-2xl bg-black shadow-2xl"
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => onProgress(item, 100)}
          >
            Your browser does not support the video tag.
          </video>
        ) : item.trailerYoutubeId ? (
          <iframe
            key={item.uid}
            src={`https://www.youtube-nocookie.com/embed/${item.trailerYoutubeId}?autoplay=1&rel=0`}
            title={`${item.title} trailer`}
            className="aspect-video w-full max-w-5xl rounded-2xl bg-black shadow-2xl"
            allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <div className="w-full max-w-xl rounded-3xl border border-white/12 bg-white/[0.04] p-8 text-center">
            {item.poster && (
              <img src={item.poster} alt="" className="mx-auto h-44 rounded-xl object-cover shadow-xl" />
            )}
            <h3 className="mt-5 font-display text-xl font-bold">Trailer not embedded for this title</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              This API doesn&apos;t provide an embeddable trailer for “{item.title}”, but the official
              trailer is one tap away on YouTube.
            </p>
            <a
              href={trailerSearchUrl(item)}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-red-500 active:scale-95"
            >
              <Play size={17} /> Watch trailer on YouTube <ExternalLink size={14} />
            </a>
          </div>
        )}
      </div>
    </motion.div>
  )
}
