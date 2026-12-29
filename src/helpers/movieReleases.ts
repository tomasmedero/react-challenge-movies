import { getAPIMedia } from './getAPIMedia'
import { getRegionalReleaseDate, getWatchProviders } from './getTitleById'
import { TitleInfo } from '../types/types'

export async function loadMovieReleases(kind: 'now_playing' | 'upcoming' | 'streaming', page = 1) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date())
  const typeSearch = kind === 'streaming' ? 'now_playing' : kind
  const lists = await Promise.all([
    getAPIMedia({ typeSearch, typeMedia: 'movie', region: 'AR', page }),
    ...(kind === 'now_playing' ? [getAPIMedia({ typeSearch: 'upcoming', typeMedia: 'movie', region: 'AR', page })] : []),
  ])
  const titles = Array.from(new Map(lists.flat().map((title) => [title.id, title])).values())
  const results: TitleInfo[] = []
  for (let offset = 0; offset < titles.length; offset += 5) {
    const batch = await Promise.all(titles.slice(offset, offset + 5).map(async (title) => {
      const localDate = await getRegionalReleaseDate(title.id, 'AR', kind === 'upcoming', today)
      if (!localDate && kind !== 'streaming' && (title.voteCount || 0) < 25 && (title.popularity || 0) < 15) return
      const date = localDate || title.releaseDate
      if (!date || (kind === 'upcoming' ? date <= today : date > today)) return
      if (kind === 'streaming' && !(await getWatchProviders(title.id, 'movie', 'Argentina')).flatrate.length) return
      return { ...title, releaseDate: date, releaseDay: new Date(`${date}T12:00:00`).toLocaleDateString('es-AR') }
    }))
    for (const title of batch) if (title) results.push(title)
  }
  return results.sort((a, b) => kind === 'upcoming'
    ? (a.releaseDate || '').localeCompare(b.releaseDate || '')
    : (b.releaseDate || '').localeCompare(a.releaseDate || ''))
}
