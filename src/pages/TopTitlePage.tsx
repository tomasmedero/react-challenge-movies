import { useCallback, useState } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { CarouselComponent } from '../components/CarouselComponent'
import { getRanking, rankingCountries } from '../helpers/getRankings'
import { rankingPlatforms } from '../helpers/platforms'
import { countryCode } from '../helpers/countryCode'
import { RootState } from '../store/store'

const controlClass = 'mt-1.5 block h-11 w-full min-w-0 truncate rounded-lg border border-slate-700 bg-slate-950 px-2 text-base text-slate-100 sm:text-sm focus-visible:outline focus-visible:outline-cyan-400 sm:px-3'
const countries = new Map([
  ...Object.entries(countryCode).map(([name, id]) => [id, name] as const),
  ...rankingCountries.map(({ id, name }) => [id, name] as const),
])

export const TopTitlePage = () => {
  const [params, setParams] = useSearchParams()
  const selectedCountry = useSelector((state: RootState) => state.country.name)
  const countryName = selectedCountry && countryCode[selectedCountry] ? selectedCountry : 'Argentina'
  const defaultCountry = countryCode[countryName]
  const [temporaryCountry, setTemporaryCountry] = useState<{ country: string; defaultCountry: string }>()
  const country = temporaryCountry?.defaultCountry === defaultCountry ? temporaryCountry.country : defaultCountry
  const market = rankingCountries.find(({ id }) => id === country)
  const provider = rankingPlatforms.find(({ id }) => id === params.get('plataforma'))
  const platform = provider?.id || ''
  const loadMovies = useCallback((page: number) => getRanking('movie', country, platform, page), [country, platform])
  const loadSeries = useCallback((page: number) => getRanking('tv', country, platform, page), [country, platform])

  function changePlatform(value: string) {
    const next = new URLSearchParams(params)
    next.delete('pais')
    if (value) next.set('plataforma', value)
    else next.delete('plataforma')
    setParams(next, { replace: true })
  }

  return (
    <main className='mx-auto max-w-7xl px-3 py-5 sm:py-8 sm:px-6 lg:px-8'>
      <h1 className='text-3xl font-black text-white sm:text-4xl'>Tendencias</h1>
      <div className='mb-8 mt-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-3 sm:p-5'>
      <div className='grid max-w-lg grid-cols-2 gap-3'>
        <label className='min-w-0 text-sm font-semibold text-slate-300'>
          País
          <select className={controlClass} value={country}
            onChange={(event) => setTemporaryCountry({ country: event.target.value, defaultCountry })}>
            <option value=''>Global</option>
            {Array.from(countries, ([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className='min-w-0 text-sm font-semibold text-slate-300'>
          Plataforma
          <select className={controlClass} value={platform} onChange={(event) => changePlatform(event.target.value)}>
            <option value=''>Todas las plataformas</option>
            {rankingPlatforms.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      </div>
      <p className='mt-3 max-w-2xl text-xs leading-relaxed text-slate-400 sm:text-sm' aria-live='polite'>
        {country || platform
          ? 'Estimación basada en popularidad de TMDB y disponibilidad por suscripción. No mide audiencia.'
          : 'Tendencias globales de la semana según TMDB.'}
        {platform === '8' && (
          <> <a className='text-cyan-300 underline' href={`https://www.netflix.com/tudum/top10${market ? '/' + market.netflix : ''}`}>Top 10 oficial de Netflix</a>.</>
        )}
      </p>
      </div>
      <div className='space-y-10'>
        <CarouselComponent searchType='movie' title='Películas' ranked loadTitles={loadMovies} />
        <CarouselComponent searchType='tv' title='Series' ranked loadTitles={loadSeries} />
      </div>
    </main>
  )
}
