import { useEffect } from 'react'
import { Helmet } from 'react-helmet-async'

const DEFAULT_TITLE = 'Харків Ріелтер — Агентство нерухомості у Харкові'
const DEFAULT_DESCRIPTION =
  "Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року."
const DEFAULT_IMAGE = 'https://kharkov-realter.com.ua/images/brand/og-image.jpg'
const BASE_URL = 'https://kharkov-realter.com.ua'

const toAbsoluteUrl = (pathOrUrl) => {
  if (!pathOrUrl) return `${BASE_URL}/`
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl
  return pathOrUrl === '/' ? `${BASE_URL}/` : `${BASE_URL}${pathOrUrl}`
}

const SeoMeta = ({
  title,
  description,
  url,
  image,
  type = 'website',
  noindex = false,
  lang = 'uk',
  alternates = null,
}) => {
  const safeLang = lang === 'ru' ? 'ru' : 'uk'
  const hasBrand = typeof title === 'string' && /харків\s+рі[еє]лтер/i.test(title)
  const finalTitle = title ? (hasBrand ? title : `${title} | Харків Ріелтер`) : DEFAULT_TITLE
  const ogTitle = finalTitle.replace(/\s*\|\s*Харків\s+Рі[еє]лтер\s*$/i, '').trim() || DEFAULT_TITLE
  const finalDescription = description || DEFAULT_DESCRIPTION
  const finalImage = image || DEFAULT_IMAGE
  const normalizedPath = url === '/' ? '/' : (url || '')
  const finalUrl = toAbsoluteUrl(normalizedPath)
  const ukUrl = alternates?.uk ? toAbsoluteUrl(alternates.uk) : null
  const ruUrl = alternates?.ru ? toAbsoluteUrl(alternates.ru) : null
  const xDefaultUrl = alternates?.xDefault ? toAbsoluteUrl(alternates.xDefault) : ukUrl

  useEffect(() => {
    if (typeof document === 'undefined') return
    if (document.head.querySelector('meta[name="description"][data-rh="true"]')) {
      document.head.querySelectorAll('meta[name="description"]:not([data-rh])').forEach((node) => node.remove())
    }
    if (document.head.querySelector('link[rel="canonical"][data-rh="true"]')) {
      document.head.querySelectorAll('link[rel="canonical"]:not([data-rh])').forEach((node) => node.remove())
    }
    if (document.head.querySelector('link[rel="alternate"][hreflang][data-rh="true"]')) {
      document.head.querySelectorAll('link[rel="alternate"][hreflang]:not([data-rh])').forEach((node) => node.remove())
    }
  }, [finalDescription, finalUrl, ukUrl, ruUrl])

  return (
    <Helmet>
      <html lang={safeLang} />
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      {noindex && <meta name="robots" content="noindex, follow" />}
      <link rel="canonical" href={finalUrl} />
      {ukUrl && <link rel="alternate" hrefLang="uk" href={ukUrl} />}
      {ruUrl && <link rel="alternate" hrefLang="ru" href={ruUrl} />}
      {xDefaultUrl && <link rel="alternate" hrefLang="x-default" href={xDefaultUrl} />}
      <meta property="og:locale" content={safeLang === 'ru' ? 'ru_RU' : 'uk_UA'} />

      <meta property="og:type" content={type} />
      <meta property="og:url" content={finalUrl} />
      <meta property="og:title" content={ogTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:image" content={finalImage} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:url" content={finalUrl} />
      <meta name="twitter:title" content={ogTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={finalImage} />
    </Helmet>
  )
}

export default SeoMeta
