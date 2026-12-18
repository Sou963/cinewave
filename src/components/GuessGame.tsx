import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Calendar,
  Check,
  Clock3,
  Eye,
  Flame,
  Gamepad2,
  Info,
  Play,
  RotateCcw,
  Tag,
  Trophy,
  X,
} from 'lucide-react'
import type { MediaItem } from '../lib/media'

interface GuessGameProps {
  items: MediaItem[]
  onPlay: (item: MediaItem) => void
  onSelect: (item: MediaItem) => void
}

interface Round {
  item: MediaItem
  choices: MediaItem[]
}

const ROUND_COUNT = 10
const ROUND_SECONDS = 15
const START_BLUR = 34

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function buildRounds(pool: MediaItem[]): Round[] {
  const picked = shuffle(pool).slice(0, ROUND_COUNT)
  return picked.map((item) => {
    const others = shuffle(pool.filter((p) => p.uid !== item.uid)).slice(0, 3)
    return { item, choices: shuffle([item, ...others]) }
  })
}

function rankFor(score: number): string {
  if (score >= 1800) return 'Cinephile Master'
  if (score >= 1200) return 'Film Buff'
  if (score >= 700) return 'Movie Explorer'
  return 'Casual Viewer'
}

export default function GuessGame({ items, onPlay, onSelect }: GuessGameProps) {
  const [gameId, setGameId] = useState(0)
  const rounds = useMemo(() => buildRounds(items), [items, gameId])

  const [roundIdx, setRoundIdx] = useState(0)
  const [blur, setBlur] = useState(START_BLUR)
  const [picked, setPicked] = useState<string | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS)
  const [hintsCost, setHintsCost] = useState(0)
  const [genreHint, setGenreHint] = useState(false)
  const [yearHint, setYearHint] = useState(false)
  const [score, setScore] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [lastPoints, setLastPoints] = useState(0)
  const [finished, setFinished] = useState(false)

  const current = rounds[roundIdx]

  const resetRound = (nextIdx: number) => {
    setRoundIdx(nextIdx)
    setBlur(START_BLUR)
    setPicked(null)
    setRevealed(false)
    setTimeLeft(ROUND_SECONDS)
    setHintsCost(0)
    setGenreHint(false)
    setYearHint(false)
    setLastPoints(0)
  }

  const restart = () => {
    setScore(0)
    setCorrectCount(0)
    setStreak(0)
    setBestStreak(0)
    setFinished(false)
    setGameId((g) => g + 1)
    resetRound(0)
  }

  const reveal = (uid: string | null) => {
    if (revealed || !current) return
    const correct = uid === current.item.uid
    setPicked(uid)
    setRevealed(true)
    setBlur(0)
    if (correct) {
      const base = Math.max(20, 100 + timeLeft * 10 - hintsCost)
      const bonus = Math.min(streak * 20, 100)
      const points = base + bonus
      setLastPoints(points)
      setScore((s) => s + points)
      setCorrectCount((c) => c + 1)
      const nextStreak = streak + 1
      setStreak(nextStreak)
      setBestStreak((b) => Math.max(b, nextStreak))
    } else {
      setLastPoints(0)
      setStreak(0)
    }
  }

  /* countdown */
  useEffect(() => {
    if (revealed || finished || !current) return
    const id = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000)
    return () => window.clearInterval(id)
  }, [revealed, finished, current, roundIdx])

  useEffect(() => {
    if (timeLeft === 0 && !revealed && current && !finished) reveal(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft])

  if (!current) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 px-6 py-20 text-center">
        <Gamepad2 size={40} className="mx-auto text-[var(--accent)]" />
        <h2 className="mt-4 font-display text-2xl font-bold">Warming up the projector…</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-white/50">
          The game needs the catalogue to load first. Give it a second, then jump back in.
        </p>
      </div>
    )
  }

  const isLast = roundIdx === rounds.length - 1
  const wasCorrect = revealed && picked === current.item.uid

  return (
    <div className="mx-auto max-w-3xl">
      {/* header / stats */}
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-4 py-1.5 text-xs font-bold tracking-widest text-[var(--accent)] uppercase">
          <Gamepad2 size={14} /> Arcade
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">Guess the Poster</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-white/50">
          A poster starts blurred — name the film or show before the clock runs out. Sharper answers, faster guesses, bigger streaks = more points.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-sm font-bold">
          <Trophy size={15} className="text-[var(--accent)]" /> {score.toLocaleString()} pts
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-4 py-2 text-sm font-bold">
          Round {Math.min(roundIdx + 1, rounds.length)}/{rounds.length}
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold ${streak >= 2 ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]' : 'border-white/12 bg-white/[0.05]'}`}>
          <Flame size={15} /> {streak} streak
        </span>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold tabular-nums ${timeLeft <= 5 && !revealed ? 'border-red-400/60 bg-red-500/15 text-red-300' : 'border-white/12 bg-white/[0.05]'}`}>
          <Clock3 size={15} /> {revealed ? '—' : `${timeLeft}s`}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {finished ? (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            className="glass rounded-[2rem] px-6 py-14 text-center"
          >
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent)] text-black shadow-[0_18px_44px_-10px_rgba(var(--accent-rgb),0.7)]">
              <Trophy size={36} />
            </span>
            <h2 className="mt-6 font-display text-4xl font-bold">{rankFor(score)}</h2>
            <p className="mt-2 text-white/55">
              You guessed <span className="font-bold text-white">{correctCount}/{rounds.length}</span> posters ·
              best streak <span className="font-bold text-white">{bestStreak}</span>
            </p>
            <div className="mt-4 font-display text-6xl font-bold text-[var(--accent)] tabular-nums">{score.toLocaleString()}</div>
            <p className="text-sm text-white/40">points</p>
            <button
              onClick={restart}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-7 py-3.5 text-sm font-bold text-black transition hover:brightness-110 active:scale-95"
            >
              <RotateCcw size={16} /> Play again
            </button>
          </motion.div>
        ) : (
          <motion.div
            key={`round-${gameId}-${roundIdx}-${current.item.uid}`}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* timer bar */}
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-1000 ease-linear ${timeLeft <= 5 && !revealed ? 'bg-red-400' : 'bg-[var(--accent)]'}`}
                style={{ width: `${revealed ? 100 : (timeLeft / ROUND_SECONDS) * 100}%` }}
              />
            </div>

            {/* poster */}
            <div className="relative mx-auto aspect-[2/3] w-[280px] overflow-hidden rounded-[1.75rem] border border-white/12 bg-white/[0.04] shadow-2xl sm:w-[320px]">
              <img
                src={current.item.poster}
                alt={revealed ? current.item.title : 'Mystery poster'}
                className="h-full w-full object-cover transition-all duration-700"
                style={{
                  filter: `blur(${blur}px)`,
                  transform: revealed ? 'scale(1)' : 'scale(1.35)',
                }}
                draggable={false}
              />
              {!revealed && (
                <span className="absolute right-3 bottom-3 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                  blur {Math.round(blur)}px
                </span>
              )}
              {revealed && (
                <motion.span
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                  className={`absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full text-black shadow-xl ${wasCorrect ? 'bg-[var(--accent)]' : 'bg-red-400'}`}
                >
                  {wasCorrect ? <Check size={20} strokeWidth={3} /> : <X size={20} strokeWidth={3} />}
                </motion.span>
              )}
            </div>

            {/* hints */}
            {!revealed && (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => {
                    if (blur <= 4) return
                    setBlur((b) => Math.max(4, b - 10))
                    setHintsCost((c) => c + 25)
                  }}
                  disabled={blur <= 4}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-sm font-semibold transition enabled:hover:border-[var(--accent)] enabled:hover:text-[var(--accent)] disabled:opacity-35"
                >
                  <Eye size={15} /> Sharpen −25
                </button>
                <button
                  onClick={() => {
                    if (genreHint) return
                    setGenreHint(true)
                    setHintsCost((c) => c + 15)
                  }}
                  disabled={genreHint}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-sm font-semibold transition enabled:hover:border-[var(--accent)] enabled:hover:text-[var(--accent)] disabled:border-[var(--accent)] disabled:text-[var(--accent)] disabled:opacity-70"
                >
                  <Tag size={15} /> {genreHint ? (current.item.genres[0] ?? '—') : 'Genre −15'}
                </button>
                <button
                  onClick={() => {
                    if (yearHint) return
                    setYearHint(true)
                    setHintsCost((c) => c + 15)
                  }}
                  disabled={yearHint}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-sm font-semibold transition enabled:hover:border-[var(--accent)] enabled:hover:text-[var(--accent)] disabled:border-[var(--accent)] disabled:text-[var(--accent)] disabled:opacity-70"
                >
                  <Calendar size={15} /> {yearHint ? (current.item.year ?? '—') : 'Year −15'}
                </button>
              </div>
            )}

            {/* choices */}
            <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {current.choices.map((choice) => {
                const isCorrect = choice.uid === current.item.uid
                const isPicked = picked === choice.uid
                let cls = 'border-white/12 bg-white/[0.04] hover:border-[var(--accent)] hover:bg-white/[0.08]'
                if (revealed && isCorrect) cls = 'border-[var(--accent)] bg-[var(--accent)] text-black'
                else if (revealed && isPicked) cls = 'border-red-400 bg-red-500/20 text-red-200'
                else if (revealed) cls = 'border-white/[0.07] bg-white/[0.02] opacity-45'
                return (
                  <button
                    key={choice.uid}
                    disabled={revealed}
                    onClick={() => reveal(choice.uid)}
                    className={`rounded-2xl border px-5 py-4 text-left font-display text-[15px] font-bold transition active:scale-[0.98] ${cls}`}
                  >
                    {choice.title}
                  </button>
                )
              })}
            </div>

            {/* reveal panel */}
            <AnimatePresence>
              {revealed && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-6 rounded-3xl border border-white/12 bg-white/[0.04] p-5 text-center"
                >
                  <p className="font-display text-xl font-bold">
                    {wasCorrect ? (
                      <>Correct! <span className="text-[var(--accent)]">+{lastPoints} pts</span></>
                    ) : picked === null ? (
                      <>Time&apos;s up — it was “{current.item.title}”</>
                    ) : (
                      <>It was “{current.item.title}”</>
                    )}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      onClick={() => (isLast ? setFinished(true) : resetRound(roundIdx + 1))}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-bold text-black transition hover:brightness-110 active:scale-95"
                    >
                      {isLast ? 'See results' : 'Next poster'}
                    </button>
                    <button
                      onClick={() => onPlay(current.item)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.05] px-5 py-3 text-sm font-bold transition hover:border-white/35 active:scale-95"
                    >
                      <Play size={15} fill="currentColor" strokeWidth={0} /> Play trailer
                    </button>
                    <button
                      onClick={() => onSelect(current.item)}
                      className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.05] px-5 py-3 text-sm font-bold transition hover:border-white/35 active:scale-95"
                    >
                      <Info size={15} /> Details
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
