import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getAPITrending } from '../helpers'
import { TitleInfo } from '../types/types'
import { Poster } from './Poster'

const rowPositions = new Map<string, number>()

interface CarouselProps {
  searchType: string
  title: string
  className?: string
  period?: 'day' | 'week'
  ranked?: boolean
  releaseOrder?: 'asc' | 'desc'
  loadTitles?: (page: number) => Promise<TitleInfo[]>
  moreTo?: string
}

const getRatingColorClass = (rating: number) => {
  if (rating >= 8) return 'bg-emerald-400 text-emerald-950'
  if (rating >= 6) return 'bg-amber-300 text-amber-950'
  if (rating > 0) return 'bg-rose-400 text-rose-950'
  return 'bg-slate-700 text-slate-200'
}

export const CarouselComponent = ({ searchType, title, className, period, ranked, loadTitles, releaseOrder, moreTo }: CarouselProps) => {
  const [titles, setTitles] = useState<TitleInfo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [limit, setLimit] = useState(ranked ? 10 : 16)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [expanding, setExpanding] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const generation = useRef({ active: false })
  const { key } = useLocation()
  const positionKey = `${key}:${title}`
  const carouselRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointerId: number; x: number; left: number; moved: boolean }>()
  const suppressClick = useRef(false)

  useLayoutEffect(() => {
    if (!isLoading && carouselRef.current) {
      carouselRef.current.scrollLeft = rowPositions.get(positionKey) || 0
    }
  }, [isLoading, positionKey])

  const scrollCarousel = (direction: 'previous' | 'next') => {
    const carousel = carouselRef.current
    if (!carousel) return

    const distance = Math.max(280, carousel.clientWidth * 0.75)
    carousel.scrollBy({
      left: direction === 'next' ? distance : -distance,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  useEffect(() => {
    const requestState = { active: true }
    generation.current = requestState
    setPage(1)
    setLimit(ranked ? 10 : 16)
    setHasMore(true)
    setExpanding(false)
    setMoreError(false)

    setIsLoading(true)
    setError(false)
    const request = loadTitles ? loadTitles(1) : getAPITrending({ searchType, period })
    request
      .then((data) => {
        if (requestState.active) setTitles(uniqueTitles(data))
      })
      .catch(() => { if (requestState.active) setError(true) })
      .finally(() => {
        if (requestState.active) setIsLoading(false)
      })

    return () => {
      requestState.active = false
    }
  }, [searchType, period, ranked, loadTitles, attempt])

  async function showMore() {
    if (limit < titles.length) {
      setLimit(limit + 10)
      return
    }
    const current = generation.current
    setExpanding(true)
    setMoreError(false)
    try {
      const nextPage = page + 1
      const data = await (loadTitles ? loadTitles(nextPage) : getAPITrending({ searchType, period, page: nextPage }))
      if (!current.active) return
      const combined = uniqueTitles([...titles, ...data])
      if (releaseOrder) {
        combined.sort((a, b) => (releaseOrder === 'asc' ? 1 : -1) *
          (a.releaseDate || '').localeCompare(b.releaseDate || ''))
      }
      setTitles(combined)
      setPage(nextPage)
      setHasMore(nextPage < 5)
      setLimit(limit + 10)
    } catch {
      if (current.active) setMoreError(true)
    } finally {
      if (current.active) setExpanding(false)
    }
  }

  return (
    <section className={className} aria-label={title} aria-busy={isLoading || expanding}>
      <div className='mb-3 flex items-center justify-between gap-2 border-b border-slate-800 pb-3 sm:mb-4 sm:gap-4'>
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
          <h2 className='text-lg font-extrabold leading-tight tracking-tight text-white sm:text-2xl'>{title}</h2>
          {moreTo ? (
            <Link to={moreTo} aria-label={`Ver más de ${title}`} className='inline-flex min-h-11 sm:min-h-[32px] items-center whitespace-nowrap rounded-full border border-slate-700 px-3 text-xs font-semibold text-cyan-200 hover:border-cyan-500/60 hover:bg-slate-800 focus-visible:outline focus-visible:outline-cyan-400'>
              Ver más <span aria-hidden='true' className='ml-1'>→</span>
            </Link>
          ) : !isLoading && !error && (hasMore || limit < titles.length) && (
            <button type='button' disabled={expanding} onClick={showMore}
              className='min-h-11 sm:min-h-[32px] whitespace-nowrap rounded-full border border-slate-700 px-3 text-xs font-semibold text-cyan-200 hover:border-cyan-500/60 hover:bg-slate-800 focus-visible:outline focus-visible:outline-cyan-400 disabled:opacity-50'>
              {expanding ? 'Cargando…' : 'Ver más'}
            </button>
          )}
          {moreError && <span role='status' className='text-xs text-rose-300'>No se pudieron cargar más títulos.</span>}
        </div>
        {!isLoading && !error && titles.length > 1 && <div className='flex shrink-0 items-center gap-1 sm:gap-2'>
          <button
            type='button'
            onClick={() => scrollCarousel('previous')}
            aria-label={`Ver títulos anteriores en ${title}`}
            className='grid h-11 w-11 sm:h-10 sm:w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-xl text-slate-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400'
          >
            <span aria-hidden='true'>‹</span>
          </button>
          <button
            type='button'
            onClick={() => scrollCarousel('next')}
            aria-label={`Ver más títulos en ${title}`}
            className='grid h-11 w-11 sm:h-10 sm:w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-xl text-slate-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400'
          >
            <span aria-hidden='true'>›</span>
          </button>
        </div>}
      </div>

      {error ? (
        <p role='status' className='text-slate-300'>No pudimos cargar esta sección. <button className='text-cyan-300 underline' onClick={() => setAttempt(attempt + 1)}>Reintentar</button></p>
      ) : !isLoading && titles.length === 0 ? (
        <p className='text-slate-300'>Todavía no hay títulos para mostrar.</p>
      ) : <div
        ref={carouselRef}
        className='no-scrollbar flex cursor-grab snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-1 pb-4 pt-1 focus-visible:outline focus-visible:outline-cyan-400 sm:gap-5'
        tabIndex={0}
        aria-label={title}
        onScroll={(event) => {
          if (isLoading) return
          if (rowPositions.size >= 150 && !rowPositions.has(positionKey)) {
            const oldest = rowPositions.keys().next().value
            if (oldest !== undefined) rowPositions.delete(oldest)
          }
          rowPositions.set(positionKey, event.currentTarget.scrollLeft)
        }}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          suppressClick.current = false
          if (event.pointerType !== 'mouse' || event.button !== 0) return
          drag.current = { pointerId: event.pointerId, x: event.clientX, left: event.currentTarget.scrollLeft, moved: false }
        }}
        onPointerMove={(event) => {
          const start = drag.current
          if (!start || start.pointerId !== event.pointerId) return
          if (event.buttons !== 1) { drag.current = undefined; return }
          const delta = event.clientX - start.x
          if (!start.moved && Math.abs(delta) < 7) return
          const row = event.currentTarget
          if (!start.moved) {
            start.moved = true
            suppressClick.current = true
            row.setPointerCapture(event.pointerId)
            row.dataset.dragging = 'true'
          }
          row.scrollLeft = start.left - delta
        }}
        onPointerLeave={() => { if (!drag.current?.moved) drag.current = undefined }}
        onPointerUp={(event) => {
          drag.current = undefined
          delete event.currentTarget.dataset.dragging
        }}
        onLostPointerCapture={(event) => {
          drag.current = undefined
          delete event.currentTarget.dataset.dragging
        }}
        onPointerCancel={(event) => {
          drag.current = undefined
          suppressClick.current = false
          delete event.currentTarget.dataset.dragging
        }}
        onClickCapture={(event) => {
          if (!suppressClick.current || event.detail === 0) return
          event.preventDefault()
          event.stopPropagation()
          suppressClick.current = false
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            scrollCarousel(event.key === 'ArrowRight' ? 'next' : 'previous')
          }
        }}
      >
        {isLoading
          ? Array.from({ length: 6 }, (_, index) => (
              <div key={index} className='w-[clamp(124px,39vw,168px)] flex-none motion-safe:animate-pulse sm:w-48'>
                <div className='aspect-[2/3] rounded-2xl bg-slate-800' />
                <div className='mt-3 h-4 rounded bg-slate-800' />
              </div>
            ))
          : titles.slice(0, limit).map(({ id, posterUrl, name, rating, media_type, releaseDay }, index) => (
              <article key={`${media_type}-${id}`} className='group w-[clamp(124px,39vw,168px)] flex-none snap-start sm:w-48'>
                <Link to={`/card/${media_type}/${id}`} className='block focus:outline-none'>
                  <div className='relative aspect-[2/3] overflow-hidden rounded-2xl bg-slate-800 shadow-xl shadow-black/20 ring-1 ring-white/10 motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:-translate-y-1 group-hover:ring-cyan-400/60 group-focus-within:ring-2 group-focus-within:ring-cyan-400'>
                    <Poster id={id} mediaType={media_type} src={posterUrl} />
                    <div className='absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/90 to-transparent' />
                    <span className={`absolute right-2 top-2 rounded-lg px-2 py-1 text-xs font-black shadow ${getRatingColorClass(Number(rating))}`}>
                      {Number(rating) === 0 ? '—' : Number(rating).toFixed(1)}
                    </span>
                  </div>
                  {ranked && <p className='mt-3 text-xs font-bold uppercase tracking-widest text-cyan-300'>Puesto {index + 1}</p>}
                  <h3 className={`${ranked ? 'mt-1' : 'mt-3'} line-clamp-2 text-sm font-bold leading-5 text-slate-100 transition group-hover:text-cyan-300 sm:text-base`}>{name}</h3>
                  <p className='mt-1 text-xs text-slate-400'>{releaseDay || 'Fecha por confirmar'}</p>
                </Link>
              </article>
            ))}
      </div>}
    </section>
  )
}

function uniqueTitles(titles: TitleInfo[]) {
  return Array.from(new Map(titles.map((title) => [`${title.media_type}:${title.id}`, title])).values())
}
