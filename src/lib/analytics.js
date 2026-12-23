export const GA_MEASUREMENT_ID = 'G-MKY5JQ9KFM'

const MAX_PARAM_LENGTH = 100

/**
 * Formats a property price into a compact analytical bucket for GA4 reporting.
 */
export const getPriceBucket = (price, deal = 'sale') => {
  const num = Number(price)
  if (!Number.isFinite(num) || num <= 0) return 'unknown'

  if (deal === 'rent') {
    if (num < 8000) return 'до 8 000 грн'
    if (num < 15000) return '8 000–15 000 грн'
    if (num < 25000) return '15 000–25 000 грн'
    return '25 000+ грн'
  }

  if (num < 20000) return 'до $20k'
  if (num < 35000) return '$20k–$35k'
  if (num < 55000) return '$35k–$55k'
  if (num < 100000) return '$55k–$100k'
  return '$100k+'
}

const formatBudgetBoundary = (value, deal) => {
  if (deal === 'rent') {
    return `${Math.round(value).toLocaleString('uk-UA')} грн`
  }
  const inThousands = value >= 1000 ? Math.round((value / 1000) * 10) / 10 : value
  return value >= 1000 ? `$${inThousands}k` : `$${Math.round(value)}`
}

/**
 * Formats filter min/max price bounds into a readable budget range string.
 */
export const getBudgetRangeBucket = (minPrice, maxPrice, deal = 'sale') => {
  const minVal = Number(minPrice)
  const maxVal = Number(maxPrice)
  const hasMin = Number.isFinite(minVal) && minVal > 0
  const hasMax = Number.isFinite(maxVal) && maxVal > 0

  if (!hasMin && !hasMax) return 'any'
  if (hasMin && hasMax) {
    return `${formatBudgetBoundary(minVal, deal)}–${formatBudgetBoundary(maxVal, deal)}`
  }
  if (hasMax) {
    return `до ${formatBudgetBoundary(maxVal, deal)}`
  }
  return `від ${formatBudgetBoundary(minVal, deal)}`
}

const sanitizeParams = (params = {}) => {
  const clean = {}
  if (!params || typeof params !== 'object') return clean

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (!trimmed) return
      clean[key] = trimmed.length > MAX_PARAM_LENGTH ? trimmed.slice(0, MAX_PARAM_LENGTH) : trimmed
      return
    }
    if (typeof value === 'number' && !Number.isFinite(value)) return
    clean[key] = value
  })

  return clean
}

/**
 * Sends a structured event to Google Analytics 4 (and dataLayer fallback).
 */
export const trackEvent = (eventName, params = {}) => {
  if (typeof window === 'undefined' || !eventName) return
  const clean = sanitizeParams(params)

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, clean)
    return
  }

  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event: eventName, ...clean })
}

/**
 * Tracks a single-page application virtual page view.
 */
export const trackPageView = (path) => {
  if (typeof window === 'undefined') return
  trackEvent('page_view', {
    page_path: path || `${window.location.pathname}${window.location.search}`,
    page_location: window.location.href,
    page_title: document.title,
  })
}

/**
 * Tracks opening a property detail page.
 */
export const trackPropertyView = (property) => {
  if (!property?.id) return
  const deal = property.deal || 'sale'
  trackEvent('view_property', {
    property_id: String(property.id),
    category: property.type || 'apartment',
    deal_type: deal,
    district: property.region || property.mregion || 'unknown',
    mregion: property.mregion,
    rooms: property.rooms ? Number(property.rooms) : undefined,
    price: property.price ? Number(property.price) : undefined,
    price_bucket: getPriceBucket(property.price, deal),
    is_evidnovlennya: Boolean(property.erecovery || property.is_evidnovlennya || property.evidnovlennya),
    is_eoselia: Boolean(property.is_eoselia || property.eoselia),
  })
}

/**
 * Tracks revealing an agent phone number on desktop.
 */
export const trackShowPhone = (property) => {
  if (!property?.id) return
  const deal = property.deal || 'sale'
  trackEvent('show_phone', {
    property_id: String(property.id),
    category: property.type || 'apartment',
    deal_type: deal,
    district: property.region || property.mregion || 'unknown',
    price: property.price ? Number(property.price) : undefined,
    price_bucket: getPriceBucket(property.price, deal),
  })
}

/**
 * Tracks revealing an agent phone number on the Experts page.
 */
export const trackAgentShowPhone = (agent) => {
  if (!agent?.id) return
  trackEvent('show_phone', {
    agent_id: String(agent.id),
    agent_name: agent.name,
    placement: 'agents_page',
  })
}

/**
 * Tracks a successfully submitted lead form.
 */
export const trackLead = ({ formType = 'consult', propertyId = '' } = {}) => {
  const pagePath = typeof window !== 'undefined' ? window.location.pathname : ''
  trackEvent('generate_lead', {
    form_type: formType,
    property_id: propertyId ? String(propertyId) : undefined,
    page_path: pagePath,
  })
}

/**
 * Tracks catalog/hero search & filter intent.
 */
export const trackSearchFilter = (params = {}) => {
  trackEvent('search_filter', params)
}

/**
 * Tracks switching deal types, property categories, or showcase tabs.
 */
export const trackCategorySelect = ({ category, dealType, tabName, source } = {}) => {
  trackEvent('category_select', {
    category,
    deal_type: dealType,
    tab_name: tabName,
    source,
  })
}

/**
 * Tracks adding or removing an object from personal favorites.
 */
export const trackFavorite = (action, propertyId) => {
  if (!propertyId) return
  trackEvent(action === 'add' ? 'add_to_favorites' : 'remove_from_favorites', {
    property_id: String(propertyId),
  })
}

/**
 * Tracks sharing a favorites list link.
 */
export const trackShareFavorites = (itemsCount) => {
  trackEvent('share_favorites', {
    items_count: Number(itemsCount) || 0,
  })
}

const resolvePlacement = (link) => {
  const explicit = link.closest?.('[data-analytics-place]')?.getAttribute('data-analytics-place')
  if (explicit) return explicit
  if (link.closest?.('header')) return 'header'
  if (link.closest?.('footer')) return 'footer'
  if (link.closest?.('[role="dialog"]')) return 'modal'
  return typeof window !== 'undefined' ? window.location.pathname : 'page'
}

/**
 * Attaches capture-phase click tracking for Telegram, messengers, phones, and social links.
 */
export const initGlobalClickTracking = () => {
  if (typeof document === 'undefined') return () => {}

  const handleDocumentClick = (e) => {
    const target = e.target
    if (!target || typeof target.closest !== 'function') return
    const link = target.closest('a[href]')
    if (!link) return

    const href = (link.getAttribute('href') || '').trim()
    if (!href) return

    const lowerHref = href.toLowerCase()
    const placement = resolvePlacement(link)
    const pagePath = typeof window !== 'undefined' ? window.location.pathname : ''

    if (lowerHref.includes('t.me/kharkovrealter_bot')) {
      trackEvent('telegram_bot_click', { placement, page_path: pagePath })
      return
    }

    if (lowerHref.includes('t.me/kharkov_realter')) {
      trackEvent('telegram_channel_click', { placement, page_path: pagePath })
      return
    }

    if (lowerHref.includes('t.me/')) {
      trackEvent('messenger_click', { messenger: 'telegram', placement, page_path: pagePath })
      return
    }

    if (lowerHref.startsWith('viber:')) {
      trackEvent('messenger_click', { messenger: 'viber', placement, page_path: pagePath })
      return
    }

    if (lowerHref.includes('wa.me/') || lowerHref.includes('whatsapp.com')) {
      trackEvent('messenger_click', { messenger: 'whatsapp', placement, page_path: pagePath })
      return
    }

    if (lowerHref.startsWith('tel:')) {
      trackEvent('phone_call_click', { placement, page_path: pagePath })
      return
    }

    if (lowerHref.includes('instagram.com')) {
      trackEvent('social_click', { network: 'instagram', placement, page_path: pagePath })
      return
    }

    if (lowerHref.includes('facebook.com')) {
      trackEvent('social_click', { network: 'facebook', placement, page_path: pagePath })
      return
    }

    if (lowerHref.includes('tiktok.com')) {
      trackEvent('social_click', { network: 'tiktok', placement, page_path: pagePath })
    }
  }

  document.addEventListener('click', handleDocumentClick, true)
  return () => {
    document.removeEventListener('click', handleDocumentClick, true)
  }
}
