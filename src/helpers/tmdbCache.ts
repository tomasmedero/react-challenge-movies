const ttl = 5 * 60 * 1000
const cache = new Map<string, { expires: number; data: unknown }>()
const pending = new Map<string, Promise<unknown>>()

export async function getTMDB<T>(url: string, options: RequestInit, signal?: AbortSignal): Promise<T> {
  signal?.throwIfAborted()
  const cached = cache.get(url)
  if (cached && cached.expires > Date.now()) return cached.data as T

  let request = pending.get(url)
  if (!request) {
    request = fetch(url, options).then(async (response) => {
      if (!response.ok) throw new Error(`TMDB respondió con estado ${response.status}`)
      const data = await response.json()
      if (cache.size >= 250) {
        const oldest = cache.keys().next().value
        if (oldest !== undefined) cache.delete(oldest)
      }
      cache.set(url, { data, expires: Date.now() + ttl })
      return data
    }).finally(() => pending.delete(url))
    pending.set(url, request)
  }

  const data = await request
  signal?.throwIfAborted()
  return data as T
}
