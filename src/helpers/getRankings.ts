import { getAPIMedia } from './getAPIMedia'
import { getAPITrending } from './getAPITrending'
import { getWatchProviders } from './getTitleById'
import { TitleInfo } from '../types/types'

export const rankingCountries = [
  { id: 'JP', name: 'Japón', netflix: 'japan' },
  { id: 'KR', name: 'Corea del Sur', netflix: 'south-korea' },
  { id: 'US', name: 'Estados Unidos', netflix: 'united-states' },
  { id: 'ES', name: 'España', netflix: 'spain' },
  { id: 'AR', name: 'Argentina', netflix: 'argentina' },
]

export async function getRanking(type: 'movie' | 'tv', country: string, platform: string, page: number) {
  if (!country && !platform) return getAPITrending({ searchType: type, page })

  const regions = country ? [country] : rankingCountries.map(({ id }) => id)
  const results = await Promise.all(regions.map((region) => getAPIMedia({
    typeMedia: type,
    page,
    discover: {
      include_adult: 'false',
      sort_by: 'popularity.desc',
      watch_region: region,
      with_watch_monetization_types: 'flatrate',
      'vote_count.gte': '10',
      ...(platform ? { with_watch_providers: platform } : {}),
    },
  })))

  if (country && !platform) {
    const titles = results[0]
    const available: TitleInfo[] = []
    for (let offset = 0; offset < titles.length; offset += 5) {
      const batch = await Promise.all(titles.slice(offset, offset + 5).map(async (title) =>
        (await getWatchProviders(title.id, type, undefined, country)).flatrate.length ? title : null
      ))
      for (const title of batch) if (title) available.push(title)
    }
    return available
  }
  return results.flat().sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
}
