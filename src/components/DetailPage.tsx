import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Clapperboard,
  Clock,
  Play,
  Plus,
  Star,
  Tv,
} from 'lucide-react'
import { fetchCast, KIND_LABEL, type CastMember, type MediaItem } from '../lib/media'
import MediaRow from './MediaRow'

interface DetailPageProps {
  item: MediaItem
  onBack: () => void
  onPlay: (item: MediaItem) => void
  onTrailer: (item: MediaItem) => void
  inList: boolean
  onToggleList: (item: MediaItem) => void
  recommendations: MediaItem[]
  onSelectItem: (item: MediaItem) => void
  myListUids: Set<string>
  progressMap: Map<string, number>
}

export default function DetailPage({
  item,
  onBack,
  onPlay,
  onTrailer,
  inList,
  onToggleList,
  recommendations,
  onSelectItem,
  myListUids,
  progressMap,
}: DetailPageProps) {
  const [cast, setCast] = useState<CastMember[]>([])

  useEffect(() => {
    if (item.source !== 'tvmaze') {
      setCast([])
      return
    }
    let cancelled = false
    fetchCast(item.sourceId).then((c) => {
      if (!cancelled) setCast(c)
    })
    return () => {
      cancelled = true
    }
  }, [item])

  const redChip =
    item.network || item.badge || item.genres[item.genres.length - 1]

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="-mx-4 -mt-6 sm:-mx-6"
    >
      {/* backdrop hero */}
      <section className="relative overflow-hidden">
        {(item.backdrop || item.poster) && (
          <img
            src={item.backdrop || item.poster}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        )}
        <div className="absolute inset-0 bg-black/55" />

        <div className="relative mx-auto max-w-[1400px] px-4 pt-6 pb-16 sm:px-10 sm:pt-8">
          <button
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-[var(--accent)] hover:text-black"
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="mt-10 max-w-4xl sm:mt-16">
            <span className="inline-block rounded-md bg-black/60 px-2.5 py-1 text-[11px] font-bold tracking-widest text-[var(--accent)] uppercase backdrop-blur">
              {KIND_LABEL[item.kind]}
            </span>
            <h1 className="mt-3 font-display text-4xl leading-[1.05] font-bold text-balance drop-shadow-xl sm:text-6xl">
              {item.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-white/75">
              {item.rating !== undefined && (
                <span className="inline-flex items-center gap-1.5 font-bold text-white">
                  <Star size={17} className="text-[var(--accent)]" fill="currentColor" strokeWidth={0} />
                  {item.rating.toFixed(1)}
                </span>
              )}
              {item.year && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={15} /> {item.year}
                </span>
              )}
              {item.runtime && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} /> {item.runtime}
                </span>
              )}
              {item.status && <span>{item.status}</span>}
              {item.price && <span>{item.price} on iTunes</span>}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {item.genres.map((g, i) => (
                <span
                  key={g}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${
                    i === 0 ? 'bg-[var(--accent)] text-black' : 'bg-white/[0.14] text-white backdrop-blur'
                  }`}
                >
                  {g}
                </span>
              ))}
              {redChip && !item.genres.includes(redChip) && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-black">
                  <Tv size={14} /> {redChip}
                </span>
              )}
            </div>

            <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-white/85 sm:text-base">
              {item.overview || 'No synopsis available for this title yet.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onPlay(item)}
                className="inline-flex items-center gap-2.5 rounded-xl bg-[var(--accent)] px-8 py-3.5 text-base font-bold text-black shadow-[0_16px_40px_-12px_rgba(var(--accent-rgb),0.75)] transition hover:brightness-110 active:scale-95"
              >
                <Play size={19} fill="currentColor" strokeWidth={0} />
                Play
              </button>
              <button
                onClick={() => onTrailer(item)}
                className="inline-flex items-center gap-2.5 rounded-xl bg-white/[0.16] px-6 py-3.5 text-base font-bold backdrop-blur transition hover:bg-white/25 active:scale-95"
              >
                <Clapperboard size={18} /> Trailer
              </button>
              <button
                onClick={() => onToggleList(item)}
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-xl border-2 transition active:scale-90 ${
                  inList
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-black'
                    : 'border-white/50 bg-black/30 text-white backdrop-blur hover:border-white'
                }`}
                aria-label={inList ? 'Remove from My List' : 'Add to My List'}
              >
                {inList ? <BookmarkCheck size={21} /> : <Plus size={22} />}
              </button>
              {item.externalUrl && (
                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-black/30 px-5 py-3.5 text-sm font-bold backdrop-blur transition hover:border-white active:scale-95"
                >
                  Official page
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* below the fold */}
      <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-10 sm:px-6">
        {cast.length > 0 && (
          <section>
            <h2 className="mb-5 font-display text-xl font-bold tracking-tight sm:text-2xl">Cast</h2>
            <div className="no-scrollbar flex gap-5 overflow-x-auto pb-2">
              {cast.map((c) => (
                <div key={c.name} className="w-[92px] shrink-0 text-center">
                  {c.image ? (
                    <img src={c.image} alt={c.name} loading="lazy" className="h-[92px] w-[92px] rounded-full object-cover" />
                  ) : (
                    <span className="flex h-[92px] w-[92px] items-center justify-center rounded-full bg-[var(--accent-soft)] font-display text-xl font-bold text-[var(--accent)]">
                      {c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                    </span>
                  )}
                  <p className="mt-2 truncate text-sm font-semibold" title={c.name}>{c.name}</p>
                  {c.character && <p className="truncate text-xs text-white/40" title={c.character}>{c.character}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {recommendations.length > 0 && (
          <MediaRow
            title={`More Like ${item.title}`}
            items={recommendations}
            onSelect={onSelectItem}
            onPlay={onPlay}
            myListUids={myListUids}
            onToggleList={onToggleList}
            progressMap={progressMap}
          />
        )}

        <p className="flex items-center gap-2 pb-4 text-xs text-white/35">
          <Bookmark size={13} /> {KIND_LABEL[item.kind]} · Data via {item.source === 'tvmaze' ? 'TVMaze' : item.source === 'anilist' ? 'AniList' : item.source === 'itunes' ? 'iTunes' : 'Archive.org'}
        </p>
      </div>
    </motion.div>
  )
}
