import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import {
  ArrowUp,
  Bookmark,
  Check,
  Clapperboard,
  Gamepad2,
  Home,
  LayoutGrid,
  Palette,
  Search,
  Settings,
  Sparkles,
  Tv,
  X,
} from 'lucide-react'

/* ---------------- toast helper (used across the app) ---------------- */

export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent<string>('lumina-toast', { detail: message }))
}

/* ---------------- toasts renderer ---------------- */

type Toast = { id: number; message: string }

export function Toasts() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const handler = (e: Event) => {
      const message = (e as CustomEvent<string>).detail
      const id = Date.now() + Math.random()
      setToasts((t) => [...t.slice(-2), { id, message }])
      window.setTimeout(() => {
        setToasts((t) => t.filter((x) => x.id !== id))
      }, 2800)
    }
    window.addEventListener('lumina-toast', handler)
    return () => window.removeEventListener('lumina-toast', handler)
  }, [])

  return (
    <div className="pointer-events-none fixed right-6 bottom-24 z-[80] flex flex-col items-end gap-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className="glass flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold shadow-2xl"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-black">
              <Check size={14} strokeWidth={3} />
            </span>
            {toast.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

/* ---------------- cursor glow follower ---------------- */

export function CursorGlow() {
  const x = useMotionValue(-500)
  const y = useMotionValue(-500)
  const sx = useSpring(x, { stiffness: 90, damping: 20, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 90, damping: 20, mass: 0.6 })

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      x.set(e.clientX - 144)
      y.set(e.clientY - 144)
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [x, y])

  return (
    <motion.div
      aria-hidden="true"
      style={{ x: sx, y: sy }}
      className="pointer-events-none fixed top-0 left-0 z-[1] hidden h-72 w-72 rounded-full bg-[var(--accent)] opacity-[0.07] blur-[90px] md:block"
    />
  )
}

/* ---------------- back to top ---------------- */

export function BackToTop() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, y: 16, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.9 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed right-6 bottom-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-black shadow-[0_12px_32px_-8px_rgba(var(--accent-rgb),0.6)] transition hover:brightness-110 active:scale-90"
          aria-label="Back to top"
        >
          <ArrowUp size={19} strokeWidth={2.5} />
        </motion.button>
      )}
    </AnimatePresence>
  )
}

/* ---------------- command palette (Ctrl+K) ---------------- */

type AccentOption = { name: string; hex: string }

type PaletteAction = {
  label: string
  hint: string
  icon: typeof LayoutGrid
  category: string
  run: () => void
}

export function CommandPalette({
  open,
  onClose,
  accents,
  onAccent,
  onNavigate,
}: {
  open: boolean
  onClose: () => void
  accents: AccentOption[]
  onAccent: (hex: string) => void
  onNavigate: (view: string) => void
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setQuery('')
      setSelected(0)
      const t = window.setTimeout(() => inputRef.current?.focus(), 60)
      return () => window.clearTimeout(t)
    }
  }, [open])

  if (!open) return null

  const actions: PaletteAction[] = [
    { label: 'Go to Home', hint: 'Trending & picks for you', icon: Home, category: 'Navigate', run: () => onNavigate('home') },
    { label: 'Go to Movies', hint: 'Charts + playable classics', icon: Clapperboard, category: 'Navigate', run: () => onNavigate('movies') },
    { label: 'Go to TV Series', hint: 'Series catalogue', icon: Tv, category: 'Navigate', run: () => onNavigate('series') },
    { label: 'Go to Anime', hint: 'Trending anime', icon: Sparkles, category: 'Navigate', run: () => onNavigate('anime') },
    { label: 'Play Guess the Poster', hint: 'Arcade game', icon: Gamepad2, category: 'Navigate', run: () => onNavigate('arcade') },
    { label: 'Go to My List', hint: 'Saved & continue watching', icon: Bookmark, category: 'Navigate', run: () => onNavigate('mylist') },
    { label: 'Open Settings', hint: 'Themes & your data', icon: Settings, category: 'Navigate', run: () => onNavigate('settings') },
    ...accents.map((a) => ({
      label: `Accent: ${a.name}`,
      hint: a.hex,
      icon: Palette,
      category: 'Theme',
      run: () => onAccent(a.hex),
    })),
  ]

  const filtered = actions.filter((a) =>
    `${a.category} ${a.label}`.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const clampedSelected = Math.min(selected, Math.max(filtered.length - 1, 0))

  const runSelected = (index: number) => {
    const action = filtered[index]
    if (!action) return
    onClose()
    action.run()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected((s) => (filtered.length ? (s + 1) % filtered.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected((s) => (filtered.length ? (s - 1 + filtered.length) % filtered.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      runSelected(clampedSelected)
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/70 px-4 pt-[10vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="glass w-full max-w-xl overflow-hidden rounded-3xl bg-[#101015]/95 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Command palette"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search size={19} className="shrink-0 text-[var(--accent)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelected(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Type a command or search…"
            className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-white/35"
          />
          <button
            onClick={onClose}
            className="rounded-lg bg-white/[0.06] p-1.5 text-white/50 transition hover:bg-white/12 hover:text-white"
            aria-label="Close command palette"
          >
            <X size={15} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-white/40">
              No results for “{query}”
            </p>
          )}
          {filtered.map((action, i) => (
            <button
              key={action.label}
              onMouseEnter={() => setSelected(i)}
              onClick={() => runSelected(i)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition ${
                i === clampedSelected ? 'bg-[var(--accent)] text-black' : 'text-white/72 hover:bg-white/[0.06]'
              }`}
            >
              <action.icon size={18} className={i === clampedSelected ? 'text-black' : 'text-[var(--accent)]'} />
              <span className="flex-1 text-sm font-semibold">{action.label}</span>
              <span className={`text-xs ${i === clampedSelected ? 'text-black/55' : 'text-white/35'}`}>
                {action.category} · {action.hint}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 border-t border-white/10 px-5 py-3 text-[11px] text-white/35">
          <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans">↑↓</kbd> navigate</span>
          <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans">Enter</kbd> open</span>
          <span><kbd className="rounded bg-white/10 px-1.5 py-0.5 font-sans">Esc</kbd> close</span>
        </div>
      </motion.div>
    </motion.div>
  )
}
