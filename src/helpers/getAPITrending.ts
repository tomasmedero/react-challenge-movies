//API
// eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI0NWVmZWE5YmY0ZDE2YTI4MjUyM2MzN2IzMGNiNTY0MyIsInN1YiI6IjY0ZjdkMzFkNGNjYzUwMDEzODhkMTUzYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.h-99PXOZw4FE5uFD613iE26WD81LEeycSyirgNJ99OQ

import { SearchData, TitleInfo } from '../types/types'
import { getTMDB } from './tmdbCache'

//Poster
//https://image.tmdb.org/t/p/w500/[PosterLink]

type Props = {
  searchType: string
  period?: 'day' | 'week'
  page?: number
}

export const getAPITrending = async (props: Props): Promise<TitleInfo[]> => {
  const { searchType, period = 'week', page = 1 } = props

  const url = `https://api.themoviedb.org/3/trending/${searchType}/${period}?language=es-ES&page=${page}`
  const options = {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization:
        'Bearer eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI0NWVmZWE5YmY0ZDE2YTI4MjUyM2MzN2IzMGNiNTY0MyIsInN1YiI6IjY0ZjdkMzFkNGNjYzUwMDEzODhkMTUzYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.h-99PXOZw4FE5uFD613iE26WD81LEeycSyirgNJ99OQ',
    },
  }

  const data = await getTMDB<{ results: SearchData[] }>(url, options)

  const titleData: TitleInfo[] = data.results
    .filter(
      (title: SearchData) =>
        !title.adult &&
        (searchType !== 'all' ||
          title.media_type === 'movie' ||
          title.media_type === 'tv')
    )
    .map((title: SearchData) => {
    let name, originalName, releaseDay, programType, rating, posterUrl

    const { id, overview: description } = title

    const media_type = title.media_type ? title.media_type : searchType

    function formatDate(dateString: string): string {
      const [year, month, day] = dateString.split('-');
      // Convertir el día a número sin ceros a la izquierda
      const dayNumber = parseInt(day, 10);
      
      // Array de nombres de meses en español
      const monthNames = [
        'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
        'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
      ];
      
      // Restar 1 porque los meses en JavaScript van de 0 a 11
      const monthName = monthNames[parseInt(month, 10) - 1];
      
      return `${dayNumber} ${monthName} ${year}`;
    }

    if (media_type === 'movie') {
      name = title.title
      originalName = title.original_title
      releaseDay = title.release_date && formatDate(title.release_date)
      programType = 'Pelicula'
      rating = title.vote_average.toFixed(1)
      posterUrl = title.poster_path
        ? `https://image.tmdb.org/t/p/w500/${title.poster_path}`
        : '/posterWhite.jpg'
    } else if (media_type === 'tv') {
      name = title.name
      originalName = title.original_name
      releaseDay = title.first_air_date && formatDate(title.first_air_date)
      programType = 'Serie Tv'
      rating = title.vote_average.toFixed(1)
      posterUrl = title.poster_path
        ? `https://image.tmdb.org/t/p/w500/${title.poster_path}`
        : '/posterWhite.jpg'
    } else if (media_type === 'person') {
      name = title.name
      originalName = title.original_name
      programType = 'Persona'
      posterUrl = title.profile_path
        ? `https://image.tmdb.org/t/p/w500${title.profile_path}`
        : '/posterWhite.jpg'
    }

    return {
      id,
      name: name || 'Sin título',
      originalName: originalName || '',
      description: description || '',
      programType,
      posterUrl: posterUrl || '/posterWhite.jpg',
      releaseDay: releaseDay || '',
      rating: Number(rating) || 0,
      media_type,
    }
  })

  return titleData
}
