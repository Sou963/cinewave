/* ------------------------------------------------------------------ */
/*  CineWave media layer — free sources, no API key required          */
/*  · Series  → TVMaze                                                  */
/*  · Anime   → AniList GraphQL (includes official YouTube trailers)    */
/*  · Movies  → iTunes Top Movies RSS charts by genre                   */
/*  · Classics→ Archive.org public-domain / CC films (fully playable)   */
/* ------------------------------------------------------------------ */

export type Kind = 'movie' | 'series' | 'anime' | 'classic'
export type Source = 'tvmaze' | 'anilist' | 'itunes' | 'archive'

export interface MediaItem {
  uid: string
  source: Source
  sourceId: string
  kind: Kind
  title: string
  year?: string
  rating?: number // 0–10
  overview: string
  poster?: string
  backdrop?: string
  genres: string[]
  runtime?: string
  status?: string
  network?: string
  badge?: string
  price?: string
  trailerYoutubeId?: string
  streamUrl?: string // direct playable file (public-domain classics)
  externalUrl?: string
}

export function stripHtml(html?: string | null): string {
  if (!html) return ''
  const div = document.createElement('div')
  div.innerHTML = html
  return (div.textContent || '').replace(/\s+/g, ' ').trim()
}

function dedupe(items: MediaItem[]): MediaItem[] {
  const seen = new Set<string>()
  return items.filter((i) => {
    if (seen.has(i.uid)) return false
    seen.add(i.uid)
    return true
  })
}

/* ---------------- Series — TVMaze ---------------- */

interface TzShow {
  id: number
  name: string
  genres?: string[]
  rating?: { average: number | null }
  premiered?: string | null
  runtime?: number | null
  averageRuntime?: number | null
  status?: string
  network?: { name: string } | null
  webChannel?: { name: string } | null
  image?: { medium: string; original: string } | null
  summary?: string | null
  url?: string
}

function mapShow(show: TzShow): MediaItem {
  return {
    uid: `tvmaze-${show.id}`,
    source: 'tvmaze',
    sourceId: String(show.id),
    kind: 'series',
    title: show.name,
    year: show.premiered?.slice(0, 4) || undefined,
    rating: show.rating?.average ?? undefined,
    overview: stripHtml(show.summary),
    poster: show.image?.original || show.image?.medium,
    genres: show.genres ?? [],
    runtime: show.averageRuntime ? `${show.averageRuntime} min/ep` : undefined,
    status: show.status,
    network: show.network?.name || show.webChannel?.name,
    externalUrl: show.url,
  }
}

const CURATED_SERIES = [
  'Breaking Bad',
  'Stranger Things',
  'Game of Thrones',
  'The Last of Us',
  'Wednesday',
  'Squid Game',
  'Money Heist',
  'The Office',
  'Friends',
  'Dark',
  'Avatar The Last Airbender',
  'Loki',
  'The Mandalorian',
  'Chernobyl',
  'The Boys',
  'Arcane',
]

async function searchShowOne(query: string): Promise<MediaItem | null> {
  const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`)
  if (!res.ok) return null
  const json = (await res.json()) as { show: TzShow }[]
  const first = json[0]?.show
  return first ? mapShow(first) : null
}

export async function fetchSeriesCatalog(): Promise<MediaItem[]> {
  const results = await Promise.allSettled(CURATED_SERIES.map(searchShowOne))
  const items = results
    .filter((r): r is PromiseFulfilledResult<MediaItem | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((i): i is MediaItem => !!i && !!i.poster)
  return dedupe(items)
}

export async function searchSeries(query: string): Promise<MediaItem[]> {
  const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`)
  if (!res.ok) return []
  const json = (await res.json()) as { show: TzShow }[]
  return json.map((r) => mapShow(r.show)).filter((i) => i.poster)
}

export interface CastMember {
  name: string
  character?: string
  image?: string
}

export async function fetchCast(tvmazeId: string): Promise<CastMember[]> {
  try {
    const res = await fetch(`https://api.tvmaze.com/shows/${tvmazeId}/cast`)
    if (!res.ok) return []
    const json = (await res.json()) as {
      person: { name: string; image?: { medium: string } | null }
      character?: { name?: string } | null
    }[]
    return json.slice(0, 10).map((c) => ({
      name: c.person.name,
      character: c.character?.name,
      image: c.person.image?.medium,
    }))
  } catch {
    return []
  }
}

/* ---------------- Anime — AniList GraphQL ---------------- */

interface AniMedia {
  id: number
  title: { english: string | null; romaji: string }
  description?: string | null
  averageScore?: number | null
  seasonYear?: number | null
  episodes?: number | null
  duration?: number | null
  format?: string | null
  genres?: string[]
  bannerImage?: string | null
  coverImage?: { extraLarge?: string; large?: string } | null
  trailer?: { id?: string; site?: string } | null
  status?: string | null
}

const ANILIST_TRENDING = `
  query ($page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      media(type: ANIME, sort: TRENDING_DESC) {
        id title { english romaji } description(asHtml: false)
        averageScore seasonYear episodes duration format genres
        bannerImage coverImage { extraLarge large }
        trailer { id site } status
      }
    }
  }`

const ANILIST_SEARCH = `
  query ($search: String) {
    Page(page: 1, perPage: 24) {
      media(type: ANIME, search: $search, sort: SEARCH_MATCH) {
        id title { english romaji } description(asHtml: false)
        averageScore seasonYear episodes duration format genres
        bannerImage coverImage { extraLarge large }
        trailer { id site } status
      }
    }
  }`

function mapAnime(m: AniMedia): MediaItem {
  return {
    uid: `anilist-${m.id}`,
    source: 'anilist',
    sourceId: String(m.id),
    kind: 'anime',
    title: m.title.english || m.title.romaji,
    year: m.seasonYear ? String(m.seasonYear) : undefined,
    rating: m.averageScore ? m.averageScore / 10 : undefined,
    overview: stripHtml(m.description),
    poster: m.coverImage?.extraLarge || m.coverImage?.large,
    backdrop: m.bannerImage || undefined,
    genres: m.genres ?? [],
    runtime:
      m.format === 'TV' && m.duration
        ? `${m.duration} min/ep`
        : m.duration
          ? `${m.duration} min`
          : undefined,
    status: m.status || undefined,
    badge: m.episodes ? `${m.episodes} episodes` : m.format || undefined,
    trailerYoutubeId: m.trailer?.site === 'youtube' ? m.trailer.id : undefined,
    externalUrl: `https://anilist.co/anime/${m.id}`,
  }
}

async function anilistFetch(query: string, variables: Record<string, unknown>): Promise<MediaItem[]> {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`AniList ${res.status}`)
  const json = (await res.json()) as { data?: { Page?: { media?: AniMedia[] } } }
  const media = json.data?.Page?.media ?? []
  return media.map(mapAnime).filter((i) => i.poster)
}

export async function fetchTrendingAnime(): Promise<MediaItem[]> {
  return anilistFetch(ANILIST_TRENDING, { page: 1, perPage: 24 })
}

export async function searchAnime(query: string): Promise<MediaItem[]> {
  return anilistFetch(ANILIST_SEARCH, { search: query })
}

/* ---------------- Movies — iTunes Top Movies RSS ---------------- */

interface ItEntry {
  'im:name': { label: string }
  'im:image': { label: string }[]
  summary?: { label: string }
  category?: { attributes: { label: string } }
  'im:releaseDate': { label: string }
  link?: { attributes: { href: string } }
  id: { attributes: { 'im:id': string } }
  'im:price'?: { label: string }
}

function mapItunesEntry(e: ItEntry): MediaItem {
  const images = e['im:image'] ?? []
  const rawPoster = images[images.length - 1]?.label
  const poster = rawPoster?.replace(/\d+x\d+bb\./, '600x889bb.')
  return {
    uid: `itunes-${e.id.attributes['im:id']}`,
    source: 'itunes',
    sourceId: e.id.attributes['im:id'],
    kind: 'movie',
    title: e['im:name'].label,
    year: e['im:releaseDate'].label.slice(0, 4),
    overview: e.summary?.label ?? '',
    poster,
    genres: e.category ? [e.category.attributes.label] : [],
    price: e['im:price']?.label,
    externalUrl: e.link?.attributes.href,
  }
}

export const MOVIE_GENRE_CODES: Record<string, number> = {
  'Action & Adventure': 4401,
  Animation: 4402,
  Comedy: 4404,
  Drama: 4406,
  Horror: 4408,
  Romance: 4412,
  'Sci-Fi & Fantasy': 4413,
  Thriller: 4416,
}

async function fetchItunesChart(url: string): Promise<MediaItem[]> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`iTunes chart ${res.status}`)
  const json = (await res.json()) as { feed?: { entry?: ItEntry[] } }
  return (json.feed?.entry ?? []).map(mapItunesEntry).filter((i) => i.poster)
}

export async function fetchTopMovies(limit = 30): Promise<MediaItem[]> {
  return fetchItunesChart(`https://itunes.apple.com/us/rss/topmovies/limit=${limit}/json`)
}

export async function fetchMoviesByGenre(): Promise<MediaItem[]> {
  const codes = Object.values(MOVIE_GENRE_CODES)
  const results = await Promise.allSettled(
    codes.map((code) =>
      fetchItunesChart(`https://itunes.apple.com/us/rss/topmovies/genre=${code}/limit=20/json`),
    ),
  )
  const items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  return dedupe(items)
}

/* ---------------- Classics — Archive.org (public domain / CC) ---------------- */

const CLASSIC_IDS = [
  'night_of_the_living_dead',
  'plan_9_from_outer_space',
  'charade-1963-4k',
  'his-girl-friday-1940_202109',
  'BigBuckBunny',
  'Sintel',
]

interface ArchiveMeta {
  metadata?: {
    title?: string
    description?: string
    year?: string
    date?: string
    subject?: string
    runtime?: string
  }
  files?: { name: string; size?: string; format?: string }[]
}

async function fetchClassic(id: string): Promise<MediaItem | null> {
  const res = await fetch(`https://archive.org/metadata/${id}`)
  if (!res.ok) return null
  const json = (await res.json()) as ArchiveMeta
  const meta = json.metadata ?? {}
  const mp4s = (json.files ?? [])
    .filter((f) => f.name.toLowerCase().endsWith('.mp4'))
    .sort((a, b) => Number(b.size ?? 0) - Number(a.size ?? 0))
  const file = mp4s[0]
  if (!meta.title || !file) return null
  const subjects = (meta.subject ?? '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3)
  return {
    uid: `archive-${id}`,
    source: 'archive',
    sourceId: id,
    kind: 'classic',
    title: meta.title,
    year: (meta.year || meta.date || '').slice(0, 4) || undefined,
    overview: stripHtml(meta.description).slice(0, 900),
    poster: `https://archive.org/services/img/${id}`,
    genres: subjects.length ? subjects : ['Public Domain'],
    runtime: meta.runtime,
    badge: 'Full film · playable',
    streamUrl: `https://archive.org/download/${id}/${encodeURIComponent(file.name)}`,
    externalUrl: `https://archive.org/details/${id}`,
  }
}

export async function fetchClassics(): Promise<MediaItem[]> {
  const results = await Promise.allSettled(CLASSIC_IDS.map(fetchClassic))
  return results
    .filter((r): r is PromiseFulfilledResult<MediaItem | null> => r.status === 'fulfilled')
    .map((r) => r.value)
    .filter((i): i is MediaItem => !!i)
}

/* ---------------- helpers ---------------- */

export const KIND_LABEL: Record<Kind, string> = {
  movie: 'Movie',
  series: 'Series',
  anime: 'Anime',
  classic: 'Classic',
}

export function trailerSearchUrl(item: MediaItem): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${item.title} ${item.year ?? ''} official trailer`)}`
}
