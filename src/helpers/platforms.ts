export const rankingPlatforms = [
  { id: '8', name: 'Netflix' },
  { id: '119', name: 'Amazon Prime Video' },
  { id: '1899|384', name: 'HBO Max' },
  { id: '337', name: 'Disney+' },
  { id: '350', name: 'Apple TV' },
  { id: '531', name: 'Paramount+' },
  { id: '283', name: 'Crunchyroll' },
  { id: '11', name: 'MUBI' },
]

export function isOriginalPlatform(name: string, region: string) {
  const normalized = name.normalize('NFKC').trim().replace(/\s+/g, ' ')
  if (/\b(?:channels?|add[ -]?ons?|extensions?|extensiones|bundle|with ads|con anuncios)\b/i.test(normalized)) return false
  if (/\b(?:tencent(?: video)?|wetv)\b/i.test(normalized)) return false
  if (/\b(?:amazon|prime video|apple tv|roku|youtube|sling)\b/i.test(normalized) &&
      !/^(?:amazon prime video|prime video|apple tv\+?)$/i.test(normalized)) return false
  return region !== 'AR' || !/^movistar(?:\s*(?:tv|play|plus|\+))?$/i.test(normalized)
}
