import seoLandingsData from './seoLandings.generated.json'

export const SEO_LANDINGS = seoLandingsData

export const SEO_LANDINGS_UK = SEO_LANDINGS

export const SEO_LANDINGS_BY_PATH = Object.fromEntries(
  SEO_LANDINGS.map((item) => [item.path, item])
)

export const SEO_LANDING_PATHS = SEO_LANDINGS.map((item) => item.path)

const CORE_PATH_MAP = {
  sale_apartment: '/flats',
  rent_apartment: '/orenda-kvartyr',
  sale_house: '/houses',
  rent_house: '/orenda-budynkiv',
  sale_commercial: '/realtys',
  rent_commercial: '/orenda-komertsii',
}

export const getCoreCatalogPath = (category, deal = 'sale') =>
  CORE_PATH_MAP[`${deal}_${category}`] || '/flats'
