# CineWave — Movie Streaming Website

A movie/TV/anime **streaming-style website** recreating the lean-back experience of the
[KiduyuTV Android TV app](https://github.com/kiduyu-klaus/KiduyuTv_final) (red logo,
top nav, full-bleed hero, poster rows, detail screen with Play/Trailer) as an original
React + Vite + Tailwind CSS v4 implementation. No code was copied from the (proprietary) repo.

> **Legal by design:** this site does not use unofficial provider/stream-scraper embeds.
> Trailers play from official YouTube embeds, and full-length films are public-domain /
> Creative-Commons titles streamed from Archive.org. Everything runs on free, keyless APIs.

## Data sources

| Section | Source |
|---|---|
| TV Shows | [TVMaze API](https://www.tvmaze.com/api) — catalogue, live search, cast, networks |
| Anime | [AniList GraphQL](https://anilist.co) — trending, search, official YouTube trailers |
| Movies | [iTunes Top Movies RSS](https://www.apple.com/itunes/) — genre charts (Action, Comedy, Drama, Horror, Sci-Fi, Thriller, Romance, Animation) |
| Playable classics | [Archive.org](https://archive.org) — public-domain full films that stream in-app |

## The CineWave experience

- **Top header** — red C logo, **Movies · TV Shows · Anime · My List**, expanding search, settings gear
- **Full-bleed hero** — rotating featured backdrop, ★ rating · year · genres, Play / Details / ＋ My List
- **Poster rows** — Continue Watching, Trending Now, **Popular Networks** (tap a channel to filter series), Trending Anime, Popular Series, Top Movies, Playable Classics
- **Full-page details** (like the TV app) — backdrop, meta line, genre/company chips, red **Play** + **Trailer** buttons, cast, and a “More Like This” row
- **Player** — YouTube trailers, full-film playback with **real progress tracking**, trailer fallback for series/movies
- **Live search** (`/` key) across TVMaze + AniList + chart movies, with kind filters
- **My List & history** in `localStorage`, **5 accent themes** (persisted), **Ctrl+K** command palette, Settings with data controls
- **Arcade — Guess the Poster**: blurred-poster quiz (10 rounds, 15s timer, paid hints, streak scoring, ranks) using the live catalogue, plus a hero **“Surprise me”** dice pick

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
```

## Structure

```
src/
  App.tsx                  — top-nav layout, hero, rows, views, live search, library
  lib/media.ts             — TVMaze / AniList / iTunes / Archive.org fetchers
  components/
    MediaCard.tsx          — poster card (rating badge, quick play/save, progress)
    MediaRow.tsx           — carousel rows with arrows
    DetailPage.tsx         — full-page detail: backdrop, chips, cast, recommendations
    PlayerModal.tsx        — trailer embeds / full-film video player
    GuessGame.tsx          — Arcade: blurred-poster guessing game
    Enhancements.tsx       — Ctrl+K palette, toasts, cursor glow, back-to-top
```
