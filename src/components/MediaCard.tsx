import { motion } from 'framer-motion'
import { Bookmark, BookmarkCheck, Check, Clapperboard, Play, Star } from 'lucide-react'
import { KIND_LABEL, type MediaItem } from '../lib/media'

interface MediaCardProps {
  item: MediaItem
  onSelect: (item: MediaItem) => void
  onPlay: (item: MediaItem) => void
  inList: boolean
  onToggleList: (item: MediaItem) => void
  progress?: number // 0–100 from watch history
  fixedWidth?: boolean
}

export default function MediaCard({
  item,
  onSelect,
  onPlay,
  inList,
  onToggleList,
  progress,
  fixedWidth = true,
}: MediaCardProps) {
  const playable = !!item.streamUrl || !!item.trailerYoutubeId
  const finished = progress !== undefined && progress >= 95

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      className={`group shrink-0 ${fixedWidth ? 'w-[150px] sm:w-[172px]' : 'w-full'}`}
    >
      <div
        onClick={() => onSelect(item)}
        className="relative cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] transition group-hover:border-[var(--accent)]/60"
        role="button"
        tabIndex={0}
        aria-label={`${item.title} details`}
        onKeyDown={(e) => e.key === 'Enter' && onSelect(item)}
      >
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.title}
            loading="lazy"
            className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-[1.06]"
          />
        ) : (
          <div className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-2 bg-white/[0.05] text-white/30">
            <Clapperboard size={34} />
            <span className="px-3 text-center text-xs font-semibold">No poster</span>
          </div>
        )}

        {/* kind + rating badges */}
        <span className="absolute top-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur">
          {KIND_LABEL[item.kind]}
        </span>
        {item.rating !== undefined && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-bold text-[var(--accent)] backdrop-blur">
            <Star size={11} fill="currentColor" strokeWidth={0} />
            {item.rating.toFixed(1)}
          </span>
        )}
        {finished && (
          <span className="absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-black">
            <Check size={13} strokeWidth={3} />
          </span>
        )}

        {/* hover play */}
        <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition duration-300 group-hover:opacity-100">
          <span className="flex h-12 w-12 scale-75 items-center justify-center rounded-full bg-[var(--accent)] text-black shadow-xl transition duration-300 group-hover:scale-100">
            <Play size={20} fill="currentColor" strokeWidth={0} className="ml-0.5" />
          </span>
        </span>

        {/* quick actions */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onPlay(item)
          }}
          className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-[var(--accent)] hover:text-black"
          aria-label={`Play trailer for ${item.title}`}
        >
          <Play size={14} fill="currentColor" strokeWidth={0} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleList(item)
          }}
          className={`absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur transition ${
            inList
              ? 'bg-[var(--accent)] text-black opacity-100'
              : 'bg-black/70 text-white opacity-0 hover:bg-[var(--accent)] hover:text-black group-hover:opacity-100'
          }`}
          aria-label={inList ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
        >
          {inList ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
        </button>

        {/* watch progress */}
        {progress !== undefined && progress > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
            <div className="h-full bg-[var(--accent)]" style={{ width: `${Math.min(progress, 100)}%` }} />
          </div>
        )}
        {playable && item.poster && progress === undefined && (
          <span className="absolute right-2 bottom-2 sr-only">Trailer available</span>
        )}
      </div>

      <div className="px-0.5 pt-2.5">
        <h3
          onClick={() => onSelect(item)}
          className="cursor-pointer truncate text-sm font-semibold transition group-hover:text-[var(--accent)]"
          title={item.title}
        >
          {item.title}
        </h3>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/40">
          {item.year && <span>{item.year}</span>}
          {item.year && item.genres[0] && <span>·</span>}
          {item.genres[0] && <span className="truncate">{item.genres[0]}</span>}
        </p>
      </div>
    </motion.article>
  )
}
