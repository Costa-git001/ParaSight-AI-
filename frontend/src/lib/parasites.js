import data from '@shared/parasites.json'

export const PARASITES = data.classes
export const PARASITE_SOURCES = data._meta.sources
export const byKey = Object.fromEntries(PARASITES.map(p => [p.key, p]))
export const labelOf = (key) => byKey[key]?.display_name || (key === 'no_parasite_detected' ? 'No parasite detected' : key)
export const colourOf = (key) => byKey[key]?.accent || '#9aa'
