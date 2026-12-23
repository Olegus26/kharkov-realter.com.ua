import { MAIN_PHONE_RAW, GENERAL_EMAIL } from '@/data/offices'
import { isValidStatPrice } from '@/lib/priceStats'

const stripHtmlTags = (value) =>
  String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const JsonLd = ({ data }) => {
  if (!data) return null

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}

// Generates ItemList schema capped at the current visible window (max 50) to prevent DOM bloat
export const generateItemListSchema = (items = [], url = 'https://kharkov-realter.com.ua/flats') => {
  const pageItems = items.slice(0, 50)

  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    url,
    numberOfItems: items.length,
    itemListElement: pageItems.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `https://kharkov-realter.com.ua/obekti/${item.id}`,
    })),
  }
}

export const generateRealEstateSchema = (property, url) => {
  if (!property) return null

  const areaPart = property.area ? `${property.area} м²` : ''
  const roomsPart = property.rooms ? `${property.rooms}-кімнатна` : ''
  const typePart = property.type === 'house' ? 'будинок' : property.type === 'commercial' ? 'комерційна нерухомість' : 'квартира'
  const fallbackName = [roomsPart, typePart, areaPart].filter(Boolean).join(' ')
  const cleanDescription = stripHtmlTags(property.description) || fallbackName
  const safeBuilding = property.type === 'house' ? '' : (property.building || '')
  const streetAddress = [property.street, safeBuilding].filter(Boolean).join(', ') || 'Харків'

  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.title || fallbackName,
    description: cleanDescription,
    url,
    image: property.images && property.images.length > 0 ? property.images : 'https://kharkov-realter.com.ua/images/brand/og-image.jpg',
    offers: {
      '@type': 'Offer',
      price: property.price,
      priceCurrency: property.deal === 'rent' ? 'UAH' : 'USD',
      availability: property.is_sold ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      seller: {
        '@id': 'https://kharkov-realter.com.ua/#organization',
      },
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Харків',
      addressRegion: 'Харківська область',
      addressCountry: 'UA',
      streetAddress,
    },
    accommodationCategory: property.type === 'apartment' ? 'Apartment' : property.type === 'house' ? 'House' : 'Commercial',
    floorSize: property.area ? {
      '@type': 'QuantitativeValue',
      value: property.area,
      unitCode: 'MTK',
    } : undefined,
    numberOfRooms: property.rooms || undefined,
  }
}

const AGENCY_SAME_AS = [
  'https://www.instagram.com/kharkov_realter/',
  'https://www.facebook.com/people/%D0%90%D0%9D-%D0%A5%D0%B0%D1%80%D0%BA%D1%96%D0%B2-%D0%A0%D1%96%D0%B5%D0%BB%D1%82%D0%B5%D1%80/100057161062343/',
  'https://t.me/kharkov_realter',
  'https://www.tiktok.com/@kharkiv.realter',
  'https://dom.ria.com/uk/agency-48804.html',
  'https://0669095104.rieltor.ua/',
  'https://top20.ua/kh/biznes-poslugi/agentstva-neruhomosti/harkov-rielter-agentstvo-nedvizhimosti.html',
  'https://www.work.ua/jobs/by-company/1010902/',
]

export const generateLocalBusinessSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'RealEstateAgent',
  name: 'Харків Ріелтер',
  alternateName: 'Корпорація нерухомості Харків-Ріелтер',
  url: 'https://kharkov-realter.com.ua',
  logo: 'https://kharkov-realter.com.ua/images/brand/logo.png',
  image: 'https://kharkov-realter.com.ua/images/brand/og-image.jpg',
  telephone: MAIN_PHONE_RAW,
  email: GENERAL_EMAIL,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Харків',
    addressRegion: 'Харківська область',
    addressCountry: 'UA',
  },
  sameAs: AGENCY_SAME_AS,
  priceRange: '$$',
  foundingDate: '1996',
  numberOfEmployees: '100+',
})

export const generateRealEstateAgentSchema = generateLocalBusinessSchema

export const generateOfficesSchema = (offices = []) => ({
  '@context': 'https://schema.org',
  '@graph': offices.map((office) => ({
    '@type': 'RealEstateAgent',
    '@id': `https://kharkov-realter.com.ua/kontakty#${office.id}`,
    name: `АН "Харків-Ріелтер" ${office.name}`,
    url: 'https://kharkov-realter.com.ua/kontakty',
    hasMap: office.mapUrl,
    image: 'https://kharkov-realter.com.ua/images/brand/og-image.jpg',
    priceRange: '$$',
    telephone: office.phones?.length ? office.phones : [MAIN_PHONE_RAW],
    email: GENERAL_EMAIL,
    sameAs: AGENCY_SAME_AS,
    parentOrganization: {
      '@id': 'https://kharkov-realter.com.ua/#organization',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: office.address || office.shortAddress,
      addressLocality: 'Харків',
      addressRegion: 'Харківська область',
      postalCode: '61000',
      addressCountry: 'UA',
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: office.id === 'khtz' ? '09:00' : '10:00',
      closes: office.id === 'khtz' ? '17:00' : '18:00',
    },
  })),
})

export const generateAgentsSchema = (agents = []) => ({
  '@context': 'https://schema.org',
  '@graph': agents.map((agent) => ({
    '@type': 'Person',
    name: agent.name,
    jobTitle: agent.role,
    description: agent.bio,
    telephone: agent.phone,
    image: agent.photo ? `https://kharkov-realter.com.ua${agent.photo}` : undefined,
    worksFor: {
      '@id': 'https://kharkov-realter.com.ua/#organization',
    },
    sameAs: [agent.telegram, agent.instagram, agent.tiktok].filter(Boolean),
  })),
})

export const generateVacancySchema = () => {
  const now = new Date()
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  const datePosted = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10)
  const validThrough = new Date(Date.UTC(year, month + 2, 0)).toISOString().slice(0, 10)

  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: 'Рієлтор / Експерт з нерухомості',
    description: 'Робота рієлтором у Харкові з безкоштовним навчанням, наставником, вхідними заявками та доходом 50–60% від комісії.',
    employmentType: 'FULL_TIME',
    datePosted,
    validThrough,
    hiringOrganization: {
      '@type': 'Organization',
      '@id': 'https://kharkov-realter.com.ua/#organization',
      name: 'Харків Ріелтер',
      sameAs: 'https://kharkov-realter.com.ua/',
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Харків',
        addressRegion: 'Харківська область',
        addressCountry: 'UA',
      },
    },
    baseSalary: {
      '@type': 'MonetaryAmount',
      currency: 'UAH',
      value: {
        '@type': 'QuantitativeValue',
        minValue: 30000,
        maxValue: 150000,
        unitText: 'MONTH',
      },
    },
  }
}

export const generateAggregateOfferSchema = ({ name, description, url, deal = 'sale', category = '', items = [] }) => {
  const prices = (Array.isArray(items) ? items : [])
    .filter((item) => isValidStatPrice(item, deal, category))
    .map((item) => Number(item.price))

  if (prices.length === 0) return null

  const lowPrice = Math.min(...prices)
  const highPrice = Math.max(...prices)

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description,
    url,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: deal === 'rent' ? 'UAH' : 'USD',
      lowPrice,
      highPrice,
      offerCount: prices.length,
      availability: 'https://schema.org/InStock',
    },
  }
}

export const generateFaqSchema = (faqs = []) => {
  const validFaqs = (Array.isArray(faqs) ? faqs : []).filter(
    (item) => item && item.question && item.answer
  )
  if (validFaqs.length === 0) return null

  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: validFaqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
}

export const generateBreadcrumbSchema = (crumbs = []) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: crumb.url === '/' ? 'https://kharkov-realter.com.ua/' : `https://kharkov-realter.com.ua${crumb.url}`,
  })),
})

export const generateNewBuildingSchema = (complex) => {
  if (!complex) return null

  const toAbsImage = (u) => {
    if (!u) return ''
    if (u.startsWith('http://') || u.startsWith('https://')) return u
    return `https://kharkov-realter.com.ua${u.startsWith('/') ? u : `/${u}`}`
  }

  const rawImages = Array.isArray(complex.images) && complex.images.length > 0
    ? complex.images
    : complex.cover
      ? [complex.cover]
      : ['https://kharkov-realter.com.ua/images/brand/og-image.jpg']
  const images = rawImages.map(toAbsImage).filter(Boolean)

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ApartmentComplex',
    name: complex.name,
    url: `https://kharkov-realter.com.ua/novobudovy/${complex.slug}`,
    image: images,
    address: {
      '@type': 'PostalAddress',
      streetAddress: complex.address || complex.district || 'Харків',
      addressLocality: 'Харків',
      addressRegion: 'Харківська область',
      addressCountry: 'UA',
    },
  }

  if (complex.lat && complex.lng) {
    schema.geo = {
      '@type': 'GeoCoordinates',
      latitude: complex.lat,
      longitude: complex.lng,
    }
  }

  if (Array.isArray(complex.specs) && complex.specs.length > 0) {
    schema.additionalProperty = complex.specs.map((s) => ({
      '@type': 'PropertyValue',
      name: s.name,
      value: s.value,
    }))
  }

  return schema
}

export default JsonLd
