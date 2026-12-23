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
  const finalImage = image ? toAbsoluteUrl(image) : DEFAULT_IMAGE
  const normalizedPath = url === '/' ? '/' : (url || '')
  const finalUrl = toAbsoluteUrl(normalizedPath)
  const ukUrl = alternates?.uk ? toAbsoluteUrl(alternates.uk) : null
  const ruUrl = alternates?.ru ? toAbsoluteUrl(alternates.ru) : null
  const xDefaultUrl = alternates?.xDefault ? toAbsoluteUrl(alternates.xDefault) : ukUrl

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return

    const cleanupStaticHeadTags = () => {
      if (noindex) {
        document.head
          .querySelectorAll('link[rel="canonical"]:not([data-rh])')
          .forEach((node) => node.remove())
      }

      const managedSelectors = [
        'meta[name="description"]',
        'link[rel="canonical"]',
        'link[rel="alternate"][hreflang]',
        'meta[property="og:locale"]',
        'meta[property="og:type"]',
        'meta[property="og:url"]',
        'meta[property="og:title"]',
        'meta[property="og:description"]',
        'meta[property="og:image"]',
        'meta[name="twitter:card"]',
        'meta[name="twitter:url"]',
        'meta[name="twitter:title"]',
        'meta[name="twitter:description"]',
        'meta[name="twitter:image"]',
      ]

      managedSelectors.forEach((selector) => {
        if (document.head.querySelector(`${selector}[data-rh="true"]`)) {
          document.head.querySelectorAll(`${selector}:not([data-rh])`).forEach((node) => node.remove())
        }
      })
    }

    const rafId = window.requestAnimationFrame(cleanupStaticHeadTags)
    return () => window.cancelAnimationFrame(rafId)
  }, [finalDescription, finalUrl, finalImage, ogTitle, type, safeLang, noindex, ukUrl, ruUrl])

  return (
    <Helmet>
      <html lang={safeLang} />
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      {noindex && <meta name="robots" content="noindex, follow" />}
      {!noindex && <link rel="canonical" href={finalUrl} />}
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
