import { useEffect, useState } from 'react'
import { TitleInfo } from '../types/types'
import { TitleCard } from '../components/TitleCard'
import { useParams } from 'react-router-dom'
import { getAPIMedia } from '../helpers'
import { useTypeSearch } from '../hooks/useTypeSearch'
import { loadMovieReleases } from '../helpers/movieReleases'

export const TypeMediaPage = () => {
  const [titles, setTitles] = useState<TitleInfo[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  const { typeSearch, typeMedia } = useParams()

  const { pageTitle } = useTypeSearch(typeSearch)


  useEffect(() => {
    let active = true
    async function fetchTitles() {
      setIsLoading(true)
      setHasError(false)
      try {
        const data = typeMedia === 'movie' && (typeSearch === 'upcoming' || typeSearch === 'streaming')
          ? (await Promise.all([loadMovieReleases(typeSearch), loadMovieReleases(typeSearch, 2)])).flat()
          : await getAPIMedia({ typeSearch, typeMedia })
        if (typeSearch === 'upcoming' || typeSearch === 'streaming') {
          data.sort((a, b) => (typeSearch === 'upcoming' ? 1 : -1) *
            (a.releaseDate || '').localeCompare(b.releaseDate || ''))
        }
        if (active) setTitles(Array.from(new Map(data.map((title) => [title.id, title])).values()))
      } catch {
        if (active) setHasError(true)
      } finally {
        if (active) setIsLoading(false)
      }
    }

    fetchTitles()
    return () => { active = false }
  }, [typeMedia, typeSearch])

  return (
    <main className='min-h-[calc(100vh-4rem)] bg-slate-950 px-4 py-10 sm:px-6 lg:px-8'>
      <div className='mx-auto max-w-7xl'>
        <p className='text-sm font-bold uppercase tracking-[0.2em] text-cyan-300'>Catálogo</p>
        <h1 className='mb-8 mt-2 text-3xl font-black text-slate-100 sm:text-5xl'>{pageTitle}</h1>
        {isLoading ? (
          <div className='grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5'>
            {Array.from({ length: 10 }, (_, index) => (
              <div key={index} className='animate-pulse'>
                <div className='aspect-[2/3] rounded-2xl bg-slate-800' />
                <div className='mt-3 h-4 rounded bg-slate-800' />
              </div>
            ))}
          </div>
        ) : hasError ? (
          <p role='status' className='text-slate-300'>No pudimos cargar esta colección.</p>
        ) : (
          titles.length ? <TitleCard titles={titles} /> : <p role='status'>No hay títulos disponibles en esta colección.</p>
        )}
      </div>
    </main>
  )
}
