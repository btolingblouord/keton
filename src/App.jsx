
import { useEffect, useMemo, useRef, useState } from 'react'

const API_KEY = import.meta.env.VITE_TMDB_API_KEY
const API_ROOT = 'https://api.themoviedb.org/3'
const IMAGE_URL = 'https://image.tmdb.org/t/p/w500'

const FILMS_KEY = 'keton-films'
const PROFILE_KEY = 'keton-profile'
const ACTIVITY_KEY = 'keton-activity'
const TOP_FOUR_KEY = 'keton-top-four'
const DIARY_KEY = 'keton-diary-entries'

const CATALOG = {
  weekly: {
    title: 'POPULAR FILMS THIS WEEK',
    path: '/trending/movie/week',
  },
  now: {
    title: 'NOW PLAYING',
    path: '/movie/now_playing',
  },
  top: {
    title: 'TOP RATED FILMS OF ALL TIME',
    path: '/discover/movie',
    params: {
      sort_by: 'vote_average.desc',
      'vote_count.gte': '5000',
      'with_runtime.gte': '70',
      include_adult: 'false',
    },
  },
}

const PROFILE_TABS = [
  'profile',
  'activity',
  'films',
  'diary',
  'watchlist',
  'favorites',
]

function readSaved(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return value === null ? fallback : value
  } catch {
    return fallback
  }
}

function previewOf(movie) {
  return {
    id: movie.id,
    title: movie.title || 'Untitled',
    year:
      movie.year ||
      movie.release_date?.slice(0, 4) ||
      'Unknown',
    poster:
      movie.poster !== undefined
        ? movie.poster
        : movie.poster_path
          ? `${IMAGE_URL}${movie.poster_path}`
          : null,
    vote:
      Number(movie.vote ?? movie.vote_average) || 0,
    ...(movie.rank ? { rank: movie.rank } : {}),
  }
}

function newFilm(movie) {
  return {
    ...previewOf(movie),
    rating: 0,
    review: '',
    watched: false,
    watchlist: false,
    favorite: false,
  }
}

function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function isValidDiaryDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) {
    return false
  }

  const date = new Date(`${value}T12:00:00`)

  return (
    !Number.isNaN(date.getTime()) &&
    localDate(date) === value &&
    value <= localDate()
  )
}

function readDiary() {
  const saved = readSaved(DIARY_KEY, null)
  const savedFilms = readSaved(FILMS_KEY, [])

  const films = Array.isArray(savedFilms)
    ? savedFilms
    : []

  const existingIds = new Set(
    films.map((film) => String(film.id))
  )

  if (Array.isArray(saved)) {
    return saved.filter(
      (entry) =>
        entry &&
        entry.entryId &&
        isValidDiaryDate(entry.date) &&
        existingIds.has(String(entry.filmId))
    )
  }

  return films
    .filter(
      (film) =>
        film.watched &&
        film.watchedAt &&
        !Number.isNaN(
          new Date(film.watchedAt).getTime()
        )
    )
    .map((film) => ({
      entryId: `legacy-${film.id}`,
      filmId: film.id,
      date: localDate(new Date(film.watchedAt)),
      createdAt: film.watchedAt,
    }))
}

async function tmdb(path, parameters = {}, signal) {
  if (!API_KEY) {
    throw new Error('TMDB API key is missing.')
  }

  const params = new URLSearchParams({
    api_key: API_KEY,
    language: 'en-US',
    ...parameters,
  })

  const response = await fetch(
    `${API_ROOT}${path}?${params}`,
    { signal }
  )

  if (!response.ok) {
    throw new Error(
      `TMDB request failed (${response.status}).`
    )
  }

  return response.json()
}

function SearchIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  )
}

function ArrowIcon({ left = false }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{
        transform: left
          ? 'rotate(180deg)'
          : undefined,
      }}
    >
      <path d="M4 12h16M13 5l7 7-7 7" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M5 5 19 19M19 5 5 19" />
    </svg>
  )
}

function Poster({ film }) {
  return film.poster ? (
    <img
      src={film.poster}
      alt={`${film.title} poster`}
      loading="lazy"
      draggable={false}
      className="block h-full w-full object-cover"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-zinc-900 p-3 text-center text-xs text-zinc-500">
      NO POSTER
    </div>
  )
}

function SectionHeading({ title, onMore }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/25 pb-3">
      <h2 className="text-[11px] font-medium tracking-[.16em] text-zinc-100">
        {title}
      </h2>

      {onMore && (
        <button
          type="button"
          onClick={onMore}
          title={`See all ${title.toLowerCase()}`}
          aria-label={`See all ${title}`}
          className="flex h-7 w-9 items-center justify-end text-zinc-300 transition-transform hover:translate-x-1 hover:text-white"
        >
          <ArrowIcon />
        </button>
      )}
    </div>
  )
}

function FilmPoster({
  film,
  onOpen,
  showTitle = false,
  showScore = false,
  rank,
}) {
  const rating = Math.max(
    0,
    Math.min(5, Number(film.rating) || 0)
  )

  return (
    <button
      type="button"
      onClick={() => onOpen(film)}
      className="group block w-full min-w-0 text-left"
      aria-label={`View ${film.title}`}
    >
      <div className="relative aspect-[2/3] overflow-hidden border border-white/20 bg-zinc-950 transition-all duration-200 group-hover:-translate-y-1 group-hover:border-white/80">
        <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.035]">
          <Poster film={film} />
        </div>

        {rank != null && (
          <span className="absolute left-2 top-2 border border-white/30 bg-black/80 px-1.5 py-1 text-[10px] text-white">
            {rank}
          </span>
        )}

        {film.favorite && (
          <span className="absolute right-2 top-1 text-lg text-white drop-shadow-lg">
            ♥
          </span>
        )}
      </div>

      {showTitle && (
        <div className="mt-2">
          <p className="keton-serif truncate text-[21px] leading-5 text-white">
            {film.title}
          </p>

          <p className="mt-1 text-[10px] text-zinc-400">
            {film.year}
            {showScore && film.vote
              ? ` / TMDB ${film.vote.toFixed(1)}`
              : rating
                ? ` / ${'★'.repeat(rating)}`
                : ''}
          </p>
        </div>
      )}
    </button>
  )
}

function PosterGrid({
  films,
  onOpen,
  limit,
  showTitle = false,
  showScore = false,
  ranked = false,
}) {
  const visible = limit
    ? films.slice(0, limit)
    : films

  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-7 sm:grid-cols-4 md:grid-cols-6 lg:gap-x-4">
      {visible.map((film, index) => (
        <FilmPoster
          key={film.id}
          film={film}
          onOpen={onOpen}
          showTitle={showTitle}
          showScore={showScore}
          rank={
            ranked
              ? film.rank ?? index + 1
              : undefined
          }
        />
      ))}
    </div>
  )
}

function DiaryRow({ film, entry, onOpen, onEdit }) {
  const rating = Math.max(
    0,
    Math.min(5, Number(film.rating) || 0)
  )

  const formatted = entry
    ? new Date(
        `${entry.date}T12:00:00`
      ).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null

  return (
    <div className="flex gap-4 border-b border-white/15 py-4 transition-colors hover:bg-white/5">
      <button
        type="button"
        onClick={() => onOpen(film)}
        className="h-[105px] w-[70px] shrink-0 overflow-hidden border border-white/20 bg-zinc-900"
      >
        <Poster film={film} />
      </button>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpen(film)}
          className="keton-serif text-left text-2xl leading-6 text-white hover:underline"
        >
          {film.title}
        </button>

        {formatted ? (
          <p className="mt-2 text-[10px] tracking-[.07em] text-zinc-400">
            WATCHED · {formatted}
          </p>
        ) : (
          <p className="mt-2 text-[10px] tracking-[.07em] text-zinc-400">
            REVIEW
          </p>
        )}

        <div className="mt-2 text-xs tracking-[2px] text-white">
          {rating
            ? '★'.repeat(rating) +
              '☆'.repeat(5 - rating)
            : 'NOT RATED'}

          {film.favorite && ' ♥'}
        </div>

        {film.review?.trim() && (
          <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-zinc-300">
            {film.review}
          </p>
        )}

        {entry && (
          <button
            type="button"
            onClick={() => onEdit(entry)}
            className="keton-serif mt-2 text-lg italic text-zinc-400 hover:text-white"
          >
            edit diary entry
          </button>
        )}
      </div>
    </div>
  )
}

// Same film + same day = one Activity row.
function ActivityRow({
  group,
  onOpen,
  username,
}) {
  const { film, day, diary, watchlistedAt } = group

  const date = new Date(`${day}T12:00:00`)

  const dayLabel = date.toLocaleDateString(
    'en-US',
    {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }
  )

  const rating = diary
    ? Math.max(
        0,
        Math.min(5, Number(film.rating) || 0)
      )
    : 0

  const reviewed =
    diary && Boolean(film.review?.trim())

  const verbs = [
    'watched',
    ...(rating ? ['rated'] : []),
    ...(reviewed ? ['reviewed'] : []),
  ]

  const action = !diary
    ? 'added'
    : verbs.length === 1
      ? verbs[0]
      : verbs.length === 2
        ? verbs.join(' and ')
        : `${verbs.slice(0, -1).join(', ')} and ${
            verbs[verbs.length - 1]
          }`

  const after =
    diary && watchlistedAt
      ? ' and added it to watchlist'
      : !diary
        ? ' to watchlist'
        : ''

  return (
    <div className="relative ml-1.5 border-l border-white/20 py-3 pl-6 first:pt-1 last:pb-4">
      <span
        aria-hidden="true"
        className="absolute -left-[6px] top-[18px] h-[11px] w-[11px] rounded-full border border-zinc-500 bg-zinc-500 ring-[3px] ring-black"
      />

      <p className="text-[12px] leading-6 text-zinc-400 sm:text-[13px]">
        <span className="font-semibold text-zinc-200">
          {username?.trim() || 'You'}
        </span>{' '}

        {action}{' '}

        <button
          type="button"
          onClick={() => onOpen(film)}
          className="font-medium text-white underline-offset-4 hover:underline"
        >
          {film.title}
        </button>

        {rating > 0 && (
          <span className="ml-1.5 whitespace-nowrap tracking-[1px] text-zinc-200">
            {'★'.repeat(rating)}
          </span>
        )}

        {after}{' '}

        <span className="text-zinc-500">
          on {dayLabel}
        </span>
      </p>
    </div>
  )
}

// Custom date calendar.
function DiaryCalendar({ value, onChange }) {
  const selected = isValidDiaryDate(value)
    ? new Date(`${value}T12:00:00`)
    : new Date()

  const today = new Date()

  const [month, setMonth] = useState(
    selected.getMonth()
  )

  const [year, setYear] = useState(
    selected.getFullYear()
  )

  useEffect(() => {
    if (isValidDiaryDate(value)) {
      const date = new Date(`${value}T12:00:00`)
      setMonth(date.getMonth())
      setYear(date.getFullYear())
    }
  }, [value])

  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ]

  const earliestYear = 1888

  const canNext =
    year < today.getFullYear() ||
    (year === today.getFullYear() &&
      month < today.getMonth())

  const canPrev =
    year > earliestYear || month > 0

  const offset =
    (new Date(year, month, 1).getDay() + 6) %
    7

  const daysInMonth = new Date(
    year,
    month + 1,
    0
  ).getDate()

  function navigateMonth(delta) {
    const date = new Date(
      year,
      month + delta,
      1
    )

    if (
      date.getFullYear() < earliestYear ||
      date.getFullYear() > today.getFullYear() ||
      (date.getFullYear() ===
        today.getFullYear() &&
        date.getMonth() > today.getMonth())
    ) {
      return
    }

    setYear(date.getFullYear())
    setMonth(date.getMonth())
  }

  function chooseYear(nextYear) {
    setYear(nextYear)

    if (
      nextYear === today.getFullYear() &&
      month > today.getMonth()
    ) {
      setMonth(today.getMonth())
    }
  }

  return (
    <div className="mt-2 w-full max-w-[350px] border border-white/25 bg-[#080808] p-3 sm:p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => navigateMonth(-1)}
          aria-label="Previous month"
          className="px-2 py-2 text-zinc-300 hover:text-white disabled:opacity-20"
        >
          ‹
        </button>

        <div className="flex min-w-0 items-center justify-center gap-2">
          <select
            aria-label="Month"
            value={month}
            onChange={(event) =>
              setMonth(Number(event.target.value))
            }
            className="min-w-0 max-w-[135px] border-b border-white/30 bg-black py-1 text-center text-xs text-white outline-none focus:border-white"
          >
            {months.map((name, index) => (
              <option
                key={name}
                value={index}
                disabled={
                  year === today.getFullYear() &&
                  index > today.getMonth()
                }
              >
                {name}
              </option>
            ))}
          </select>

          <select
            aria-label="Year"
            value={year}
            onChange={(event) =>
              chooseYear(Number(event.target.value))
            }
            className="border-b border-white/30 bg-black py-1 text-xs text-white outline-none focus:border-white"
          >
            {Array.from(
              {
                length:
                  today.getFullYear() -
                  earliestYear +
                  1,
              },
              (_, index) =>
                today.getFullYear() - index
            ).map((optionYear) => (
              <option
                key={optionYear}
                value={optionYear}
              >
                {optionYear}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          disabled={!canNext}
          onClick={() => navigateMonth(1)}
          aria-label="Next month"
          className="px-2 py-2 text-zinc-300 hover:text-white disabled:opacity-20"
        >
          ›
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] text-zinc-500">
        {[
          'M',
          'T',
          'W',
          'T',
          'F',
          'S',
          'S',
        ].map((day, index) => (
          <span
            key={index}
            className="py-1"
          >
            {day}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from(
          {
            length:
              offset + daysInMonth,
          },
          (_, index) => {
            const day =
              index - offset + 1

            if (day < 1) {
              return (
                <span
                  key={`empty-${index}`}
                />
              )
            }

            const candidate = `${year}-${String(
              month + 1
            ).padStart(2, '0')}-${String(
              day
            ).padStart(2, '0')}`

            const disabled =
              candidate > localDate()

            const active =
              candidate === value

            const todayCell =
              candidate === localDate()

            return (
              <button
                key={candidate}
                type="button"
                disabled={disabled}
                aria-label={new Date(
                  `${candidate}T12:00:00`
                ).toLocaleDateString(
                  'en-US',
                  {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }
                )}
                aria-pressed={active}
                onClick={() =>
                  onChange(candidate)
                }
                className={`aspect-square text-xs transition-colors disabled:cursor-not-allowed disabled:text-zinc-700 ${
                  active
                    ? 'bg-white text-black'
                    : todayCell
                      ? 'border border-white/50 text-white hover:bg-white/15'
                      : 'text-zinc-300 hover:bg-white/15'
                }`}
              >
                {day}
              </button>
            )
          }
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
        <span className="text-[10px] text-zinc-400">
          {new Date(
            `${value}T12:00:00`
          ).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </span>

        <button
          type="button"
          onClick={() => onChange(localDate())}
          className="keton-serif text-[18px] italic text-zinc-300 hover:text-white"
        >
          today
        </button>
      </div>
    </div>
  )
}

function EmptyMessage({ children }) {
  return (
    <p className="border border-white/15 bg-black/70 px-5 py-9 text-xs text-zinc-400">
      {children}
    </p>
  )
}

function App() {
  const [view, setView] =
    useState('home')

  const [profileTab, setProfileTab] =
    useState('profile')

  const [films, setFilms] = useState(() => {
    const saved = readSaved(FILMS_KEY, [])
    return Array.isArray(saved) ? saved : []
  })

  const [activity, setActivity] = useState(() => {
    const saved = readSaved(ACTIVITY_KEY, [])
    const savedFilms = readSaved(FILMS_KEY, [])

    if (
      !Array.isArray(saved) ||
      !Array.isArray(savedFilms)
    ) {
      return []
    }

    const kept = new Set(
      savedFilms.map((film) => String(film.id))
    )

    return saved.filter(
      (event) =>
        event &&
        event.type !== 'removed' &&
        kept.has(String(event.id))
    )
  })

  const [diary, setDiary] =
    useState(readDiary)

  const [profile, setProfile] = useState(() => ({
    name: '',
    avatar: '',
    website: '',
    bio: '',
    ...readSaved(PROFILE_KEY, {}),
  }))

  const [topFour, setTopFour] = useState(() => {
    const saved = readSaved(TOP_FOUR_KEY, null)

    if (Array.isArray(saved)) {
      return saved
        .filter((film) => film && film.id)
        .slice(0, 4)
        .map(previewOf)
    }

    const savedFilms = readSaved(FILMS_KEY, [])

    return Array.isArray(savedFilms)
      ? savedFilms
          .filter((film) => film.favorite)
          .slice(0, 4)
          .map(previewOf)
      : []
  })

  const [editingTopFour, setEditingTopFour] =
    useState(false)

  const [dragVisual, setDragVisual] =
    useState(null)

  const dragRef = useRef(null)

  const [topSearch, setTopSearch] =
    useState('')

  const [topResults, setTopResults] =
    useState([])

  const [topSearchStatus, setTopSearchStatus] =
    useState('idle')

  const [topSearchError, setTopSearchError] =
    useState('')

  const [editingProfile, setEditingProfile] =
    useState(false)

  const [avatarError, setAvatarError] =
    useState('')

  const [catalog, setCatalog] = useState(() =>
    Object.fromEntries(
      Object.keys(CATALOG).map((kind) => [
        kind,
        {
          items: [],
          page: 0,
          totalPages: 1,
          status: 'idle',
          error: '',
        },
      ])
    )
  )

  const pendingCatalog = useRef(new Set())

  const [searchTerm, setSearchTerm] =
    useState('')

  const [searchResults, setSearchResults] =
    useState([])

  const [searchStatus, setSearchStatus] =
    useState('idle')

  const [searchError, setSearchError] =
    useState('')

  const [searchOpen, setSearchOpen] =
    useState(false)

  const [searchIndex, setSearchIndex] =
    useState(-1)

  const searchRef = useRef(null)
  const searchWrapRef = useRef(null)
  const avatarRef = useRef(null)
  const modalCloseRef = useRef(null)

  const [localQuery, setLocalQuery] =
    useState('')

  const [sortBy, setSortBy] =
    useState('recent')

  const [selected, setSelected] =
    useState(null)

  const [details, setDetails] =
    useState(null)

  const [detailsStatus, setDetailsStatus] =
    useState('idle')

  const [detailsError, setDetailsError] =
    useState('')

  const [
    expandedSynopsis,
    setExpandedSynopsis,
  ] = useState(false)

  const [logOpen, setLogOpen] =
    useState(false)

  const [editingEntryId, setEditingEntryId] =
    useState(null)

  const [logWithDate, setLogWithDate] =
    useState(true)

  const [logDate, setLogDate] =
    useState(localDate())

  const [logRating, setLogRating] =
    useState(0)

  const [logReview, setLogReview] =
    useState('')

  const [logError, setLogError] =
    useState('')

  // SAVE DATA
  useEffect(() => {
    localStorage.setItem(
      FILMS_KEY,
      JSON.stringify(films)
    )
  }, [films])

  useEffect(() => {
    localStorage.setItem(
      ACTIVITY_KEY,
      JSON.stringify(activity)
    )
  }, [activity])

  useEffect(() => {
    localStorage.setItem(
      TOP_FOUR_KEY,
      JSON.stringify(topFour)
    )
  }, [topFour])

  useEffect(() => {
    localStorage.setItem(
      DIARY_KEY,
      JSON.stringify(diary)
    )
  }, [diary])

  useEffect(() => {
    try {
      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(profile)
      )
    } catch {
      setAvatarError(
        'Profile could not be saved. Try a smaller photo.'
      )
    }
  }, [profile])

  // FONTS
  useEffect(() => {
    if (
      document.querySelector(
        'link[data-keton-fonts]'
      )
    ) {
      return
    }

    const link = document.createElement('link')

    link.rel = 'stylesheet'

    link.href =
      'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Cormorant+Garamond:wght@400;500;600&family=Mrs+Saint+Delafield&display=swap'

    link.dataset.ketonFonts = 'true'

    document.head.appendChild(link)
  }, [])

  // CATALOG
  async function loadCatalog(kind, page = 1) {
    if (pendingCatalog.current.has(kind)) {
      return
    }

    pendingCatalog.current.add(kind)

    setCatalog((previous) => ({
      ...previous,
      [kind]: {
        ...previous[kind],
        status: 'loading',
        error: '',
      },
    }))

    try {
      const config = CATALOG[kind]

      const data = await tmdb(
        config.path,
        {
          ...config.params,
          page: String(page),
        }
      )

      const incoming = (data.results || [])
        .map((movie, index) => ({
          ...previewOf(movie),
          rank:
            (page - 1) * 20 +
            index +
            1,
        }))
        .filter((movie) => movie.poster)

      setCatalog((previous) => {
        const earlier =
          page === 1
            ? []
            : previous[kind].items

        const seen = new Set(
          earlier.map((movie) => movie.id)
        )

        const appended = incoming.filter(
          (movie) => !seen.has(movie.id)
        )

        return {
          ...previous,
          [kind]: {
            items: [...earlier, ...appended],
            page,
            totalPages: Math.min(
              500,
              Math.max(
                1,
                Number(data.total_pages) || 1
              )
            ),
            status: 'ready',
            error: '',
          },
        }
      })
    } catch (error) {
      setCatalog((previous) => ({
        ...previous,
        [kind]: {
          ...previous[kind],
          status: 'error',
          error:
            error.message ||
            'Could not load films.',
        },
      }))
    } finally {
      pendingCatalog.current.delete(kind)
    }
  }

  useEffect(() => {
    loadCatalog('weekly')
    loadCatalog('now')
    loadCatalog('top')
  }, [])

  // SEARCH
  useEffect(() => {
    const term = searchTerm.trim()

    if (!term) {
      setSearchResults([])
      setSearchStatus('idle')
      setSearchError('')
      return
    }

    const controller = new AbortController()

    const timer = window.setTimeout(
      async () => {
        try {
          const data = await tmdb(
            '/search/movie',
            {
              query: term,
              include_adult: 'false',
            },
            controller.signal
          )

          if (!controller.signal.aborted) {
            setSearchResults(
              (data.results || [])
                .slice(0, 8)
                .map(previewOf)
            )

            setSearchStatus('ready')
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setSearchStatus('error')

            setSearchError(
              error.message || 'Search failed.'
            )
          }
        }
      },
      300
    )

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searchTerm])

  // TOP FOUR SEARCH
  useEffect(() => {
    const term = topSearch.trim()

    if (!editingTopFour || !term) {
      setTopResults([])
      setTopSearchStatus('idle')
      setTopSearchError('')
      return
    }

    const controller = new AbortController()

    const timer = window.setTimeout(
      async () => {
        try {
          const data = await tmdb(
            '/search/movie',
            {
              query: term,
              include_adult: 'false',
            },
            controller.signal
          )

          if (!controller.signal.aborted) {
            setTopResults(
              (data.results || [])
                .slice(0, 8)
                .map(previewOf)
            )

            setTopSearchStatus('ready')
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setTopSearchStatus('error')

            setTopSearchError(
              error.message || 'Search failed.'
            )
          }
        }
      },
      300
    )

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [topSearch, editingTopFour])

  useEffect(() => {
    const close = (event) => {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(
          event.target
        )
      ) {
        setSearchOpen(false)
      }
    }

    document.addEventListener(
      'pointerdown',
      close
    )

    return () =>
      document.removeEventListener(
        'pointerdown',
        close
      )
  }, [])

  // DETAILS
  useEffect(() => {
    if (!selected) {
      setDetails(null)
      setDetailsStatus('idle')
      setDetailsError('')
      return
    }

    const controller = new AbortController()

    setDetails(null)
    setDetailsStatus('loading')
    setDetailsError('')

    const load = async () => {
      try {
        const data = await tmdb(
          `/movie/${selected.id}`,
          {
            append_to_response: 'credits',
          },
          controller.signal
        )

        if (!controller.signal.aborted) {
          setDetails(data)
          setDetailsStatus('ready')
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setDetailsStatus('error')

          setDetailsError(
            error.message ||
            'Details unavailable.'
          )
        }
      }
    }

    load()

    return () => controller.abort()
  }, [selected?.id])

  useEffect(() => {
    if (!selected) return

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    const escape = (event) => {
      if (event.key === 'Escape') {
        setSelected(null)
      }
    }

    window.addEventListener('keydown', escape)

    return () => {
      document.body.style.overflow =
        previousOverflow

      window.removeEventListener(
        'keydown',
        escape
      )
    }
  }, [selected?.id])

  // NAVIGATION
  function navigate(next) {
    setView(next)
    setSelected(null)
    setSearchOpen(false)
    setLocalQuery('')
    setLogOpen(false)

    if (next === 'profile') {
      setProfileTab('profile')
    }

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  function profileNavigate(next) {
    setView('profile')
    setProfileTab(next)
    setLocalQuery('')
    setLogOpen(false)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  function openFilm(movie) {
    setSelected(previewOf(movie))
    setExpandedSynopsis(false)
    setLogOpen(false)
    setSearchOpen(false)
    setSearchTerm('')
    setSearchIndex(-1)
  }

  // COLLECTION
  function addFilm(movie) {
    if (
      films.some(
        (film) =>
          String(film.id) === String(movie.id)
      )
    ) {
      return
    }

    setFilms((previous) => [
      newFilm(movie),
      ...previous,
    ])
  }

  function changeFilm(id, changes) {
    setFilms((previous) =>
      previous.map((film) =>
        String(film.id) === String(id)
          ? { ...film, ...changes }
          : film
      )
    )
  }

  function markWatched(movie) {
    const existing = films.find(
      (film) =>
        String(film.id) === String(movie.id)
    )

    const wasWatched =
      Boolean(existing?.watched)

    if (
      wasWatched &&
      diary.some(
        (entry) =>
          String(entry.filmId) ===
          String(movie.id)
      )
    ) {
      window.alert(
        'Remove the Diary entries for this film before unmarking it as watched.'
      )
      return
    }

    if (existing) {
      changeFilm(movie.id, {
        watched: !wasWatched,
        ...(wasWatched
          ? { watchedAt: null }
          : {}),
        watchlist: wasWatched
          ? existing.watchlist
          : false,
      })
    } else {
      setFilms((previous) => [
        {
          ...newFilm(movie),
          watched: true,
        },
        ...previous,
      ])
    }
  }

  // WATCHLIST ACTIVITY
  function addWatchlistActivity(movie) {
    setActivity((previous) => [
      {
        ...previewOf(movie),
        type: 'watchlisted',
        at: new Date().toISOString(),
        eventId: `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`,
      },
      ...previous,
    ].slice(0, 400))
  }

  function toggleFilm(film, key) {
    const enabled = !film[key]

    changeFilm(film.id, {
      [key]: enabled,
    })

    if (key === 'watchlist' && enabled) {
      addWatchlistActivity(film)
    }
  }

  function addToWatchlist(movie) {
    const existing = films.find(
      (film) =>
        String(film.id) === String(movie.id)
    )

    if (existing) {
      if (!existing.watchlist) {
        toggleFilm(existing, 'watchlist')
      }
    } else {
      setFilms((previous) => [
        {
          ...newFilm(movie),
          watchlist: true,
        },
        ...previous,
      ])

      addWatchlistActivity(movie)
    }
  }

  function rateFilm(film, value) {
    const rating =
      Number(film.rating) === value
        ? 0
        : value

    changeFilm(film.id, {
      rating,
      ...(rating > 0
        ? { watched: true }
        : {}),
    })
  }

  // TOP FOUR
  function chooseTopFilm(movie) {
    setTopFour((previous) =>
      previous.length >= 4 ||
      previous.some(
        (film) => film.id === movie.id
      )
        ? previous
        : [...previous, previewOf(movie)]
    )
  }

  function removeTopFilm(id) {
    setTopFour((previous) =>
      previous.filter(
        (film) => film.id !== id
      )
    )
  }

  function moveTopFilm(from, to) {
    setTopFour((previous) => {
      if (
        from < 0 ||
        to < 0 ||
        from >= previous.length ||
        to >= previous.length ||
        from === to
      ) {
        return previous
      }

      const next = [...previous]
      const [film] = next.splice(from, 1)

      next.splice(to, 0, film)

      return next
    })
  }

  function startTopDrag(event, index) {
    if (
      event.pointerType === 'mouse' &&
      event.button !== 0
    ) {
      return
    }

    if (dragRef.current) return

    const slots = Array.from(
      document.querySelectorAll(
        '[data-keton-top-slot="filled"]'
      )
    )

    const centers = slots.map((element) => {
      const rectangle =
        element.getBoundingClientRect()

      return (
        rectangle.left +
        rectangle.width / 2
      )
    })

    dragRef.current = {
      pointerId: event.pointerId,
      from: index,
      over: index,
      startX: event.clientX,
      centers,
      active: false,
    }

    event.currentTarget.setPointerCapture(
      event.pointerId
    )
  }

  function updateTopDrag(event) {
    const drag = dragRef.current

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return
    }

    const dx =
      event.clientX - drag.startX

    if (!drag.active && Math.abs(dx) < 7) {
      return
    }

    drag.active = true

    let nearestIndex = drag.from
    let distance = Infinity

    drag.centers.forEach((center, index) => {
      const value = Math.abs(
        event.clientX - center
      )

      if (value < distance) {
        distance = value
        nearestIndex = index
      }
    })

    drag.over = nearestIndex

    setDragVisual({
      from: drag.from,
      over: nearestIndex,
      dx,
    })

    event.preventDefault()
  }

  function endTopDrag(
    event,
    canceled = false
  ) {
    const drag = dragRef.current

    if (
      !drag ||
      drag.pointerId !== event.pointerId
    ) {
      return
    }

    dragRef.current = null
    setDragVisual(null)

    if (
      event.currentTarget.hasPointerCapture?.(
        event.pointerId
      )
    ) {
      event.currentTarget.releasePointerCapture(
        event.pointerId
      )
    }

    if (
      !canceled &&
      drag.active &&
      drag.from !== drag.over
    ) {
      moveTopFilm(
        drag.from,
        drag.over
      )
    }
  }

  // LOG
  function startLog(movie, entry = null) {
    setSelected(previewOf(movie))
    setLogOpen(true)
    setLogWithDate(true)

    setEditingEntryId(
      entry?.entryId || null
    )

    setLogDate(
      entry?.date || localDate()
    )

    setLogRating(
      Math.max(
        0,
        Math.min(5, Number(movie.rating) || 0)
      )
    )

    setLogReview(movie.review || '')
    setLogError('')
    setSearchOpen(false)
  }

  function editLog(entry) {
    const film = films.find(
      (item) =>
        String(item.id) ===
        String(entry.filmId)
    )

    if (film) {
      startLog(film, entry)
    }
  }

  function saveLog() {
    if (!selected) return

    if (
      logWithDate &&
      !isValidDiaryDate(logDate)
    ) {
      setLogError(
        'Choose a valid date, today or earlier.'
      )
      return
    }

    const id = selected.id

    setFilms((previous) => {
      const exists = previous.some(
        (film) =>
          String(film.id) === String(id)
      )

      const changes = {
        watched: true,
        watchlist: false,
        rating: logRating,
        review: logReview,
      }

      if (exists) {
        return previous.map((film) =>
          String(film.id) === String(id)
            ? { ...film, ...changes }
            : film
        )
      }

      return [
        {
          ...newFilm(selected),
          ...changes,
        },
        ...previous,
      ]
    })

    if (editingEntryId) {
      if (logWithDate) {
        setDiary((previous) =>
          previous.map((entry) =>
            entry.entryId === editingEntryId
              ? {
                  ...entry,
                  date: logDate,
                }
              : entry
          )
        )
      } else {
        setDiary((previous) =>
          previous.filter(
            (entry) =>
              entry.entryId !== editingEntryId
          )
        )
      }
    } else if (logWithDate) {
      setDiary((previous) => [
        {
          entryId: `${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`,
          filmId: id,
          date: logDate,
          createdAt: new Date().toISOString(),
        },
        ...previous,
      ])
    }

    setLogOpen(false)
    setEditingEntryId(null)
  }

  function deleteLog() {
    if (
      !editingEntryId ||
      !window.confirm(
        'Delete this Diary entry?'
      )
    ) {
      return
    }

    setDiary((previous) =>
      previous.filter(
        (entry) =>
          entry.entryId !== editingEntryId
      )
    )

    setLogOpen(false)
    setEditingEntryId(null)
  }

  function removeFilm(film) {
    if (
      !window.confirm(
        'Remove this film from your collection?'
      )
    ) {
      return
    }

    setFilms((previous) =>
      previous.filter(
        (item) =>
          String(item.id) !== String(film.id)
      )
    )

    setActivity((previous) =>
      previous.filter(
        (event) =>
          String(event.id) !== String(film.id)
      )
    )

    setDiary((previous) =>
      previous.filter(
        (entry) =>
          String(entry.filmId) !== String(film.id)
      )
    )

    setTopFour((previous) =>
      previous.filter(
        (item) =>
          String(item.id) !== String(film.id)
      )
    )

    setSelected(null)
    setLogOpen(false)
  }

  function onSearchKey(event) {
    if (event.key === 'Escape') {
      setSearchOpen(false)
      searchRef.current?.blur()
      return
    }

    if (
      searchStatus !== 'ready' ||
      !searchResults.length
    ) {
      return
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()

      setSearchIndex((index) =>
        Math.min(
          index + 1,
          searchResults.length - 1
        )
      )
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()

      setSearchIndex((index) =>
        Math.max(index - 1, 0)
      )
    }

    if (event.key === 'Enter') {
      event.preventDefault()

      openFilm(
        searchResults[
          Math.max(0, searchIndex)
        ]
      )
    }
  }

  // PROFILE
  function updateProfile(field, value) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  function uploadAvatar(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (
      !file.type.startsWith('image/') ||
      file.size > 8 * 1024 * 1024
    ) {
      setAvatarError(
        'Choose an image smaller than 8 MB.'
      )
      return
    }

    setAvatarError('')

    const reader = new FileReader()

    reader.onload = () => {
      const image = new Image()

      image.onload = () => {
        const canvas =
          document.createElement('canvas')

        canvas.width = 220
        canvas.height = 220

        const context =
          canvas.getContext('2d')

        if (!context) return

        const size = Math.min(
          image.width,
          image.height
        )

        context.drawImage(
          image,
          (image.width - size) / 2,
          (image.height - size) / 2,
          size,
          size,
          0,
          0,
          220,
          220
        )

        updateProfile(
          'avatar',
          canvas.toDataURL(
            'image/jpeg',
            0.78
          )
        )
      }

      image.onerror = () =>
        setAvatarError(
          'Image could not be opened.'
        )

      image.src = String(reader.result)
    }

    reader.onerror = () =>
      setAvatarError(
        'Image could not be read.'
      )

    reader.readAsDataURL(file)
  }

  // PROFILE DATA
  const watched = films.filter(
    (film) => film.watched
  )

  const favorites = films.filter(
    (film) => film.favorite
  )

  const watchlist = films.filter(
    (film) => film.watchlist
  )

  const reviews = films.filter(
    (film) => film.review?.trim()
  )

  const diaryRows = useMemo(() => {
    const lookup = new Map(
      films.map((film) => [
        String(film.id),
        film,
      ])
    )

    return diary
      .map((entry) => ({
        entry,
        film: lookup.get(
          String(entry.filmId)
        ),
      }))
      .filter(
        (row) =>
          row.film &&
          isValidDiaryDate(row.entry.date)
      )
      .sort(
        (a, b) =>
          b.entry.date.localeCompare(
            a.entry.date
          ) ||
          (b.entry.createdAt || '').localeCompare(
            a.entry.createdAt || ''
          )
      )
  }, [diary, films])

  // DATED LOG + WATCHLIST TIMELINE
  const activityRows = useMemo(() => {
    const filmById = new Map(
      films.map((film) => [
        String(film.id),
        film,
      ])
    )

    const groups = new Map()

    function getGroup(film, day, timestamp) {
      const key = `${film.id}-${day}`

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          film,
          day,
          diary: false,
          watchlistedAt: null,
          timestamp,
        })
      }

      const group = groups.get(key)

      group.timestamp = Math.max(
        group.timestamp,
        timestamp
      )

      return group
    }

    for (const { entry, film } of diaryRows) {
      const timestamp = new Date(
        `${entry.date}T12:00:00`
      ).getTime()

      getGroup(
        film,
        entry.date,
        timestamp
      ).diary = true
    }

    for (const event of activity) {
      if (event?.type !== 'watchlisted') {
        continue
      }

      const film = filmById.get(
        String(event.id)
      )

      const when = new Date(event.at)

      if (
        !film ||
        Number.isNaN(when.getTime())
      ) {
        continue
      }

      const group = getGroup(
        film,
        localDate(when),
        when.getTime()
      )

      group.watchlistedAt = event.at
    }

    return [...groups.values()].sort(
      (a, b) =>
        b.timestamp - a.timestamp
    )
  }, [diaryRows, activity, films])

  const activityPosters = useMemo(() => {
    const seen = new Set()

    return activityRows
      .filter(({ film }) => {
        if (seen.has(film.id)) {
          return false
        }

        seen.add(film.id)
        return true
      })
      .slice(0, 4)
      .map(({ film }) => film)
  }, [activityRows])

  const visibleDiary = useMemo(() => {
    const query = localQuery
      .trim()
      .toLocaleLowerCase()

    const rows = diaryRows.filter(
      ({ film }) =>
        !query ||
        film.title
          .toLocaleLowerCase()
          .includes(query)
    )

    if (sortBy === 'title') {
      rows.sort((a, b) =>
        a.film.title.localeCompare(
          b.film.title
        )
      )
    }

    if (sortBy === 'year') {
      rows.sort((a, b) =>
        b.entry.date.localeCompare(
          a.entry.date
        )
      )
    }

    if (sortBy === 'rating') {
      rows.sort(
        (a, b) =>
          (Number(b.film.rating) || 0) -
          (Number(a.film.rating) || 0)
      )
    }

    return rows
  }, [diaryRows, localQuery, sortBy])

  const myFilms = useMemo(() => {
    let list = [...films]

    // PROFILE > FILMS shows only watched movies.
    if (profileTab === 'films') {
      list = list.filter(
        (film) => film.watched
      )
    }

    if (profileTab === 'watchlist') {
      list = list.filter(
        (film) => film.watchlist
      )
    }

    if (profileTab === 'favorites') {
      list = list.filter(
        (film) => film.favorite
      )
    }

    if (localQuery.trim()) {
      const query = localQuery
        .trim()
        .toLocaleLowerCase()

      list = list.filter((film) =>
        film.title
          .toLocaleLowerCase()
          .includes(query)
      )
    }

    if (sortBy === 'title') {
      list.sort((a, b) =>
        a.title.localeCompare(b.title)
      )
    }

    if (sortBy === 'year') {
      list.sort(
        (a, b) =>
          (Number(b.year) || 0) -
          (Number(a.year) || 0)
      )
    }

    if (sortBy === 'rating') {
      list.sort(
        (a, b) =>
          (Number(b.rating) || 0) -
          (Number(a.rating) || 0)
      )
    }

    return list
  }, [
    films,
    localQuery,
    profileTab,
    sortBy,
  ])

  const currentFilm = films.find(
    (film) =>
      String(film.id) ===
      String(selected?.id)
  )

  const modalFilm =
    currentFilm || selected

  const director =
    details?.credits?.crew?.find(
      (person) => person.job === 'Director'
    )

  const genres = details?.genres
    ?.map((genre) => genre.name)
    .join(' / ')

  const runtime = details?.runtime
    ? `${Math.floor(details.runtime / 60)}h ${
        details.runtime % 60
      }m`
    : null

  const synopsis = details?.overview || ''

  const shownSynopsis =
    expandedSynopsis ||
    synopsis.length <= 280
      ? synopsis
      : `${synopsis
          .slice(0, 280)
          .trimEnd()}...`

  const profileWebsite =
    /^https?:\/\//i.test(
      profile.website || ''
    )
      ? profile.website
      : null

  const catalogKey =
    view === 'films'
      ? 'top'
      : view

  const activeList =
    catalog[catalogKey]

  // PROFILE FILTERS
  function profileFilters() {
    return (
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          type="search"
          value={localQuery}
          onChange={(event) =>
            setLocalQuery(
              event.target.value
            )
          }
          placeholder="Filter your films..."
          aria-label="Filter your films"
          className="min-w-[150px] flex-1 border border-white/25 bg-black/80 px-3 py-2.5 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-white/70"
        />

        <select
          value={sortBy}
          onChange={(event) =>
            setSortBy(
              event.target.value
            )
          }
          aria-label="Sort films"
          className="border border-white/25 bg-black px-3 py-2.5 text-xs text-white"
        >
          <option value="recent">
            Recently added
          </option>

          <option value="title">
            Title A-Z
          </option>

          <option value="year">
            Release year
          </option>

          <option value="rating">
            Highest rated
          </option>
        </select>
      </div>
    )
  }

  function discoverShelf(kind) {
    const list = catalog[kind]

    return (
      <section
        className="mt-12 first:mt-0"
        key={kind}
      >
        <SectionHeading
          title={CATALOG[kind].title}
          onMore={() => navigate(kind)}
        />

        {list.status === 'loading' &&
        !list.items.length ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {Array.from(
              { length: 6 },
              (_, index) => (
                <div
                  key={index}
                  className="aspect-[2/3] animate-pulse border border-white/15 bg-white/5"
                />
              )
            )}
          </div>
        ) : list.items.length ? (
          <PosterGrid
            films={list.items}
            onOpen={openFilm}
            limit={6}
          />
        ) : (
          <EmptyMessage>
            {list.error ||
              'Films unavailable.'}
          </EmptyMessage>
        )}
      </section>
    )
  }

  return (
    <div className="keton-ui relative min-h-screen overflow-x-hidden bg-black text-white">
      <style>
        {`
          .keton-ui {
            font-family: 'DM Sans', Arial, sans-serif;
          }

          .keton-serif {
            font-family: 'Cormorant Garamond', Georgia, serif;
          }
        `}
      </style>

      {/* BACKGROUND */}
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 bg-contain bg-center bg-no-repeat opacity-75"
          style={{
            width: 'min(128vh, 128vw)',
            height: 'min(128vh, 128vw)',
            backgroundImage:
              "url('/keton-bg.webp')",
            maskImage:
              'radial-gradient(circle, black 29%, rgba(0,0,0,.95) 45%, transparent 76%)',
            WebkitMaskImage:
              'radial-gradient(circle, black 29%, rgba(0,0,0,.95) 45%, transparent 76%)',
          }}
        />
      </div>

      {/* FILM GRAIN */}
      <div
        className="pointer-events-none fixed inset-0 z-10 opacity-[.12]"
        aria-hidden="true"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative z-20">
        {/* LOGO */}
        <div className="flex justify-center pb-9 pt-12 sm:pb-11 sm:pt-14">
          <button
            type="button"
            onClick={() => navigate('home')}
            aria-label="keton home"
            className="block text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.12)]"
            style={{
              fontFamily:
                "'Mrs Saint Delafield', cursive",
              fontSize:
                'clamp(165px, 20vw, 255px)',
              lineHeight: '.78',
              paddingRight: '.15em',
            }}
          >
            keton
          </button>
        </div>

        {/* MAIN NAVIGATION */}
        <header className="sticky top-0 z-30 border-y border-white/25 bg-black/90 backdrop-blur-lg">
          <div className="mx-auto flex max-w-[1160px] flex-col px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-5 lg:px-6">
            <nav
              aria-label="Main navigation"
              className="flex justify-between gap-3 overflow-x-auto sm:justify-start sm:gap-8"
            >
              {[
                ['home', 'HOME'],
                ['films', 'FILMS'],
                ['profile', 'PROFILE'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  aria-current={
                    view === id
                      ? 'page'
                      : undefined
                  }
                  className={`shrink-0 border-b-2 px-1 py-4 text-[11px] font-medium tracking-[.12em] ${
                    view === id
                      ? 'border-white text-white'
                      : 'border-transparent text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* LIVE SEARCH */}
            <div
              ref={searchWrapRef}
              className="relative w-full pb-3 lg:w-[310px] lg:shrink-0 lg:pb-0"
            >
              <div className="flex h-10 items-center gap-3 border border-white/30 bg-black/80 px-3 text-white focus-within:border-white">
                <SearchIcon />

                <input
                  ref={searchRef}
                  type="search"
                  value={searchTerm}
                  autoComplete="off"
                  placeholder="Search films..."
                  aria-label="Search films"
                  onChange={(event) => {
                    setSearchTerm(
                      event.target.value
                    )

                    setSearchResults([])

                    setSearchStatus(
                      event.target.value.trim()
                        ? 'loading'
                        : 'idle'
                    )

                    setSearchError('')
                    setSearchIndex(-1)
                    setSearchOpen(true)
                  }}
                  onFocus={() =>
                    setSearchOpen(true)
                  }
                  onKeyDown={onSearchKey}
                  className="min-w-0 flex-1 border-0 bg-transparent text-xs text-white outline-none placeholder:text-zinc-500 focus:outline-none"
                />

                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('')
                      setSearchResults([])
                      searchRef.current?.focus()
                    }}
                    aria-label="Clear search"
                    className="text-zinc-300 hover:text-white"
                  >
                    ×
                  </button>
                )}
              </div>

              {searchOpen &&
                searchTerm.trim() && (
                  <div className="keton-scrollbar absolute inset-x-0 top-full z-50 mt-1 max-h-[min(420px,70vh)] overflow-y-auto border border-white/40 bg-[#090909] shadow-2xl shadow-black">
                    {searchStatus ===
                      'loading' && (
                      <p className="p-4 text-xs text-zinc-400">
                        Searching...
                      </p>
                    )}

                    {searchStatus ===
                      'error' && (
                      <p
                        role="alert"
                        className="p-4 text-xs text-red-300"
                      >
                        {searchError}
                      </p>
                    )}

                    {searchStatus ===
                      'ready' &&
                      !searchResults.length && (
                        <p className="p-4 text-xs text-zinc-400">
                          No results.
                        </p>
                      )}

                    {searchStatus ===
                      'ready' &&
                      searchResults.map(
                        (movie, index) => {
                          const added =
                            films.some(
                              (film) =>
                                film.id ===
                                movie.id
                            )

                          return (
                            <div
                              key={movie.id}
                              className={`flex items-center gap-2 border-b border-white/10 p-2 ${
                                searchIndex === index
                                  ? 'bg-white/15'
                                  : 'hover:bg-white/10'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  openFilm(movie)
                                }
                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                              >
                                <div className="h-[62px] w-[42px] shrink-0 overflow-hidden bg-black">
                                  <Poster film={movie} />
                                </div>

                                <span className="min-w-0 flex-1">
                                  <span className="keton-serif block truncate text-xl leading-5 text-white">
                                    {movie.title}
                                  </span>

                                  <span className="mt-1 block text-[11px] text-zinc-400">
                                    {movie.year}
                                  </span>
                                </span>
                              </button>

                              <button
                                type="button"
                                disabled={added}
                                onClick={() =>
                                  addFilm(movie)
                                }
                                className={`shrink-0 border px-2.5 py-2 text-[10px] ${
                                  added
                                    ? 'border-white/10 text-zinc-500'
                                    : 'border-white/40 hover:bg-white hover:text-black'
                                }`}
                              >
                                {added
                                  ? 'ADDED'
                                  : '+ ADD'}
                              </button>
                            </div>
                          )
                        }
                      )}
                  </div>
                )}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="mx-auto min-h-[70vh] max-w-[1160px] px-4 pb-24 pt-10 sm:px-6">
          {/* HOME */}
          {view === 'home' && (
            <>
              {discoverShelf('weekly')}
              {discoverShelf('now')}
            </>
          )}

          {/* FILM CATALOGUES */}
          {[
            'films',
            'weekly',
            'now',
          ].includes(view) && (
            <section>
              {view !== 'films' && (
                <button
                  type="button"
                  onClick={() =>
                    navigate('home')
                  }
                  className="mb-6 flex items-center gap-2 text-[10px] tracking-[.12em] text-zinc-400 hover:text-white"
                >
                  <ArrowIcon left />
                  BACK TO HOME
                </button>
              )}

              <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/25 pb-4">
                <div>
                  <h1 className="keton-serif text-4xl leading-none text-white sm:text-5xl">
                    {CATALOG[catalogKey].title}
                  </h1>

                  {catalogKey !== 'top' && (
                    <p className="mt-2 text-[10px] tracking-[.1em] text-zinc-500">
                      {catalogKey === 'weekly'
                        ? 'TRENDING OVER THE LAST SEVEN DAYS'
                        : 'CURRENT THEATRICAL RELEASES'}
                    </p>
                  )}
                </div>

                <span className="text-[11px] text-zinc-400">
                  {activeList.items.length} films shown
                </span>
              </div>

              {activeList.items.length ? (
                <PosterGrid
                  films={activeList.items}
                  onOpen={openFilm}
                  showTitle
                  showScore={
                    catalogKey === 'top'
                  }
                  ranked={
                    catalogKey === 'top'
                  }
                />
              ) : activeList.status ===
                'loading' ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {Array.from(
                    { length: 12 },
                    (_, index) => (
                      <div
                        key={index}
                        className="aspect-[2/3] animate-pulse border border-white/15 bg-white/5"
                      />
                    )
                  )}
                </div>
              ) : (
                <EmptyMessage>
                  {activeList.error ||
                    'Films unavailable.'}
                </EmptyMessage>
              )}

              {activeList.status === 'error' &&
                activeList.items.length > 0 && (
                  <p className="mt-5 text-center text-xs text-red-300">
                    {activeList.error}
                  </p>
                )}

              {activeList.status === 'error' && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      loadCatalog(
                        catalogKey,
                        activeList.page
                          ? activeList.page + 1
                          : 1
                      )
                    }
                    className="border border-white/40 px-6 py-3 text-[11px] text-white hover:bg-white hover:text-black"
                  >
                    RETRY
                  </button>
                </div>
              )}

              {activeList.page <
                activeList.totalPages &&
                activeList.status !==
                  'error' && (
                  <div className="mt-12 text-center">
                    <button
                      type="button"
                      disabled={
                        activeList.status ===
                        'loading'
                      }
                      onClick={() =>
                        loadCatalog(
                          catalogKey,
                          activeList.page +
                            1
                        )
                      }
                      className="border border-white/50 bg-black/75 px-9 py-3.5 text-[11px] tracking-[.14em] text-white hover:bg-white hover:text-black disabled:opacity-50"
                    >
                      {activeList.status ===
                      'loading'
                        ? 'LOADING...'
                        : 'LOAD MORE FILMS'}
                    </button>
                  </div>
                )}
            </section>
          )}

          {/* PROFILE */}
          {view === 'profile' && (
            <>
              {/* PROFILE HEADER */}
              <div className="flex flex-col gap-6 border-b border-white/20 pb-8 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() =>
                    avatarRef.current?.click()
                  }
                  aria-label="Change profile photo"
                  title="Change profile photo"
                  className="group relative h-[105px] w-[105px] shrink-0 overflow-hidden rounded-full border border-white/35 bg-zinc-900"
                >
                  {profile.avatar ? (
                    <img
                      src={profile.avatar}
                      alt="Profile avatar"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="keton-serif flex h-full w-full items-center justify-center text-6xl text-white">
                      {profile.name?.trim() ? (
  profile.name.trim().charAt(0).toUpperCase()
) : (
  <svg
    width="58"
    height="58"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#a1a1aa"
    strokeWidth="1.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c.5-4.5 3.2-7 8-7s7.5 2.5 8 7" />
  </svg>
)}
                    </span>
                  )}

                  <span className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-center text-[9px] text-white opacity-0 group-hover:opacity-100">
                    CHANGE
                  </span>
                </button>

                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={uploadAvatar}
                />

                <div className="min-w-0 flex-1">
                  {profile.name?.trim() && (
                    <h1 className="keton-serif break-words text-5xl leading-none sm:text-6xl">
                      {profile.name.trim()}
                    </h1>
                  )}

                  {profileWebsite && (
                    <a
                      href={profileWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block truncate text-xs text-zinc-400 hover:text-white"
                    >
                      {profile.website}
                    </a>
                  )}

                  {profile.bio?.trim() && (
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
                      {profile.bio}
                    </p>
                  )}
                </div>

                {/* ONLY FILMS COUNTER */}
                <button
                  type="button"
                  onClick={() =>
                    profileNavigate('films')
                  }
                  aria-label="View watched films"
                  title="View watched films"
                  className="group w-fit shrink-0 self-start border-b border-transparent pb-1 text-center transition-colors hover:border-white/50 sm:self-center"
                >
                  <span className="keton-serif block text-4xl leading-none text-white sm:text-5xl">
                    {watched.length}
                  </span>

                  <span className="mt-1 block text-[10px] tracking-[.12em] text-zinc-300 group-hover:text-white">
                    FILMS
                  </span>
                </button>
              </div>

              {/* EDIT PROFILE */}
              <div className="mt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setEditingProfile(
                      (value) => !value
                    )
                  }
                  className="border border-white/30 bg-black/70 px-4 py-2 text-[10px] tracking-[.12em] hover:bg-white hover:text-black"
                >
                  {editingProfile
                    ? 'DONE'
                    : 'EDIT PROFILE'}
                </button>

                {avatarError && (
                  <p className="text-xs text-red-300">
                    {avatarError}
                  </p>
                )}
              </div>

              {editingProfile && (
                <div className="mt-4 grid gap-4 border border-white/20 bg-black/80 p-5 sm:grid-cols-2">
                  <label className="text-[10px] tracking-[.12em] text-zinc-400">
                    DISPLAY NAME

                    <input
                      type="text"
                      maxLength={50}
                      value={profile.name || ''}
                      onChange={(event) =>
                        updateProfile(
                          'name',
                          event.target.value
                        )
                      }
                      className="mt-2 block w-full border border-white/25 bg-black p-3 text-sm text-white outline-none focus:border-white"
                    />
                  </label>

                  <label className="text-[10px] tracking-[.12em] text-zinc-400">
                    WEBSITE (https://...)

                    <input
                      type="url"
                      value={profile.website || ''}
                      onChange={(event) =>
                        updateProfile(
                          'website',
                          event.target.value
                        )
                      }
                      placeholder="https://..."
                      className="mt-2 block w-full border border-white/25 bg-black p-3 text-sm text-white outline-none focus:border-white"
                    />
                  </label>

                  <label className="text-[10px] tracking-[.12em] text-zinc-400 sm:col-span-2">
                    BIO

                    <textarea
                      rows={2}
                      maxLength={300}
                      value={profile.bio || ''}
                      onChange={(event) =>
                        updateProfile(
                          'bio',
                          event.target.value
                        )
                      }
                      className="mt-2 block w-full resize-y border border-white/25 bg-black p-3 text-sm text-white outline-none focus:border-white"
                    />
                  </label>
                </div>
              )}

              {/* PROFILE NAVIGATION */}
              <nav
                aria-label="Profile navigation"
                className="keton-scrollbar mt-7 flex gap-5 overflow-x-auto border-y border-white/25 sm:gap-7"
              >
                {PROFILE_TABS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      profileNavigate(id)
                    }
                    aria-current={
                      profileTab === id
                        ? 'page'
                        : undefined
                    }
                    className={`shrink-0 border-b-2 px-1 py-3.5 text-[11px] tracking-[.08em] ${
                      profileTab === id
                        ? 'border-white text-white'
                        : 'border-transparent text-zinc-400 hover:text-white'
                    }`}
                  >
                    {id.toUpperCase()}
                  </button>
                ))}
              </nav>

              {/* PROFILE OVERVIEW */}
              {profileTab === 'profile' && (
                <>
                  {/* TOP FOUR */}
                  <section className="mt-9 max-w-[800px]">
                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/25 pb-3">
                      <h2 className="text-[11px] font-medium tracking-[.16em] text-zinc-100">
                        FAVORITE FILMS
                      </h2>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingTopFour(
                            (value) => !value
                          )

                          setDragVisual(null)
                          dragRef.current = null
                        }}
                        className="keton-serif text-[21px] italic font-normal leading-none text-zinc-400 transition-colors hover:text-white"
                        aria-label={
                          editingTopFour
                            ? 'Finish editing Top Four'
                            : 'Edit Top Four'
                        }
                      >
                        {editingTopFour
                          ? 'done'
                          : 'edit'}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
                      {Array.from(
                        { length: 4 },
                        (_, index) => {
                          const film = topFour[index]

                          const isDragging =
                            dragVisual?.from === index

                          const isTarget =
                            dragVisual?.over === index &&
                            dragVisual?.from !== index

                          return (
                            <div
                              key={
                                film?.id ??
                                `empty-${index}`
                              }
                              data-keton-top-slot={
                                film
                                  ? 'filled'
                                  : 'empty'
                              }
                              className="relative min-w-0"
                            >
                              {film ? (
                                editingTopFour ? (
                                  <button
                                    type="button"
                                    aria-label={`Hold and drag ${film.title} to reorder`}
                                    title="Hold and drag to reorder"
                                    onPointerDown={(event) =>
                                      startTopDrag(
                                        event,
                                        index
                                      )
                                    }
                                    onPointerMove={
                                      updateTopDrag
                                    }
                                    onPointerUp={(event) =>
                                      endTopDrag(event)
                                    }
                                    onPointerCancel={(event) =>
                                      endTopDrag(
                                        event,
                                        true
                                      )
                                    }
                                    onKeyDown={(event) => {
                                      if (
                                        event.key === 'ArrowLeft'
                                      ) {
                                        event.preventDefault()

                                        moveTopFilm(
                                          index,
                                          index - 1
                                        )
                                      }

                                      if (
                                        event.key === 'ArrowRight'
                                      ) {
                                        event.preventDefault()

                                        moveTopFilm(
                                          index,
                                          index + 1
                                        )
                                      }
                                    }}
                                    style={{
                                      touchAction: 'none',
                                      transform: isDragging
                                        ? `translateX(${dragVisual.dx}px) scale(1.04)`
                                        : undefined,
                                      zIndex: isDragging
                                        ? 40
                                        : undefined,
                                      cursor: isDragging
                                        ? 'grabbing'
                                        : 'grab',
                                      userSelect: 'none',
                                    }}
                                    className={`relative block aspect-[2/3] w-full select-none overflow-hidden border bg-black shadow-black ${
                                      isTarget
                                        ? 'border-white ring-2 ring-white/70'
                                        : isDragging
                                          ? 'border-white shadow-2xl'
                                          : 'border-white/30'
                                    }`}
                                  >
                                    <Poster film={film} />

                                    {isDragging && (
                                      <span className="pointer-events-none absolute inset-0 border-2 border-white/60" />
                                    )}
                                  </button>
                                ) : (
                                  <FilmPoster
                                    film={film}
                                    onOpen={openFilm}
                                  />
                                )
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingTopFour(true)
                                  }
                                  aria-label={`Choose favorite film number ${index + 1}`}
                                  className="flex aspect-[2/3] w-full items-center justify-center border border-dashed border-white/30 bg-black/55 text-3xl font-light text-zinc-500 hover:border-white/75 hover:text-white"
                                >
                                  +
                                </button>
                              )}

                              {editingTopFour && film && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeTopFilm(film.id)
                                  }
                                  className="mt-2 block w-full border-b border-white/15 py-1 text-center text-[10px] tracking-[.08em] text-zinc-400 hover:text-white"
                                >
                                  REMOVE
                                </button>
                              )}
                            </div>
                          )
                        }
                      )}
                    </div>

                    {/* TOP FOUR EDITOR */}
                    {editingTopFour && (
                      <div className="mt-6 border border-white/20 bg-black/85 p-4 sm:p-5">
                        <div className="mb-4 flex flex-wrap justify-between gap-2 text-[10px] tracking-[.12em] text-zinc-400">
                          <span>
                            HOLD AND DRAG TO REORDER
                          </span>

                          <span>
                            {topFour.length} / 4
                          </span>
                        </div>

                        <input
                          type="search"
                          autoComplete="off"
                          value={topSearch}
                          onChange={(event) => {
                            setTopSearch(
                              event.target.value
                            )

                            setTopSearchStatus(
                              event.target.value.trim()
                                ? 'loading'
                                : 'idle'
                            )

                            setTopResults([])
                          }}
                          placeholder="Search any film to add..."
                          aria-label="Search films for Top Four"
                          className="mb-4 w-full border border-white/25 bg-black px-3 py-3 text-xs text-white outline-none placeholder:text-zinc-500 focus:border-white/70"
                        />

                        {topFour.length === 4 && (
                          <p className="mb-4 text-[11px] text-zinc-400">
                            All four slots are filled.
                            Remove one to select another film.
                          </p>
                        )}

                        {topSearchStatus === 'loading' && (
                          <p className="mb-3 text-xs text-zinc-400">
                            Searching...
                          </p>
                        )}

                        {topSearchStatus === 'error' && (
                          <p
                            role="alert"
                            className="mb-3 text-xs text-red-300"
                          >
                            {topSearchError}
                          </p>
                        )}

                        {topSearchStatus === 'ready' &&
                          !topResults.length && (
                            <p className="mb-3 text-xs text-zinc-400">
                              No results found.
                            </p>
                          )}

                        {topSearch.trim() &&
                        topResults.length ? (
                          <div className="max-h-[320px] overflow-y-auto border-t border-white/15">
                            {topResults.map((movie) => {
                              const selectedTop =
                                topFour.some(
                                  (film) =>
                                    film.id === movie.id
                                )

                              return (
                                <div
                                  key={movie.id}
                                  className="flex items-center gap-3 border-b border-white/15 py-2"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openFilm(movie)
                                    }
                                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                  >
                                    <div className="h-[63px] w-[42px] shrink-0 overflow-hidden border border-white/10">
                                      <Poster film={movie} />
                                    </div>

                                    <span className="min-w-0">
                                      <span className="keton-serif block truncate text-xl leading-5 text-white">
                                        {movie.title}
                                      </span>

                                      <span className="text-[10px] text-zinc-400">
                                        {movie.year}
                                      </span>
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={
                                      selectedTop ||
                                      topFour.length === 4
                                    }
                                    onClick={() =>
                                      chooseTopFilm(movie)
                                    }
                                    className="shrink-0 border border-white/40 px-3 py-2 text-[10px] text-white hover:bg-white hover:text-black disabled:border-white/10 disabled:text-zinc-600 disabled:hover:bg-transparent"
                                  >
                                    {selectedTop
                                      ? 'SELECTED'
                                      : '+ ADD'}
                                  </button>
                                </div>
                              )
                            })}
                          </div>
                        ) : films.length ? (
                          <div>
                            <p className="mb-3 text-[10px] tracking-[.12em] text-zinc-400">
                              YOUR COLLECTION
                            </p>

                            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                              {films
                                .slice(0, 10)
                                .map((film) => {
                                  const selectedTop =
                                    topFour.some(
                                      (item) =>
                                        item.id === film.id
                                    )

                                  return (
                                    <button
                                      key={film.id}
                                      type="button"
                                      disabled={
                                        selectedTop ||
                                        topFour.length === 4
                                      }
                                      onClick={() =>
                                        chooseTopFilm(film)
                                      }
                                      className="group min-w-0 text-left disabled:opacity-45"
                                    >
                                      <div className="aspect-[2/3] overflow-hidden border border-white/20 group-hover:border-white">
                                        <Poster film={film} />
                                      </div>

                                      <span className="mt-1 block truncate text-[10px] text-zinc-300">
                                        {selectedTop
                                          ? '✓ '
                                          : '+ '}
                                        {film.title}
                                      </span>
                                    </button>
                                  )
                                })}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-400">
                            Search for a film above to add it
                            to your Top Four.
                          </p>
                        )}
                      </div>
                    )}
                  </section>

                  {/* PROFILE CONTENT */}
                  <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-12">
                    <div className="min-w-0">
                      {/* RECENT ACTIVITY */}
                      <section>
                        <SectionHeading
                          title="RECENT ACTIVITY"
                          onMore={() =>
                            profileNavigate('activity')
                          }
                        />

                        {activityPosters.length ? (
                          <div className="grid grid-cols-4 gap-3">
                            {activityPosters.map((film) => (
                              <FilmPoster
                                key={film.id}
                                film={film}
                                onOpen={openFilm}
                              />
                            ))}
                          </div>
                        ) : (
                          <p className="py-5 text-xs text-zinc-400">
                            Dated logs and watchlist additions
                            will appear here.
                          </p>
                        )}
                      </section>

                      {/* ACTIVITY LOG */}
                      <section className="mt-10">
                        <SectionHeading
                          title="ACTIVITY LOG"
                          onMore={() =>
                            profileNavigate('activity')
                          }
                        />

                        {activityRows.length ? (
                          activityRows
                            .slice(0, 4)
                            .map((group) => (
                              <ActivityRow
                                key={group.key}
                                group={group}
                                onOpen={openFilm}
                                username={profile.name}
                              />
                            ))
                        ) : (
                          <p className="py-5 text-xs text-zinc-400">
                            No activity yet.
                          </p>
                        )}
                      </section>

                      {/* RECENT REVIEWS */}
                      <section className="mt-10">
                        <SectionHeading
                          title="RECENT REVIEWS"
                          onMore={() =>
                            profileNavigate('diary')
                          }
                        />

                        {reviews.length ? (
                          reviews
                            .slice(0, 4)
                            .map((film) => (
                              <DiaryRow
                                key={film.id}
                                film={film}
                                onOpen={openFilm}
                              />
                            ))
                        ) : (
                          <p className="py-5 text-xs text-zinc-400">
                            No reviews yet.
                          </p>
                        )}
                      </section>
                    </div>

                    {/* PROFILE SIDEBAR */}
                    <aside className="min-w-0 space-y-9">
                      {/* WATCHLIST */}
                      <section>
                        <SectionHeading
                          title="WATCHLIST"
                          onMore={() =>
                            profileNavigate('watchlist')
                          }
                        />

                        {watchlist.length ? (
                          <div className="grid grid-cols-4 gap-2">
                            {watchlist
                              .slice(0, 4)
                              .map((film) => (
                                <FilmPoster
                                  key={film.id}
                                  film={film}
                                  onOpen={openFilm}
                                />
                              ))}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-400">
                            Your watchlist is empty.
                          </p>
                        )}
                      </section>

                      {/* DIARY */}
                      <section>
                        <SectionHeading
                          title="DIARY"
                          onMore={() =>
                            profileNavigate('diary')
                          }
                        />

                        {diaryRows.length ? (
                          diaryRows
                            .slice(0, 4)
                            .map(({ entry, film }) => (
                              <button
                                key={entry.entryId}
                                type="button"
                                onClick={() =>
                                  openFilm(film)
                                }
                                className="flex w-full items-center gap-3 border-b border-white/15 py-2 text-left hover:bg-white/5"
                              >
                                <div className="h-[56px] w-[38px] shrink-0 overflow-hidden border border-white/20">
                                  <Poster film={film} />
                                </div>

                                <span className="min-w-0">
                                  <span className="keton-serif block truncate text-xl leading-5 text-white">
                                    {film.title}
                                  </span>

                                  <span className="text-[10px] text-zinc-400">
                                    {new Date(
                                      `${entry.date}T12:00:00`
                                    ).toLocaleDateString(
                                      'en-GB',
                                      {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                      }
                                    )}
                                  </span>
                                </span>
                              </button>
                            ))
                        ) : (
                          <p className="text-xs text-zinc-400">
                            No dated films yet.
                          </p>
                        )}
                      </section>

                      {/* STATS SIDEBAR */}
                      <section>
                        <SectionHeading title="STATS" />

                        {[
                          ['Films', films.length],
                          ['Watched', watched.length],
                          ['Reviews', reviews.length],
                          ['Watchlist', watchlist.length],
                          ['Favorites', favorites.length],
                          ['Diary', diaryRows.length],
                        ].map(([label, number]) => (
                          <div
                            key={label}
                            className="flex justify-between border-b border-white/15 py-2.5 text-xs"
                          >
                            <span className="text-zinc-400">
                              {label}
                            </span>

                            <span>{number}</span>
                          </div>
                        ))}
                      </section>
                    </aside>
                  </div>
                </>
              )}

              {/* ACTIVITY PAGE */}
              {profileTab === 'activity' && (
                <section className="mt-9 max-w-[760px]">
                  <SectionHeading title="ACTIVITY" />

                  {activityRows.length ? (
                    activityRows.map((group) => (
                      <ActivityRow
                        key={group.key}
                        group={group}
                        onOpen={openFilm}
                        username={profile.name}
                      />
                    ))
                  ) : (
                    <EmptyMessage>
                      No activity yet. Dated logs and
                      watchlist additions will appear here.
                    </EmptyMessage>
                  )}
                </section>
              )}

              {/* PERSONAL FILM PAGES */}
              {[
                'films',
                'diary',
                'watchlist',
                'favorites',
              ].includes(profileTab) && (
                <section className="mt-9">
                  <div className="mb-6 flex items-end justify-between border-b border-white/20 pb-3">
                    <h2 className="keton-serif text-4xl text-white">
                      {profileTab.toUpperCase()}
                    </h2>

                    <span className="text-xs text-zinc-400">
                      {profileTab === 'diary'
                        ? visibleDiary.length
                        : myFilms.length}{' '}
                      films
                    </span>
                  </div>

                  {profileFilters()}

                  {profileTab === 'diary' ? (
                    visibleDiary.length ? (
                      <div className="border-t border-white/15 bg-black/50">
                        {visibleDiary.map(
                          ({ entry, film }) => (
                            <DiaryRow
                              key={entry.entryId}
                              entry={entry}
                              film={film}
                              onOpen={openFilm}
                              onEdit={editLog}
                            />
                          )
                        )}
                      </div>
                    ) : (
                      <EmptyMessage>
                        No dated Diary entries match
                        your filters.
                      </EmptyMessage>
                    )
                  ) : myFilms.length ? (
                    <PosterGrid
                      films={myFilms}
                      onOpen={openFilm}
                      showTitle
                    />
                  ) : (
                    <EmptyMessage>
                      No films match your filters.
                    </EmptyMessage>
                  )}
                </section>
              )}
            </>
          )}
        </main>

        {/* TMDB ATTRIBUTION */}
        <footer className="border-t border-white/20 bg-black/85 px-5 py-6 text-center text-[10px] leading-relaxed text-zinc-500">
          Film data and images provided by TMDB.
          This product uses the TMDB API but is not
          endorsed or certified by TMDB.
        </footer>
      </div>

      {/* FILM DETAILS */}
      {modalFilm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              setSelected(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${modalFilm.title} details`}
            className="keton-scrollbar max-h-[94vh] w-full max-w-[860px] overflow-y-auto border border-white/30 bg-[#080808] shadow-2xl shadow-black"
          >
            <div className="flex items-center justify-between border-b border-white/20 px-5 py-3 sm:px-7">
              <span className="text-[10px] tracking-[.17em] text-zinc-400">
                FILM DETAILS
              </span>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="border border-white/25 p-2 text-white hover:bg-white/10"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="p-5 sm:p-7">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-[185px_minmax(0,1fr)] sm:gap-8">
                <div className="mx-auto aspect-[2/3] w-[180px] overflow-hidden border border-white/20 bg-black sm:mx-0 sm:w-full">
                  <Poster film={modalFilm} />
                </div>

                <div className="min-w-0">
                  <h2 className="keton-serif text-5xl leading-none text-white sm:text-6xl">
                    {modalFilm.title}
                  </h2>

                  <p className="mt-2 text-xs text-zinc-400">
                    {modalFilm.year}
                    {runtime
                      ? ` / ${runtime}`
                      : ''}
                  </p>

                  {detailsStatus ===
                    'loading' && (
                    <p className="mt-5 text-xs text-zinc-400">
                      Loading film details...
                    </p>
                  )}

                  {detailsStatus ===
                    'error' && (
                    <p className="mt-5 text-xs text-red-300">
                      {detailsError}
                    </p>
                  )}

                  {details && (
                    <>
                      <div className="mt-5 grid grid-cols-1 gap-4 border-y border-white/20 py-4 text-sm sm:grid-cols-2">
                        <div>
                          <p className="mb-1 text-[10px] tracking-[.12em] text-zinc-400">
                            DIRECTOR
                          </p>

                          <p className="keton-serif text-xl">
                            {director?.name ||
                              'Unknown'}
                          </p>
                        </div>

                        <div>
                          <p className="mb-1 text-[10px] tracking-[.12em] text-zinc-400">
                            GENRE
                          </p>

                          <p className="keton-serif text-xl">
                            {genres ||
                              'Unknown'}
                          </p>
                        </div>
                      </div>

                      <p className="mb-2 mt-5 text-[10px] tracking-[.12em] text-zinc-400">
                        SYNOPSIS
                      </p>

                      <p className="keton-serif whitespace-pre-wrap text-[21px] leading-6 text-zinc-200">
                        {shownSynopsis ||
                          'No synopsis available.'}
                      </p>

                      {synopsis.length > 280 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSynopsis(
                              (value) => !value
                            )
                          }
                          className="mt-2 border-b border-white/60 pb-1 text-[10px] tracking-[.1em]"
                        >
                          {expandedSynopsis
                            ? 'READ LESS'
                            : 'READ MORE'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* LOG EDITOR */}
              {logOpen && (
                <div className="mt-7 border border-white/30 bg-[#111] p-5 sm:p-6">
                  <div className="mb-5 flex items-center justify-between border-b border-white/20 pb-3">
                    <h3 className="keton-serif text-3xl text-white">
                      {editingEntryId
                        ? 'Edit diary entry'
                        : 'Log this film'}
                    </h3>

                    <button
                      type="button"
                      onClick={() =>
                        setLogOpen(false)
                      }
                      aria-label="Close log editor"
                      className="text-sm text-zinc-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  <label className="flex cursor-pointer items-center gap-3 text-sm text-zinc-200">
                    <input
                      type="checkbox"
                      checked={logWithDate}
                      onChange={(event) => {
                        setLogWithDate(
                          event.target.checked
                        )
                        setLogError('')
                      }}
                      className="accent-white"
                    />

                    Add to your diary
                  </label>

                  {logWithDate ? (
                    <div className="mt-5 text-[11px] tracking-[.1em] text-zinc-400">
                      WATCHED ON

                      <DiaryCalendar
                        value={logDate}
                        onChange={(date) => {
                          setLogDate(date)
                          setLogError('')
                        }}
                      />
                    </div>
                  ) : (
                    <p className="mt-4 text-xs text-zinc-400">
                      Watched without a date — this
                      won't appear in Diary or Activity.
                    </p>
                  )}

                  <p className="mb-2 mt-5 text-[10px] tracking-[.1em] text-zinc-400">
                    RATING (OPTIONAL)
                  </p>

                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(
                      (number) => (
                        <button
                          key={number}
                          type="button"
                          onClick={() =>
                            setLogRating(
                              (previous) =>
                                previous === number
                                  ? 0
                                  : number
                            )
                          }
                          aria-label={`Rate ${number} stars`}
                          className="text-3xl text-white"
                        >
                          {number <= logRating
                            ? '★'
                            : '☆'}
                        </button>
                      )
                    )}
                  </div>

                  <label
                    className="mb-2 mt-5 block text-[10px] tracking-[.1em] text-zinc-400"
                    htmlFor="keton-log-review"
                  >
                    REVIEW (OPTIONAL)
                  </label>

                  <textarea
                    id="keton-log-review"
                    rows={3}
                    value={logReview}
                    onChange={(event) =>
                      setLogReview(
                        event.target.value
                      )
                    }
                    placeholder="Write a review..."
                    className="keton-scrollbar w-full resize-y border border-white/30 bg-black p-3 text-sm text-white outline-none focus:border-white"
                  />

                  {logError && (
                    <p
                      role="alert"
                      className="mt-3 text-xs text-red-300"
                    >
                      {logError}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    {editingEntryId ? (
                      <button
                        type="button"
                        onClick={deleteLog}
                        className="border-b border-white/30 pb-1 text-[10px] tracking-[.1em] text-zinc-400 hover:text-white"
                      >
                        DELETE DIARY ENTRY
                      </button>
                    ) : (
                      <span />
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLogOpen(false)
                        }
                        className="border border-white/30 px-5 py-2.5 text-[10px] tracking-[.1em] text-white"
                      >
                        CANCEL
                      </button>

                      <button
                        type="button"
                        onClick={saveLog}
                        className="border border-white bg-white px-7 py-2.5 text-[10px] tracking-[.1em] text-black hover:bg-zinc-200"
                      >
                        SAVE
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* FILM ARCHIVE */}
              <div className="mt-8 border-t border-white/25 pt-6">
                {currentFilm ? (
                  <>
                    <h3 className="keton-serif text-3xl text-white">
                      Your archive
                    </h3>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-pressed={Boolean(
                          currentFilm.watched
                        )}
                        onClick={() =>
                          markWatched(currentFilm)
                        }
                        className={`border px-4 py-3 text-[10px] tracking-[.1em] ${
                          currentFilm.watched
                            ? 'border-white bg-white text-black'
                            : 'border-white/40 text-white hover:border-white'
                        }`}
                      >
                        ◉ WATCHED
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          startLog(currentFilm)
                        }
                        className="border border-white/60 px-4 py-3 text-[10px] tracking-[.1em] text-white hover:bg-white hover:text-black"
                      >
                        + LOG
                      </button>

                      {[
                        'watchlist',
                        'favorite',
                      ].map((key) => (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={Boolean(
                            currentFilm[key]
                          )}
                          onClick={() =>
                            toggleFilm(
                              currentFilm,
                              key
                            )
                          }
                          className={`border px-4 py-3 text-[10px] tracking-[.1em] ${
                            currentFilm[key]
                              ? 'border-white bg-white text-black'
                              : 'border-white/40 text-white hover:border-white'
                          }`}
                        >
                          {key.toUpperCase()}
                        </button>
                      ))}
                    </div>

                    <div className="mt-6">
                      <p className="mb-2 text-[10px] tracking-[.12em] text-zinc-400">
                        YOUR RATING
                      </p>

                      <div
                        className="flex gap-2"
                        role="group"
                        aria-label="Your rating"
                      >
                        {[1, 2, 3, 4, 5].map(
                          (value) => (
                            <button
                              type="button"
                              key={value}
                              onClick={() =>
                                rateFilm(
                                  currentFilm,
                                  value
                                )
                              }
                              aria-label={`${value} out of 5 stars`}
                              aria-pressed={
                                Number(
                                  currentFilm.rating
                                ) === value
                              }
                              className="text-3xl text-white hover:scale-110"
                            >
                              {value <=
                              Number(
                                currentFilm.rating
                              )
                                ? '★'
                                : '☆'}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="mt-6">
                      <label
                        htmlFor="keton-review"
                        className="mb-2 block text-[10px] tracking-[.12em] text-zinc-400"
                      >
                        YOUR REVIEW
                      </label>

                      <textarea
                        id="keton-review"
                        rows={4}
                        value={
                          currentFilm.review || ''
                        }
                        onChange={(event) =>
                          changeFilm(
                            currentFilm.id,
                            {
                              review:
                                event.target.value,
                            }
                          )
                        }
                        placeholder="Write a review..."
                        className="keton-scrollbar w-full resize-y border border-white/30 bg-black p-3 text-sm leading-relaxed text-white outline-none placeholder:text-zinc-500 focus:border-white"
                      />
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          removeFilm(currentFilm)
                        }
                        className="border-b border-zinc-500 pb-1 text-[10px] tracking-[.12em] text-zinc-400 hover:text-white"
                      >
                        REMOVE FILM
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setSelected(null)
                        }
                        className="border border-white bg-white px-8 py-3 text-[11px] tracking-[.12em] text-black hover:bg-zinc-200"
                      >
                        DONE
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs text-zinc-400">
                      Not in your collection.
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          addFilm(modalFilm)
                        }
                        className="border border-white/50 px-4 py-3 text-[10px] tracking-[.1em] text-white hover:bg-white hover:text-black"
                      >
                        + ADD
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          markWatched(modalFilm)
                        }
                        className="border border-white/50 px-4 py-3 text-[10px] tracking-[.1em] text-white hover:bg-white hover:text-black"
                      >
                        ◉ WATCHED
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          addToWatchlist(modalFilm)
                        }
                        className="border border-white/50 px-4 py-3 text-[10px] tracking-[.1em] text-white hover:bg-white hover:text-black"
                      >
                        + WATCHLIST
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          startLog(modalFilm)
                        }
                        className="border border-white bg-white px-5 py-3 text-[10px] tracking-[.1em] text-black hover:bg-zinc-200"
                      >
                        + LOG
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App

