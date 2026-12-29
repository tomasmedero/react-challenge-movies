import { FlatRateProps, TitleInfo } from '../types/types'
import { countryCode } from './countryCode'
import { getTMDB } from './tmdbCache'
import { isOriginalPlatform } from './platforms'

type Props = {
  id: number
  typeMedia: string
  countryName?: string
}

type ProviderCountry = {
  link?: string
  flatrate?: FlatRateProps[]
}

export async function getRegionalReleaseDate(id: number, region: string, upcoming: boolean, today: string) {
  const url = `https://api.themoviedb.org/3/movie/${id}/release_dates`
  const data = await getTMDB<{ results: { iso_3166_1: string; release_dates: { type: number; release_date: string }[] }[] }>(url, options)
  const releases = data.results.find(({ iso_3166_1 }) => iso_3166_1 === region)?.release_dates || []
  const theatrical = releases.filter(({ type }) => type === 2 || type === 3)
  const dates = (theatrical.length ? theatrical : releases.filter(({ type }) => type === 4))
    .map(({ release_date }) => release_date.slice(0, 10)).sort()
  const released = dates.filter((date) => date <= today)
  return upcoming ? dates[0] : released[released.length - 1] || dates[0]
}

const options = {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization:
        'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI0NWVmZWE5YmY0ZDE2YTI4MjUyM2MzN2IzMGNiNTY0MyIsInN1YiI6IjY0ZjdkMzFkNGNjYzUwMDEzODhkMTUzYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.h-99PXOZw4FE5uFD613iE26WD81LEeycSyirgNJ99OQ',
    },
  }

export const getWatchProviders = async (id: number, typeMedia: string, countryName?: string, market?: string) => {
  const url = `https://api.themoviedb.org/3/${typeMedia}/${id}/watch/providers`
  const data = await getTMDB<{ results?: Record<string, ProviderCountry> }>(url, options)
  const region = market || countryCode[countryName || 'Argentina'] || 'AR'
  const availability = data.results?.[region]
  return {
    link: availability?.link,
    flatrate: Array.from(new Map((availability?.flatrate || [])
      .filter(({ provider_name }) => isOriginalPlatform(provider_name, region))
      .map((provider) => [provider.provider_name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/^hbomax$/, 'max').replace(/^amazonprimevideo$/, 'primevideo'), provider])).values()),
  }
}

type TitleDetails = {
  id: number
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview?: string
  poster_path?: string
  backdrop_path?: string
  release_date?: string
  first_air_date?: string
  vote_average: number
  number_of_seasons?: number
  number_of_episodes?: number
  next_episode_to_air?: TitleInfo['nextEpisode']
  runtime?: number
  genres?: TitleInfo['genres']
}

export const getTitleById = async ({
  id,
  typeMedia,
  countryName,
}: Props): Promise<TitleInfo | null> => {
  const url = `https://api.themoviedb.org/3/${typeMedia}/${id}?language=es-ES`

  try {
    const [data, providers] = await Promise.all([
      getTMDB<TitleDetails>(url, options),
      getWatchProviders(id, typeMedia, countryName),
    ])
    const isMovie = typeMedia === 'movie'
    const releaseDate = isMovie ? data.release_date : data.first_air_date

    return {
      id: data.id,
      name: (isMovie ? data.title : data.name) || 'Sin título',
      originalName: (isMovie ? data.original_title : data.original_name) || '',
      description: data.overview || 'Sin descripción disponible.',
      posterUrl: data.poster_path
        ? `https://image.tmdb.org/t/p/w500/${data.poster_path}`
        : '/posterWhite.jpg',
      backdropUrl: data.backdrop_path
        ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`
        : undefined,
      releaseDay: releaseDate ? Number(releaseDate.slice(0, 4)) : '',
      rating: Number(data.vote_average.toFixed(1)),
      seasons: isMovie ? undefined : data.number_of_seasons,
      episodes: isMovie ? undefined : data.number_of_episodes,
      nextEpisode: isMovie ? undefined : data.next_episode_to_air,
      runtime: isMovie ? data.runtime : undefined,
      genres: data.genres,
      watchProviderLink: providers.link || '',
      watchProviderFlatrate: providers.flatrate || [],
      media_type: typeMedia,
      programType: isMovie ? 'Película' : 'Serie TV',
    }
  } catch (error) {
    console.error('No se pudieron cargar los datos del título:', error)
    return null
  }
}
