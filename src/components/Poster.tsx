import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { getWatchProviders } from '../helpers/getTitleById'
import { RootState } from '../store/store'
import { FlatRateProps } from '../types/types'

export const Poster = ({ id, mediaType, src }: { id: number; mediaType?: string; src: string }) => {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [failedSource, setFailedSource] = useState<string>()
  const country = useSelector((state: RootState) => state.country.name)
  const [availability, setAvailability] = useState<{ key: string; logos: FlatRateProps[] }>()
  const key = `${mediaType}:${id}:${country}`
  const logos = availability?.key === key ? availability.logos : []
  const source = failedSource === src ? '/posterWhite.jpg' : src
  const image = source.match(/^https:\/\/image\.tmdb\.org\/t\/p\/w500\/+(.+)$/)

  useEffect(() => {
    if (!ref.current || visible) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setVisible(true)
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [visible])

  useEffect(() => {
    if (!visible || (mediaType !== 'movie' && mediaType !== 'tv')) return
    let active = true
    getWatchProviders(id, mediaType, country).then((providers) => {
      const unique = new Map<number, FlatRateProps>()
      for (const provider of providers.flatrate) {
        if (provider.logo_path && !unique.has(provider.provider_id)) unique.set(provider.provider_id, provider)
      }
      if (active) setAvailability({ key, logos: Array.from(unique.values()).slice(0, 3) })
    }).catch(() => undefined)
    return () => { active = false }
  }, [visible, id, mediaType, country, key])

  return (
    <div ref={ref} className='h-full w-full'>
      <img src={source} alt='' loading='lazy' decoding='async' draggable={false}
        onError={() => setFailedSource(src)}
        srcSet={image ? [185, 342, 500].map((width) => `https://image.tmdb.org/t/p/w${width}/${image[1]} ${width}w`).join(', ') : undefined}
        sizes='(min-width: 640px) 240px, 45vw'
        className='h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105' />
      {logos.length > 0 && (
        <div className='absolute inset-x-1 bottom-1 z-10 flex max-w-fit gap-1 rounded-lg bg-slate-950/90 p-1 sm:inset-x-2 sm:bottom-2 sm:p-1.5'>
          {logos.map((provider) => (
            <img key={provider.provider_id} src={`https://image.tmdb.org/t/p/w45${provider.logo_path}`}
              alt={provider.provider_name} title={provider.provider_name} draggable={false}
              className='aspect-square w-8 min-w-0 rounded-md object-contain sm:h-10 sm:w-10' />
          ))}
        </div>
      )}
    </div>
  )
}
