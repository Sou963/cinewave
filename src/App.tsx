import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clapperboard,
  Clock3,
  Dices,
  ExternalLink,
  Gamepad2,
  History,
  Home,
  Info,
  Keyboard,
  Loader2,
  Palette,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Tv,
  X,
} from 'lucide-react'
import {
  fetchClassics,
  fetchMoviesByGenre,
  fetchSeriesCatalog,
  fetchTopMovies,
  fetchTrendingAnime,
  searchAnime,
  searchSeries,
  KIND_LABEL,
  trailerSearchUrl,
  type MediaItem,
} from './lib/media'
import MediaCard from './components/MediaCard'
import MediaRow from './components/MediaRow'
import DetailPage from './components/DetailPage'
import GuessGame from './components/GuessGame'
import PlayerModal from './components/PlayerModal'
import { BackToTop, CommandPalette, CursorGlow, showToast, Toasts } from './components/Enhancements'

type View = 'home' | 'movies' | 'series' | 'anime' | 'arcade' | 'mylist' | 'settings' | 'detail'

const MOBILE_NAV: { view: View; label: string; icon: typeof Home }[] = [
  { view: 'home', label: 'Home', icon: Home },
  { view: 'movies', label: 'Movies', icon: Clapperboard },
  { view: 'series', label: 'TV Shows', icon: Tv },
  { view: 'anime', label: 'Anime', icon: Sparkles },
  { view: 'arcade', label: 'Arcade', icon: Gamepad2 },
  { view: 'mylist', label: 'My List', icon: Bookmark },
  { view: 'settings', label: 'Settings', icon: Settings },
]

const ACCENTS = [
  { name: 'Red', hex: '#E82127' },
  { name: 'Lime', hex: '#C8F135' },
  { name: 'Cyan', hex: '#22D3EE' },
  { name: 'Coral', hex: '#FF6B4A' },
  { name: 'Pink', hex: '#FF5CA8' },
  { name: 'Violet', hex: '#A78BFA' },
]

interface HistoryEntry {
  item: MediaItem
  progress: number
  at: number
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function hexToRgbString(hex: string): string {
  const h = hex.replace('#', '')
  return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`
}

function interleave(...lists: MediaItem[][]): MediaItem[] {
  const out: MediaItem[] = []
  const max = Math.max(...lists.map((l) => l.length))
  for (let i = 0; i < max; i++) {
    for (const list of lists) {
      if (list[i]) out.push(list[i])
    }
  }
  return out
}

/* ---------------- shared bits ---------------- */

function SkeletonGrid({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="aspect-[2/3] w-full animate-pulse rounded-2xl bg-white/[0.06]" />
          <div className="mt-2.5 h-3.5 w-4/5 animate-pulse rounded bg-white/[0.07]" />
          <div className="mt-1.5 h-3 w-3/5 animate-pulse rounded bg-white/[0.05]" />
        </div>
      ))}
    </div>
  )
}

interface GridProps {
  items: MediaItem[]
  // shared handler props (items passed separately per section)
  onSelect: (i: MediaItem) => void
  onPlay: (i: MediaItem) => void
  myListUids: Set<string>
  onToggleList: (i: MediaItem) => void
  progressMap: Map<string, number>
}

function FilteredGrid({ items, onSelect, onPlay, myListUids, onToggleList, progressMap }: GridProps) {
  const [genre, setGenre] = useState('All')
  const genres = useMemo(() => {
    const counts = new Map<string, number>()
    items.forEach((i) => i.genres[0] && counts.set(i.genres[0], (counts.get(i.genres[0]) ?? 0) + 1))
    return ['All', ...[...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g]) => g)]
  }, [items])
  const filtered = genre === 'All' ? items : items.filter((i) => i.genres.includes(genre))

  return (
    <div>
      {genres.length > 2 && (
        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
          {genres.map((g) => (
            <button
              key={g}
              onClick={() => setGenre(g)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${
                genre === g ? 'bg-[var(--accent)] text-black' : 'bg-white/[0.05] text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      )}
      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center text-sm text-white/45">
          Nothing in this genre yet.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((item) => (
            <MediaCard
              key={item.uid}
              item={item}
              fixedWidth={false}
              onSelect={onSelect}
              onPlay={onPlay}
              inList={myListUids.has(item.uid)}
              onToggleList={onToggleList}
              progress={progressMap.get(item.uid)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function SectionTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {sub && <p className="mt-1.5 text-sm text-white/50">{sub}</p>}
    </div>
  )
}

/* ---------------- app ---------------- */

export default function App() {
  const [accent, setAccent] = useState<string>(() => {
    const saved = loadJson<string>('cinewave-accent', '')
    return ACCENTS.some((a) => a.hex === saved) ? saved : ACCENTS[0].hex
  })
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [view, setView] = useState<View>('home')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchSeriesResults, setSearchSeriesResults] = useState<MediaItem[]>([])
  const [searchAnimeResults, setSearchAnimeResults] = useState<MediaItem[]>([])
  const [searchKind, setSearchKind] = useState<string>('All')

  const [series, setSeries] = useState<MediaItem[]>([])
  const [anime, setAnime] = useState<MediaItem[]>([])
  const [movies, setMovies] = useState<MediaItem[]>([])
  const [topMovies, setTopMovies] = useState<MediaItem[]>([])
  const [classics, setClassics] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const [detailItem, setDetailItem] = useState<MediaItem | null>(null)
  const [prevView, setPrevView] = useState<View>('home')
  const [seriesNetwork, setSeriesNetwork] = useState<string | null>(null)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [playing, setPlaying] = useState<MediaItem | null>(null)
  const [myList, setMyList] = useState<MediaItem[]>(() => loadJson('novaplay-mylist', []))
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadJson('novaplay-history', []))
  const [heroIdx, setHeroIdx] = useState(0)
  const [confirmClear, setConfirmClear] = useState<'list' | 'history' | null>(null)

  const searchInputRef = useRef<HTMLInputElement>(null)

  const myListUids = useMemo(() => new Set(myList.map((i) => i.uid)), [myList])
  const progressMap = useMemo(() => {
    const m = new Map<string, number>()
    history.forEach((h) => m.set(h.item.uid, h.progress))
    return m
  }, [history])

  /* accent persistence */
  useEffect(() => {
    try {
      localStorage.setItem('cinewave-accent', accent)
    } catch {
      /* ignore */
    }
  }, [accent])

  /* library persistence */
  useEffect(() => {
    localStorage.setItem('novaplay-mylist', JSON.stringify(myList))
  }, [myList])
  useEffect(() => {
    localStorage.setItem('novaplay-history', JSON.stringify(history))
  }, [history])

  /* catalogue loading */
  const loadAll = async () => {
    setLoading(true)
    setLoadError(false)
    const [s, a, t, m, c] = await Promise.allSettled([
      fetchSeriesCatalog(),
      fetchTrendingAnime(),
      fetchTopMovies(30),
      fetchMoviesByGenre(),
      fetchClassics(),
    ])
    let okCount = 0
    if (s.status === 'fulfilled') { setSeries(s.value); okCount++ }
    if (a.status === 'fulfilled') { setAnime(a.value); okCount++ }
    if (t.status === 'fulfilled') { setTopMovies(t.value); okCount++ }
    if (m.status === 'fulfilled') { setMovies(m.value); okCount++ }
    if (c.status === 'fulfilled') { setClassics(c.value); okCount++ }
    if (okCount === 0) setLoadError(true)
    setLoading(false)
  }

  useEffect(() => {
    void loadAll()
  }, [])

  /* hero rotation */
  const heroCandidates = useMemo(
    () =>
      interleave(
        anime.filter((i) => i.backdrop).slice(0, 3),
        topMovies.slice(0, 3),
        series.slice(0, 3),
      ).slice(0, 6),
    [anime, topMovies, series],
  )
  const hero = heroCandidates[heroIdx % Math.max(heroCandidates.length, 1)]

  useEffect(() => {
    if (heroCandidates.length < 2 || view !== 'home' || query.trim().length >= 2 || playing || detailItem) return
    const id = window.setInterval(() => setHeroIdx((i) => i + 1), 7000)
    return () => window.clearInterval(id)
  }, [heroCandidates.length, view, query, playing, detailItem, heroIdx])

  /* keyboard: Ctrl+K palette, "/" focuses search */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
        return
      }
      const target = e.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      if (e.key === '/' && !typing) {
        e.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* live search (debounced, series + anime remote; movies/classics local) */
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setSearchSeriesResults([])
      setSearchAnimeResults([])
      setSearching(false)
      return
    }
    setSearching(true)
    const id = window.setTimeout(async () => {
      const [s, a] = await Promise.allSettled([searchSeries(q), searchAnime(q)])
      setSearchSeriesResults(s.status === 'fulfilled' ? s.value : [])
      setSearchAnimeResults(a.status === 'fulfilled' ? a.value : [])
      setSearching(false)
    }, 450)
    return () => window.clearTimeout(id)
  }, [query])

  const inSearch = query.trim().length >= 2
  const localMovieResults = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return [] as MediaItem[]
    const pool = [...movies, ...topMovies, ...classics]
    const seen = new Set<string>()
    return pool.filter((i) => {
      if (!i.title.toLowerCase().includes(q) || seen.has(i.uid)) return false
      seen.add(i.uid)
      return true
    })
  }, [query, movies, topMovies, classics])

  const searchResults = useMemo(() => {
    const all = [...localMovieResults, ...searchSeriesResults, ...searchAnimeResults]
    return searchKind === 'All' ? all : all.filter((i) => i.kind === searchKind)
  }, [localMovieResults, searchSeriesResults, searchAnimeResults, searchKind])

  /* actions */
  const navigate = (v: View) => {
    setView(v)
    if (v !== 'series') setSeriesNetwork(null)
    setQuery('')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  const toggleList = (item: MediaItem) => {
    setMyList((prev) => {
      if (prev.some((i) => i.uid === item.uid)) {
        showToast(`Removed “${item.title}” from My List`)
        return prev.filter((i) => i.uid !== item.uid)
      }
      showToast(`Added “${item.title}” to My List`)
      return [item, ...prev]
    })
  }

  const recordProgress = (item: MediaItem, percent: number) => {
    setHistory((prev) => {
      const existing = prev.find((h) => h.item.uid === item.uid)
      if (percent >= 100 && existing && existing.progress < 100) {
        showToast(`Finished “${item.title}”`)
      }
      const rest = prev.filter((h) => h.item.uid !== item.uid)
      return [{ item, progress: percent, at: Date.now() }, ...rest].slice(0, 40)
    })
  }

  const startPlay = (item: MediaItem) => {
    setPlaying(item)
    setHistory((prev) => {
      const existing = prev.find((h) => h.item.uid === item.uid)
      const rest = prev.filter((h) => h.item.uid !== item.uid)
      return [{ item, progress: existing?.progress ?? 0, at: Date.now() }, ...rest].slice(0, 40)
    })
  }

  const openDetail = (item: MediaItem) => {
    if (view !== 'detail') setPrevView(view)
    setDetailItem(item)
    setView('detail')
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }

  const handleTrailer = (item: MediaItem) => {
    if (item.trailerYoutubeId || item.streamUrl) {
      startPlay(item)
    } else {
      window.open(trailerSearchUrl(item), '_blank', 'noopener,noreferrer')
    }
  }

  const continueWatching = useMemo(() => history.filter((h) => h.progress > 0).map((h) => h.item), [history])

  const trendingMix = useMemo(
    () => interleave(topMovies.slice(0, 6), anime.slice(0, 6), series.slice(0, 6)).slice(0, 18),
    [topMovies, anime, series],
  )

  const recommendations = useMemo(() => {
    if (!detailItem) return [] as MediaItem[]
    const pool = new Map<string, MediaItem>()
    for (const i of [...movies, ...topMovies, ...series, ...anime, ...classics]) {
      if (i.uid !== detailItem.uid && !pool.has(i.uid)) pool.set(i.uid, i)
    }
    return [...pool.values()]
      .map((i) => ({
        item: i,
        score:
          i.genres.filter((g) => detailItem.genres.includes(g)).length * 2 +
          (i.kind === detailItem.kind ? 1 : 0) +
          (i.rating ?? 0) / 10,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 14)
      .map((x) => x.item)
  }, [detailItem, movies, topMovies, series, anime, classics])

  const networks = useMemo(() => {
    const map = new Map<string, { name: string; count: number; poster?: string }>()
    series.forEach((s) => {
      if (!s.network) return
      const e = map.get(s.network) ?? { name: s.network, count: 0, poster: s.poster }
      e.count++
      map.set(s.network, e)
    })
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 10)
  }, [series])

  const arcadePool = useMemo(() => {
    const map = new Map<string, MediaItem>()
    for (const i of [...anime, ...series, ...topMovies, ...movies, ...classics]) {
      if (i.poster && !map.has(i.uid)) map.set(i.uid, i)
    }
    return [...map.values()]
  }, [anime, series, topMovies, movies, classics])

  const surpriseMe = () => {
    const playable = arcadePool.filter((i) => i.streamUrl || i.trailerYoutubeId)
    const pool = playable.length ? playable : arcadePool
    if (!pool.length) return
    const pickItem = pool[Math.floor(Math.random() * pool.length)]
    showToast(`Tonight's pick: ${pickItem.title}`)
    openDetail(pickItem)
  }

  const gridProps: Omit<GridProps, 'items'> = {
    onSelect: openDetail,
    onPlay: startPlay,
    myListUids,
    onToggleList: toggleList,
    progressMap,
  }

  const accentVars = {
    '--accent': accent,
    '--accent-rgb': hexToRgbString(accent),
    '--accent-soft': `rgba(${hexToRgbString(accent)}, 0.12)`,
  } as CSSProperties

  return (
    <div style={accentVars} className="min-h-screen bg-[#060608] font-sans text-[#f5f5f2] antialiased">
      <CursorGlow />
      <Toasts />
      <BackToTop />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        accents={ACCENTS}
        onAccent={(hex) => {
          setAccent(hex)
          showToast(`Accent set to ${ACCENTS.find((a) => a.hex === hex)?.name ?? hex}`)
        }}
        onNavigate={(v) => navigate(v as View)}
      />

      <div>
        {/* ---------- header (CineWave top nav) ---------- */}
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#060608]/85 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <button onClick={() => navigate('home')} className="flex shrink-0 items-center gap-2.5" aria-label="CineWave home">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] font-display text-xl font-black text-white shadow-[0_10px_28px_-8px_rgba(var(--accent-rgb),0.8)]">
                C
              </span>
              <span className="hidden font-display text-xl font-bold tracking-tight sm:block">
                Cine<span className="text-[var(--accent)]">Wave</span>
              </span>
            </button>

            <nav className="ml-4 hidden items-center gap-7 md:flex" aria-label="Primary">
              {[
                { v: 'movies' as View, label: 'Movies' },
                { v: 'series' as View, label: 'TV Shows' },
                { v: 'anime' as View, label: 'Anime' },
                { v: 'arcade' as View, label: 'Arcade' },
                { v: 'mylist' as View, label: 'My List' },
              ].map(({ v, label }) => (
                <button
                  key={v}
                  onClick={() => navigate(v)}
                  className={`relative py-1 text-[15px] font-medium transition ${
                    view === v && !inSearch ? 'text-white' : 'text-white/60 hover:text-white'
                  }`}
                >
                  {label}
                  {view === v && !inSearch && (
                    <span className="absolute right-0 -bottom-0.5 left-0 h-0.5 rounded-full bg-[var(--accent)]" />
                  )}
                </button>
              ))}
            </nav>

            {/* search (desktop, expands on focus) */}
            <div className="relative ml-auto hidden w-44 shrink-0 transition-all duration-300 focus-within:w-72 md:block">
              <Search size={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-white/40" />
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSearchKind('All')
                }}
                placeholder="Search movies, series, anime…"
                className="w-full rounded-full border border-white/12 bg-white/[0.045] py-2.5 pr-16 pl-11 text-sm outline-none placeholder:text-white/35 focus:border-[var(--accent)]"
                aria-label="Search CineWave"
              />
              {query ? (
                <button
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-3 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white/60 transition hover:text-white"
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              ) : (
                <kbd className="absolute top-1/2 right-4 hidden -translate-y-1/2 rounded-md border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-bold text-white/50 sm:block">
                  /
                </kbd>
              )}
            </div>

            <button
              onClick={() => setMobileSearchOpen((o) => !o)}
              className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/75 transition hover:bg-white/[0.07] hover:text-white md:hidden"
              aria-label="Toggle search"
            >
              <Search size={20} />
            </button>
            <button
              onClick={() => navigate('settings')}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-white/[0.07] ${
                view === 'settings' ? 'text-[var(--accent)]' : 'text-white/75 hover:text-white'
              }`}
              aria-label="Settings"
            >
              <Settings size={21} />
            </button>
          </div>

          {/* mobile search row */}
          {mobileSearchOpen && (
            <div className="relative px-4 pb-3 md:hidden">
              <Search size={16} className="pointer-events-none absolute top-1/2 left-8 -translate-y-[calc(50%+6px)] text-white/40" />
              <input
                autoFocus
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSearchKind('All')
                }}
                placeholder="Search movies, TV shows, anime…"
                className="w-full rounded-full border border-white/12 bg-white/[0.045] py-2.5 pr-10 pl-10 text-sm outline-none placeholder:text-white/35 focus:border-[var(--accent)]"
                aria-label="Search CineWave"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-7 flex h-6 w-6 -translate-y-[calc(50%+6px)] items-center justify-center rounded-full bg-white/10 text-white/60"
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          {/* mobile nav */}
          <nav className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 md:hidden" aria-label="Primary mobile">
            {MOBILE_NAV.map(({ view: v, label, icon: Icon }) => (
              <button
                key={v}
                onClick={() => navigate(v)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                  view === v && !inSearch ? 'bg-[var(--accent)] text-black' : 'bg-white/[0.05] text-white/60'
                }`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 pt-6 pb-16 sm:px-6">
          {!inSearch && view === 'detail' && detailItem ? (
            <DetailPage
              item={detailItem}
              onBack={() => {
                setView(prevView)
                window.scrollTo({ top: 0 })
              }}
              onPlay={startPlay}
              onTrailer={handleTrailer}
              inList={myListUids.has(detailItem.uid)}
              onToggleList={toggleList}
              recommendations={recommendations}
              onSelectItem={openDetail}
              myListUids={myListUids}
              progressMap={progressMap}
            />
          ) : inSearch ? (
            /* ---------- search results ---------- */
            <section>
              <SectionTitle
                title={`Results for “${query.trim()}”`}
                sub={searching ? 'Searching live catalogues…' : `${searchResults.length} title${searchResults.length === 1 ? '' : 's'} found`}
              />
              <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
                {['All', 'movie', 'series', 'anime', 'classic'].map((k) => {
                  const count = k === 'All' ? searchResults.length : searchResults.filter((i) => i.kind === k).length
                  return (
                    <button
                      key={k}
                      onClick={() => setSearchKind(k)}
                      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition ${
                        searchKind === k ? 'bg-[var(--accent)] text-black' : 'bg-white/[0.05] text-white/60 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {k === 'All' ? 'All' : `${KIND_LABEL[k as keyof typeof KIND_LABEL]}s`} ({count})
                    </button>
                  )
                })}
              </div>
              {searching && searchResults.length === 0 ? (
                <div className="flex items-center justify-center gap-3 py-20 text-white/50">
                  <Loader2 size={22} className="animate-spin text-[var(--accent)]" /> Searching TVMaze, AniList & chart movies…
                </div>
              ) : searchResults.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 px-6 py-14 text-center">
                  <Search size={36} className="mx-auto text-white/25" />
                  <h2 className="mt-4 font-display text-xl font-bold">No matches for “{query.trim()}”</h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-white/45">
                    Try a different spelling, or one of these popular searches:
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {['Breaking Bad', 'Naruto', 'Batman', 'Wednesday', 'Dune', 'Friends'].map((term) => (
                      <button
                        key={term}
                        onClick={() => setQuery(term)}
                        className="rounded-full bg-white/[0.06] px-3.5 py-1.5 text-sm font-semibold transition hover:bg-[var(--accent)] hover:text-black"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {searchResults.map((item) => (
                    <MediaCard key={item.uid} item={item} fixedWidth={false} onSelect={openDetail} onPlay={startPlay} inList={myListUids.has(item.uid)} onToggleList={toggleList} progress={progressMap.get(item.uid)} />
                  ))}
                </div>
              )}
            </section>
          ) : view === 'home' ? (
            /* ---------- home ---------- */
            <div className="space-y-12">
              {loading ? (
                <>
                  <div className="-mx-4 -mt-6 h-[78vh] min-h-[500px] animate-pulse bg-white/[0.05] sm:-mx-6" />
                  <SkeletonGrid />
                </>
              ) : loadError ? (
                <div className="rounded-3xl border border-dashed border-white/15 px-6 py-20 text-center">
                  <h2 className="font-display text-2xl font-bold">Couldn&apos;t load the catalogue</h2>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-white/50">
                    The free APIs (TVMaze, AniList, iTunes, Archive.org) didn&apos;t respond. Check your connection and retry.
                  </p>
                  <button
                    onClick={() => void loadAll()}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-black transition hover:brightness-110 active:scale-95"
                  >
                    <RotateCcw size={16} /> Retry
                  </button>
                </div>
              ) : (
                <>
                  {hero && (
                    <section className="relative -mx-4 -mt-6 h-[78vh] min-h-[500px] overflow-hidden sm:-mx-6" aria-label="Featured">
                      <AnimatePresence mode="popLayout">
                        <motion.img
                          key={hero.uid}
                          src={hero.backdrop || hero.poster}
                          alt=""
                          initial={{ opacity: 0, scale: 1.06 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                          className="absolute inset-0 h-full w-full object-cover object-top"
                        />
                      </AnimatePresence>
                      <div className="absolute inset-0 bg-black/45" />
                      <div className="relative flex h-full max-w-3xl flex-col justify-end p-6 pb-14 sm:p-10 sm:pb-16">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold tracking-widest text-black uppercase">
                            {KIND_LABEL[hero.kind]} · Featured
                          </span>
                          {hero.rating !== undefined && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs font-bold text-[var(--accent)] backdrop-blur">
                              <Star size={12} fill="currentColor" strokeWidth={0} /> {hero.rating.toFixed(1)}
                            </span>
                          )}
                          {hero.year && <span className="text-sm text-white/70">{hero.year}</span>}
                          {hero.genres.slice(0, 2).map((g) => (
                            <span key={g} className="rounded-md bg-black/60 px-2 py-1 text-xs font-semibold text-white/80 backdrop-blur">{g}</span>
                          ))}
                        </div>
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={hero.uid}
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.4 }}
                          >
                            <h1 className="font-display text-4xl leading-[1.05] font-bold text-balance drop-shadow-xl sm:text-6xl">{hero.title}</h1>
                            <p className="mt-3 line-clamp-3 max-w-xl text-[15px] leading-relaxed text-white/80">{hero.overview}</p>
                          </motion.div>
                        </AnimatePresence>
                        <div className="mt-6 flex flex-wrap items-center gap-2.5">
                          <button
                            onClick={() => startPlay(hero)}
                            className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-black shadow-[0_16px_40px_-12px_rgba(var(--accent-rgb),0.7)] transition hover:brightness-110 active:scale-95"
                          >
                            <Play size={17} fill="currentColor" strokeWidth={0} />
                            {hero.streamUrl ? 'Play film' : 'Watch trailer'}
                          </button>
                          <button
                            onClick={() => openDetail(hero)}
                            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.08] px-5 py-3 text-sm font-bold backdrop-blur transition hover:bg-white/15 active:scale-95"
                          >
                            <Info size={16} /> Details
                          </button>
                          <button
                            onClick={surpriseMe}
                            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.08] px-5 py-3 text-sm font-bold backdrop-blur transition hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-95"
                          >
                            <Dices size={16} /> Surprise me
                          </button>
                          <button
                            onClick={() => toggleList(hero)}
                            className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur transition active:scale-90 ${
                              myListUids.has(hero.uid)
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-black'
                                : 'border-white/25 bg-white/[0.08] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                            }`}
                            aria-label={myListUids.has(hero.uid) ? 'Remove from My List' : 'Add to My List'}
                          >
                            {myListUids.has(hero.uid) ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                          </button>
                        </div>
                      </div>

                      {heroCandidates.length > 1 && (
                        <div className="absolute right-6 bottom-6 flex gap-1.5">
                          {heroCandidates.map((c, i) => (
                            <button
                              key={c.uid}
                              onClick={() => setHeroIdx(i)}
                              aria-label={`Feature ${c.title}`}
                              className={`h-1.5 rounded-full transition-all duration-500 ${i === heroIdx % heroCandidates.length ? 'w-8 bg-[var(--accent)]' : 'w-3 bg-white/35 hover:bg-white/70'}`}
                            />
                          ))}
                        </div>
                      )}
                    </section>
                  )}

                  <MediaRow title="Continue Watching" subtitle="Pick up right where you left off" items={continueWatching} onSelect={openDetail} onPlay={startPlay} myListUids={myListUids} onToggleList={toggleList} progressMap={progressMap} />
                  <MediaRow title="Trending Now" subtitle="Movies, series & anime heating up today" items={trendingMix} onSelect={openDetail} onPlay={startPlay} myListUids={myListUids} onToggleList={toggleList} progressMap={progressMap} />
                  {networks.length > 0 && (
                    <section>
                      <div className="mb-3 px-1">
                        <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">Popular Networks</h2>
                        <p className="mt-0.5 text-sm text-white/45">Tap a channel to browse its series in our catalogue</p>
                      </div>
                      <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pt-1 pb-2">
                        {networks.map((n) => (
                          <button
                            key={n.name}
                            onClick={() => {
                              setSeriesNetwork(n.name)
                              navigate('series')
                            }}
                            className="group relative h-[128px] w-[232px] shrink-0 overflow-hidden rounded-2xl border border-white/10 transition hover:border-[var(--accent)]"
                          >
                            {n.poster && (
                              <img src={n.poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                            )}
                            <span className="absolute inset-0 bg-black/60" />
                            <span className="relative flex h-full flex-col items-center justify-center px-4 text-center">
                              <span className="font-display text-2xl font-bold drop-shadow">{n.name}</span>
                              <span className="mt-1 text-xs font-semibold text-white/70">{n.count} show{n.count === 1 ? '' : 's'} in catalogue</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                  <MediaRow title="Trending Anime" subtitle="From AniList — with official trailers" items={anime.slice(0, 14)} onSelect={openDetail} onPlay={startPlay} myListUids={myListUids} onToggleList={toggleList} progressMap={progressMap} />
                  <MediaRow title="Popular Series" subtitle="Binge-worthy TV, rated by fans" items={series.slice(0, 14)} onSelect={openDetail} onPlay={startPlay} myListUids={myListUids} onToggleList={toggleList} progressMap={progressMap} />
                  <MediaRow title="Top Movies" subtitle="This week's iTunes movie charts" items={topMovies.slice(0, 14)} onSelect={openDetail} onPlay={startPlay} myListUids={myListUids} onToggleList={toggleList} progressMap={progressMap} />
                  <MediaRow title="Playable Classics" subtitle="Full public-domain films — press play, watch the whole movie" items={classics} onSelect={openDetail} onPlay={startPlay} myListUids={myListUids} onToggleList={toggleList} progressMap={progressMap} />
                </>
              )}
            </div>
          ) : view === 'movies' ? (
            <section>
              <SectionTitle title="Movies" sub="iTunes genre charts + full public-domain classics you can stream right here." />
              {loading ? <SkeletonGrid /> : (
                <>
                  <FilteredGrid items={movies.length ? movies : topMovies} {...gridProps} />
                  {classics.length > 0 && (
                    <div className="mt-14">
                      <SectionTitle title="Playable Classics" sub="Legal full-length films from Archive.org — these actually play in the app." />
                      <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                        {classics.map((item) => (
                          <MediaCard key={item.uid} item={item} fixedWidth={false} onSelect={openDetail} onPlay={startPlay} inList={myListUids.has(item.uid)} onToggleList={toggleList} progress={progressMap.get(item.uid)} />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          ) : view === 'series' ? (
            <section>
              <SectionTitle title="TV Shows" sub="Live catalogue from TVMaze — search any show with the box above." />
              {seriesNetwork && (
                <div className="mb-5">
                  <button
                    onClick={() => setSeriesNetwork(null)}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-4 py-2 text-sm font-bold text-[var(--accent)] transition hover:brightness-125"
                    aria-label="Clear network filter"
                  >
                    Network: {seriesNetwork} <X size={14} />
                  </button>
                </div>
              )}
              {loading ? <SkeletonGrid /> : <FilteredGrid items={seriesNetwork ? series.filter((s) => s.network === seriesNetwork) : series} {...gridProps} />}
            </section>
          ) : view === 'anime' ? (
            <section>
              <SectionTitle title="Anime" sub="Trending now on AniList, most with official YouTube trailers built in." />
              {loading ? <SkeletonGrid /> : <FilteredGrid items={anime} {...gridProps} />}
            </section>
          ) : view === 'mylist' ? (
            <section>
              <SectionTitle title="My Library" sub="Everything you saved and watched lives here, on this device only." />
              {continueWatching.length > 0 && (
                <div className="mb-12">
                  <h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold">
                    <Clock3 size={20} className="text-[var(--accent)]" /> Continue Watching
                  </h2>
                  <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {continueWatching.map((item) => (
                      <MediaCard key={item.uid} item={item} fixedWidth={false} onSelect={openDetail} onPlay={startPlay} inList={myListUids.has(item.uid)} onToggleList={toggleList} progress={progressMap.get(item.uid)} />
                    ))}
                  </div>
                </div>
              )}
              <h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold">
                <Bookmark size={20} className="text-[var(--accent)]" /> My List ({myList.length})
              </h2>
              {myList.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
                  <Bookmark size={38} className="mx-auto text-white/25" />
                  <h3 className="mt-4 font-display text-xl font-bold">Your list is empty</h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-white/45">
                    Tap the bookmark on any poster and it will be saved here for later.
                  </p>
                  <button
                    onClick={() => navigate('home')}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-black transition hover:brightness-110 active:scale-95"
                  >
                    <Sparkles size={16} /> Discover something to save
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {myList.map((item) => (
                    <MediaCard key={item.uid} item={item} fixedWidth={false} onSelect={openDetail} onPlay={startPlay} inList onToggleList={toggleList} progress={progressMap.get(item.uid)} />
                  ))}
                </div>
              )}

              {history.length > 0 && (
                <div className="mt-14">
                  <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold">
                    <History size={20} className="text-[var(--accent)]" /> Watch History
                  </h2>
                  <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
                    {history.slice(0, 12).map((h) => (
                      <li key={h.item.uid} className="flex items-center gap-3 px-4 py-3">
                        {h.item.poster && <img src={h.item.poster} alt="" className="h-14 w-10 rounded-md object-cover" loading="lazy" />}
                        <button onClick={() => openDetail(h.item)} className="min-w-0 flex-1 text-left">
                          <span className="block truncate text-sm font-semibold hover:text-[var(--accent)]">{h.item.title}</span>
                          <span className="block text-xs text-white/40">
                            {KIND_LABEL[h.item.kind]} · {h.progress > 0 ? `${h.progress}% watched` : 'Started'} · {new Date(h.at).toLocaleDateString()}
                          </span>
                        </button>
                        <button
                          onClick={() => {
                            setHistory((prev) => prev.filter((x) => x.item.uid !== h.item.uid))
                            showToast(`Removed “${h.item.title}” from history`)
                          }}
                          className="rounded-lg p-2 text-white/35 transition hover:bg-white/[0.06] hover:text-red-400"
                          aria-label={`Remove ${h.item.title} from history`}
                        >
                          <X size={16} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          ) : view === 'arcade' ? (
            /* ---------- arcade: guess the poster ---------- */
            <GuessGame items={arcadePool} onPlay={startPlay} onSelect={openDetail} />
          ) : (
            /* ---------- settings ---------- */
            <section className="max-w-3xl">
              <SectionTitle title="Settings" sub="Customise CineWave and manage your local data." />

              <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  <Palette size={19} className="text-[var(--accent)]" /> Accent colour
                </h2>
                <p className="mt-1 text-sm text-white/45">The whole interface re-themes instantly and remembers your choice.</p>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.name}
                      onClick={() => setAccent(a.hex)}
                      className={`rounded-2xl border p-3 text-left transition ${
                        accent === a.hex ? 'border-white/70 bg-white/[0.07]' : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                      }`}
                    >
                      <span className="flex h-9 w-full items-center justify-center rounded-xl text-black" style={{ backgroundColor: a.hex }}>
                        {accent === a.hex && <Check size={17} strokeWidth={3} />}
                      </span>
                      <span className="mt-2 block text-sm font-bold">{a.name}</span>
                      <span className="block font-mono text-[11px] text-white/40">{a.hex}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  <Keyboard size={19} className="text-[var(--accent)]" /> Keyboard shortcuts
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm text-white/60">
                  <li className="flex items-center justify-between"><span>Command palette — jump anywhere, switch themes</span><kbd className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 text-xs font-bold text-white/80">Ctrl K</kbd></li>
                  <li className="flex items-center justify-between"><span>Focus search</span><kbd className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 text-xs font-bold text-white/80">/</kbd></li>
                  <li className="flex items-center justify-between"><span>Close player / details</span><kbd className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 text-xs font-bold text-white/80">Esc</kbd></li>
                </ul>
              </div>

              <div className="mt-4 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  <Trash2 size={19} className="text-[var(--accent)]" /> Your data
                </h2>
                <p className="mt-1 text-sm text-white/45">
                  Stored only in this browser: {myList.length} saved title{myList.length === 1 ? '' : 's'} · {history.length} history entr{history.length === 1 ? 'y' : 'ies'}. Nothing is uploaded anywhere.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => {
                      if (confirmClear === 'list') {
                        setMyList([]); setConfirmClear(null); showToast('My List cleared')
                      } else setConfirmClear('list')
                    }}
                    className={`rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-95 ${
                      confirmClear === 'list' ? 'bg-red-500 text-white' : 'border border-white/18 bg-white/[0.05] hover:border-red-400/50 hover:text-red-300'
                    }`}
                  >
                    {confirmClear === 'list' ? 'Click again to clear My List' : 'Clear My List'}
                  </button>
                  <button
                    onClick={() => {
                      if (confirmClear === 'history') {
                        setHistory([]); setConfirmClear(null); showToast('Watch history cleared')
                      } else setConfirmClear('history')
                    }}
                    className={`rounded-full px-5 py-2.5 text-sm font-bold transition active:scale-95 ${
                      confirmClear === 'history' ? 'bg-red-500 text-white' : 'border border-white/18 bg-white/[0.05] hover:border-red-400/50 hover:text-red-300'
                    }`}
                  >
                    {confirmClear === 'history' ? 'Click again to clear history' : 'Clear watch history'}
                  </button>
                </div>
              </div>

              <div className="mt-4 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
                <h2 className="font-display text-lg font-bold">Data sources & fair use</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/55">
                  CineWave recreates the lean-back browsing experience of the{' '}
                  <a href="https://github.com/kiduyu-klaus/KiduyuTv_final" target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] hover:underline">KiduyuTV Android TV app</a>{' '}
                  as an original website implementation — no code copied. It does <strong className="text-white/80">not</strong> host or
                  link streams from unofficial provider sites: trailers play from official YouTube embeds, and full films are
                  public-domain / Creative-Commons titles streamed from Archive.org.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    ['TVMaze API', 'https://www.tvmaze.com/api'],
                    ['AniList API', 'https://anilist.co'],
                    ['iTunes Charts', 'https://www.apple.com/itunes/'],
                    ['Archive.org', 'https://archive.org'],
                  ].map(([label, url]) => (
                    <a key={label} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-white/70 transition hover:border-[var(--accent)] hover:text-[var(--accent)]">
                      {label} <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </div>
            </section>
          )}

          <footer className="mt-16 flex flex-col items-center justify-between gap-3 border-t border-white/[0.07] pt-6 text-xs text-white/35 sm:flex-row">
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent)] font-display text-xs font-black text-white">
                C
              </span>
              <span className="font-display text-sm font-bold text-white/70">CineWave</span>
            </span>
            <span>Data: TVMaze · AniList · iTunes · Archive.org — your lists never leave this browser.</span>
          </footer>
        </main>
      </div>

      <AnimatePresence>
        {playing && (
          <PlayerModal
            key={playing.uid}
            item={playing}
            onClose={() => setPlaying(null)}
            onProgress={recordProgress}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
