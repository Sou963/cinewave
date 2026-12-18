import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { MediaItem } from '../lib/media'
import MediaCard from './MediaCard'

interface MediaRowProps {
  title: string
  subtitle?: string
  items: MediaItem[]
  onSelect: (item: MediaItem) => void
  onPlay: (item: MediaItem) => void
  myListUids: Set<string>
  onToggleList: (item: MediaItem) => void
  progressMap: Map<string, number>
}

export default function MediaRow({
  title,
  subtitle,
  items,
  onSelect,
  onPlay,
  myListUids,
  onToggleList,
  progressMap,
}: MediaRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)

  if (items.length === 0) return null

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: 'smooth' })
  }

  return (
    <section className="group/row relative">
      <div className="mb-3 flex items-end justify-between gap-4 px-1">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-white/45">{subtitle}</p>}
        </div>
        <div className="hidden gap-1.5 md:flex">
          <button
            onClick={() => scrollBy(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => scrollBy(1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto scroll-smooth px-1 pt-1 pb-2"
      >
        {items.map((item) => (
          <MediaCard
            key={item.uid}
            item={item}
            onSelect={onSelect}
            onPlay={onPlay}
            inList={myListUids.has(item.uid)}
            onToggleList={onToggleList}
            progress={progressMap.get(item.uid)}
          />
        ))}
      </div>
    </section>
  )
}
