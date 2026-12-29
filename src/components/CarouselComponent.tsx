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
  loadTitles?: () => Promise<TitleInfo[]>
}

const getRatingColorClass = (rating: number) => {
  if (rating >= 8) return 'bg-emerald-400 text-emerald-950'
  if (rating >= 6) return 'bg-amber-300 text-amber-950'
  if (rating > 0) return 'bg-rose-400 text-rose-950'
  return 'bg-slate-700 text-slate-200'
}

export const CarouselComponent = ({ searchType, title, className, period, ranked, loadTitles }: CarouselProps) => {
  const [titles, setTitles] = useState<TitleInfo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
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
    let isActive = true

    setIsLoading(true)
    setError(false)
    const request = loadTitles ? loadTitles() : getAPITrending({ searchType, period })
    request
      .then((data) => {
        if (isActive) setTitles(data.slice(0, ranked ? 10 : 16))
      })
      .catch(() => { if (isActive) setError(true) })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })

    return () => {
      isActive = false
    }
  }, [searchType, period, ranked, loadTitles, attempt])

  return (
    <section className={className}>
      <div className='mb-5 flex items-end justify-between gap-4'>
        <div>
          <h2 className='text-xl font-extrabold text-white sm:text-3xl'>{title}</h2>
        </div>
        {!isLoading && !error && titles.length > 1 && <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={() => scrollCarousel('previous')}
            aria-label={`Ver títulos anteriores en ${title}`}
            className='grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-xl text-slate-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400'
          >
            <span aria-hidden='true'>‹</span>
          </button>
          <button
            type='button'
            onClick={() => scrollCarousel('next')}
            aria-label={`Ver más títulos en ${title}`}
            className='grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-xl text-slate-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/10 hover:text-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400'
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
        className='no-scrollbar flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto pb-4 pt-1 sm:gap-5'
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
          if (event.pointerType !== 'mouse' || event.button !== 0) return
          suppressClick.current = false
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
              <div key={index} className='w-36 flex-none animate-pulse sm:w-48'>
                <div className='aspect-[2/3] rounded-2xl bg-slate-800' />
                <div className='mt-3 h-4 rounded bg-slate-800' />
              </div>
            ))
          : titles.map(({ id, posterUrl, name, rating, media_type, releaseDay }, index) => (
              <article key={`${media_type}-${id}`} className='group w-36 flex-none snap-start sm:w-48'>
                <Link to={`/card/${media_type}/${id}`} className='block focus:outline-none'>
                  <div className='relative aspect-[2/3] overflow-hidden rounded-2xl bg-slate-800 shadow-xl shadow-black/20 ring-1 ring-white/10 motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:-translate-y-1 group-hover:ring-cyan-400/60 group-focus-within:ring-2 group-focus-within:ring-cyan-400'>
                    <Poster id={id} mediaType={media_type} src={posterUrl} />
                    <div className='absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/90 to-transparent' />
                    <span className={`absolute right-2 top-2 rounded-lg px-2 py-1 text-xs font-black shadow ${getRatingColorClass(Number(rating))}`}>
                      {Number(rating) === 0 ? 'Sin puntaje' : <><span aria-hidden='true'>★ </span><span className='sr-only'>Puntaje </span>{Number(rating).toFixed(1)}/10</>}
                    </span>
                  </div>
                  {ranked && <p className='mt-3 text-xs font-bold uppercase tracking-widest text-cyan-300'>Puesto {index + 1}</p>}
                  <h3 className={`${ranked ? 'mt-1' : 'mt-3'} line-clamp-2 text-sm font-bold leading-5 text-slate-100 transition group-hover:text-cyan-300 sm:text-base`}>{name}</h3>
                  <p className='mt-1 text-xs text-slate-500'>{releaseDay || 'Fecha por confirmar'}</p>
                </Link>
              </article>
            ))}
      </div>}
    </section>
  )
}
