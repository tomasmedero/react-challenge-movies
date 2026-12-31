import { ChangeEvent, KeyboardEvent, useEffect, useId, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAPISearch, isRestrictedSearchQuery } from '../helpers/getAPISearch'
import { TitleInfo } from '../types/types'

type Props = {
  id: string
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  placeholder: string
  className: string
}

export function SearchSuggestions({ id, value, onChange, placeholder, className }: Props) {
  const listId = useId()
  const navigate = useNavigate()
  const { key } = useLocation()
  const [focusKey, setFocusKey] = useState<string>()
  const [dismissed, setDismissed] = useState(false)
  const [active, setActive] = useState(-1)
  const [response, setResponse] = useState<{ query: string; titles: TitleInfo[] }>()
  const query = value.trim().replace(/\s+/g, ' ')
  const eligible = focusKey === key && !dismissed && query.length >= 2 && !isRestrictedSearchQuery(query)
  const titles = eligible && response?.query === query ? response.titles : []
  const expanded = titles.length > 0

  useEffect(() => {
    if (!eligible) return
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const { results } = await getAPISearch({ searchQuery: query, signal: controller.signal })
        if (controller.signal.aborted) return
        const unique = new Map(results.map((title) => [`${title.media_type}:${title.id}`, title]))
        setResponse({ query, titles: Array.from(unique.values()).slice(0, 5) })
      } catch {
        if (!controller.signal.aborted) setResponse({ query, titles: [] })
      }
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [eligible, query])

  const select = (title: TitleInfo) => {
    setDismissed(true)
    setActive(-1)
    navigate(`/card/${title.media_type}/${title.id}`)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && eligible) {
      event.preventDefault()
      setDismissed(true)
      setActive(-1)
    } else if (expanded && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const index = event.key === 'ArrowDown'
        ? (active + 1) % titles.length
        : (active <= 0 ? titles.length - 1 : active - 1)
      setActive(index)
      document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter' && titles[active]) {
      event.preventDefault()
      select(titles[active])
    }
  }

  return (
    <>
      <input id={id} type='search' role='combobox' aria-autocomplete='list'
        aria-expanded={expanded} aria-controls={expanded ? listId : undefined}
        aria-activedescendant={expanded && titles[active] ? `${listId}-${active}` : undefined}
        value={value} placeholder={placeholder} autoComplete='off' className={className}
        onFocus={() => { setFocusKey(key); setDismissed(false) }}
        onBlur={() => { setFocusKey(undefined); setActive(-1) }}
        onChange={(event) => { setDismissed(false); setActive(-1); onChange(event) }}
        onKeyDown={handleKeyDown}
      />
      {expanded && (
        <ul id={listId} role='listbox' aria-label='Sugerencias de búsqueda'
          className='absolute inset-x-0 top-full z-50 mt-2 max-h-[min(20rem,45dvh)] overflow-y-auto overscroll-contain rounded-xl border border-slate-700 bg-slate-950 p-1 text-left shadow-2xl shadow-black/50'>
          {titles.map((title, index) => (
            <li key={`${title.media_type}:${title.id}`} id={`${listId}-${index}`}
              role='option' aria-selected={active === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(title)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-800 ${active === index ? 'bg-slate-800' : ''}`}>
              <img src={title.posterUrl.replace('/t/p/w500/', '/t/p/w92/')} alt=''
                className='aspect-[2/3] w-8 flex-none rounded object-cover'
                onError={(event) => {
                  if (!event.currentTarget.src.endsWith('/posterWhite.jpg')) event.currentTarget.src = '/posterWhite.jpg'
                }} />
              <div className='min-w-0'>
                <p className='truncate text-sm font-semibold text-slate-100'>{title.name}</p>
                <p className='text-xs text-slate-400'>
                  {title.media_type === 'movie' ? 'Película' : 'Serie'} · {title.releaseDate?.slice(0, 4) || 'Sin año'}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
