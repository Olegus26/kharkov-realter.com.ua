import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Percent,
  Award,
  Users,
  Home as HomeIcon,
  TrendingUp,
  MapPin,
  Building2,
  TrainFront,
  Navigation,
  Search,
  X,
  ArrowUpRight,
  Hammer,
  Hash,
  Phone
} from 'lucide-react'
import PropertyCard, { PropertyCardSkeleton } from '@/components/realty/PropertyCard'
import GlassBanner from '@/components/realty/GlassBanner'
import { SectionHeader } from '@/components/realty/PageHeader'
import MobileSearchModal from '@/components/realty/home/MobileSearchModal'
import { getObjects, mapObject } from '@/lib/novostoyApi'
import { fetchFullCatalog, readSnapshot, waitForInteractiveOrIdle } from '@/lib/useCatalogObjects'
import { METRO_LINES, DISTRICTS } from '@/data/geoFilters'
import SeoMeta from '@/components/seo/SeoMeta'
import { useSwipe } from '@/lib/useSwipe'
import { cn } from '@/lib/utils'
import { trackCategorySelect, trackSearchFilter } from '@/lib/analytics'
import { useSeasonalAssets } from '@/lib/season'
import { parseSearchIntent } from '@/lib/searchQuery'

const HOME_FEATURED_KEY = 'home_featured_state'
const SHOWCASE_LIMIT = 12
const GOOD_REPAIR_STATES = new Set(['2', '3', '4'])
const RAW_STATES = new Set(['5', '6', '7', '8', '9'])

// Lite catalog items keep one photo plus images_count; full objects keep the whole gallery
const getImageCount = (p) => p.images_count ?? p.images?.length ?? 0

const scoreShowcaseItem = (p) => {
  const st = String(p.state || '')
  let score = 0
  if (st === '3') score += 600
  else if (st === '4') score += 480
  else if (st === '2') score += 260
  else if (RAW_STATES.has(st)) score -= 900

  score += Math.min(getImageCount(p), 12) * 35
  score += (p.area || 0) >= 32 ? 220 : -200
  if (p.eoselia) score += 180
  if (p.erecovery) score += 140
  return score
}

const FEATURED_CATEGORIES = [
  {
    id: 'renovated',
    label: 'З ремонтом',
    icon: HomeIcon,
    catalogUrl: '/flats',
    preset: { reset: true, deal: 'sale', states: ['3', '4', '2'] },
    filter: (p) =>
      GOOD_REPAIR_STATES.has(String(p.state || '')) &&
      (p.area || 0) >= 30 &&
      getImageCount(p) >= 4,
    fallbackFilter: (p) =>
      !RAW_STATES.has(String(p.state || '')) &&
      (p.area || 0) >= 28 &&
      getImageCount(p) >= 3,
  },
  {
    id: 'budget',
    label: 'До $30 000',
    icon: Percent,
    catalogUrl: '/flats',
    preset: { reset: true, deal: 'sale', maxPrice: '30000' },
    filter: (p) =>
      p.price > 0 &&
      p.price <= 30000 &&
      getImageCount(p) >= 3 &&
      !RAW_STATES.has(String(p.state || '')),
  },
  {
    id: 'erecovery',
    label: 'єВідновлення',
    icon: Hammer,
    catalogUrl: '/flats',
    preset: { reset: true, deal: 'sale', erecovery: true },
    filter: (p) => Boolean(p.erecovery),
  },
  {
    id: 'eoselia',
    label: 'єОселя 3–7%',
    icon: ShieldCheck,
    catalogUrl: '/flats',
    preset: { reset: true, deal: 'sale', eoselia: true },
    filter: (p) => Boolean(p.eoselia),
  },
  {
    id: 'premium',
    label: 'Преміум ($55k+)',
    icon: Award,
    catalogUrl: '/flats',
    preset: { reset: true, deal: 'sale', minPrice: '55000' },
    filter: (p) =>
      p.price >= 55000 &&
      (p.area || 0) >= 50 &&
      !RAW_STATES.has(String(p.state || '')),
  },
]


const stats = [
  { icon: Award, value: '30+', label: 'років на ринку' },
  { icon: HomeIcon, value: '5 000+', label: 'угод закрито' },
  { icon: Users, value: '100+', label: 'спеціалістів' },
  { icon: TrendingUp, value: 'ТОП-1', label: 'у Харкові' }
]

const HomePage = () => {
  const { heroDesktop, heroMobile } = useSeasonalAssets()
  const [deal, setDeal] = useState('sale')
  const [query, setQuery] = useState('')
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false)
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
  const [geoData, setGeoData] = useState({ streets: [], complexes: [] })

  const searchContainerRef = useRef(null)
  const inputRef = useRef(null)
  const geoLoadedRef = useRef(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const loadGeoData = useCallback(() => {
    if (geoLoadedRef.current) return
    geoLoadedRef.current = true
    Promise.all([
      import('@/data/streets.json').then((m) => m.default || m),
      import('@/data/complexes.json').then((m) => m.default || m)
    ])
      .then(([streets, complexes]) => {
        setGeoData({ streets: streets || [], complexes: complexes || [] })
      })
      .catch((e) => {
        if (import.meta.env.DEV) console.error('Error loading geo data on Home', e)
      })
  }, [])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setIsSuggestionsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(min-width: 640px)')
    const handleBreakpointChange = (e) => {
      if (e.matches) {
        setIsMobileSearchOpen(false)
      }
    }
    mq.addEventListener('change', handleBreakpointChange)
    return () => mq.removeEventListener('change', handleBreakpointChange)
  }, [])

  const handlePrefetchCatalog = useCallback(() => {
    queryClient.prefetchQuery({
      queryKey: ['novostoy-objects', 'sale'],
      queryFn: () => fetchFullCatalog('sale'),
      staleTime: 5 * 60 * 1000,
    })
  }, [queryClient])

  const [activeCategory, setActiveCategory] = useState(() => {
    if (typeof window === 'undefined') return 'renovated'
    try {
      const raw = sessionStorage.getItem(HOME_FEATURED_KEY)
      if (!raw) return 'renovated'
      const parsed = JSON.parse(raw)
      return FEATURED_CATEGORIES.some((c) => c.id === parsed?.category) ? parsed.category : 'renovated'
    } catch {
      return 'renovated'
    }
  })
  const [currentSlide, setCurrentSlide] = useState(() => {
    if (typeof window === 'undefined') return 0
    try {
      const raw = sessionStorage.getItem(HOME_FEATURED_KEY)
      if (!raw) return 0
      const parsed = JSON.parse(raw)
      return Number.isInteger(parsed?.slide) && parsed.slide >= 0 ? parsed.slide : 0
    } catch {
      return 0
    }
  })
  const [slideDirection, setSlideDirection] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(3)

  useEffect(() => {
    try {
      sessionStorage.setItem(HOME_FEATURED_KEY, JSON.stringify({ category: activeCategory, slide: currentSlide }))
    } catch {
      // Storage unavailable
    }
  }, [activeCategory, currentSlide])

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setItemsPerPage(1)
        return
      }
      if (window.innerWidth < 1024) {
        setItemsPerPage(2)
        return
      }
      setItemsPerPage(3)
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const { data: properties = [], isLoading } = useQuery({
    queryKey: ['novostoy-objects-featured'],
    queryFn: async () => {
      if (readSnapshot('sale')?.length > 0) {
        await waitForInteractiveOrIdle(1500)
      }
      try {
        const catalogItems = await fetchFullCatalog('sale')
        const validCatalog = catalogItems.filter(
          (item) => item.image_url && !item.is_sold && !item.deposit && item.price > 0 && item.type === 'apartment'
        )
        if (validCatalog.length >= 12) {
          return validCatalog
        }
      } catch {
        // Fallback below
      }

      const res = await getObjects({ parent_id: '2', limit: 100 })
      const items = (res.data || []).map(mapObject)
      const validItems = items.filter(
        (item) => item.images && item.images.length >= 3 && !item.is_sold && !item.deposit && item.price > 0
      )
      return validItems.length >= 9
        ? validItems
        : items.filter((item) => item.images && item.images.length > 0 && !item.is_sold && !item.deposit && item.price > 0)
    },
    placeholderData: () => {
      const snap = readSnapshot('sale')
      return Array.isArray(snap)
        ? snap.filter((item) => item.type === 'apartment' && item.image_url && !item.is_sold && !item.deposit && item.price > 0)
        : undefined
    },
    staleTime: 5 * 60 * 1000
  })

  const currentCategoryObj = useMemo(() => {
    return FEATURED_CATEGORIES.find((c) => c.id === activeCategory) || FEATURED_CATEGORIES[0]
  }, [activeCategory])

  const matchesByCategory = useMemo(() => {
    const map = {}
    FEATURED_CATEGORIES.forEach((cat) => {
      let list = properties.filter(cat.filter)
      if (cat.fallbackFilter && list.length < 9) {
        list = properties.filter(cat.fallbackFilter)
      }
      map[cat.id] = list
    })
    return map
  }, [properties])

  const categoryCounts = useMemo(() => {
    const counts = {}
    FEATURED_CATEGORIES.forEach((cat) => {
      counts[cat.id] = (matchesByCategory[cat.id] || []).length
    })
    return counts
  }, [matchesByCategory])

  const filteredProperties = useMemo(() => {
    const list = [...(matchesByCategory[currentCategoryObj.id] || [])]
    list.sort((a, b) => scoreShowcaseItem(b) - scoreShowcaseItem(a) || (b.date_edit || 0) - (a.date_edit || 0))
    return list.slice(0, SHOWCASE_LIMIT)
  }, [matchesByCategory, currentCategoryObj])

  const totalPages = Math.max(1, Math.ceil(filteredProperties.length / itemsPerPage))
  const safeCurrentSlide = Math.min(currentSlide, totalPages - 1)

  const visibleProperties = useMemo(() => {
    const start = safeCurrentSlide * itemsPerPage
    return filteredProperties.slice(start, start + itemsPerPage)
  }, [filteredProperties, safeCurrentSlide, itemsPerPage])

  const handlePrevSlide = useCallback(() => {
    setSlideDirection(-1)
    setCurrentSlide((prev) => Math.max(0, prev - 1))
  }, [])

  const handleNextSlide = useCallback(() => {
    setSlideDirection(1)
    setCurrentSlide((prev) => Math.min(totalPages - 1, prev + 1))
  }, [totalPages])

  const carouselSwipe = useSwipe({
    onSwipeLeft: handleNextSlide,
    onSwipeRight: handlePrevSlide,
  })

  const handleCategoryChange = useCallback((catId) => {
    setSlideDirection(1)
    setActiveCategory(catId)
    setCurrentSlide(0)
    trackCategorySelect({
      category: 'apartment',
      dealType: 'sale',
      tabName: catId,
      source: 'home_showcase',
    })
  }, [])

  const handleSlideDotClick = useCallback((pageIdx) => {
    setSlideDirection(pageIdx >= safeCurrentSlide ? 1 : -1)
    setCurrentSlide(pageIdx)
  }, [safeCurrentSlide])

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      const defaultComplexes =
        geoData.complexes?.length >= 3
          ? geoData.complexes.slice(0, 3).map((c) => ({
              label: c.jk_name,
              value: c.jk_name,
              address: c.address
            }))
          : [
              { label: 'ЖК вул. Велозаводська', value: 'ЖК вул. Велозаводська' },
              { label: 'ЖК Адмірал', value: 'ЖК Адмірал' },
              { label: 'ЖК Казка', value: 'ЖК Казка' }
            ]

      return {
        hasResults: true,
        isPopular: true,
        metro: [
          { label: 'Університет', value: 'Университет', line: 'Салтівська лінія' },
          { label: 'Холодна гора', value: 'Холодная гора', line: 'Холодногірсько-Заводська лінія' },
          { label: 'Наукова', value: 'Научная', line: 'Олексіївська лінія' }
        ],
        districts: [
          { label: 'Салтівка', value: 'Салтовка' },
          { label: 'Олексіївка', value: 'Алексеевка' },
          { label: 'Центр', value: 'Центр' }
        ],
        complexes: defaultComplexes,
        streets: [
          { label: 'вул. Сумська', value: 'Сумська' },
          { label: 'просп. Науки', value: 'Науки' },
          { label: 'вул. Полтавський Шлях', value: 'Полтавський Шлях' }
        ]
      }
    }

    const rawMetro = []
    METRO_LINES.forEach((line) => {
      line.stations.forEach((st) => {
        if (st.label.toLowerCase().includes(q) || st.value.toLowerCase().includes(q)) {
          rawMetro.push({ label: st.label, value: st.value, line: line.name })
        }
      })
    })

    const rawDistricts = DISTRICTS.filter(
      (d) => d.label.toLowerCase().includes(q) || d.value.toLowerCase().includes(q)
    )

    const rawComplexes = (geoData.complexes || [])
      .filter((c) => c.jk_name?.toLowerCase().includes(q) || c.address?.toLowerCase().includes(q))
      .map((c) => ({ label: c.jk_name, value: c.jk_name, address: c.address }))

    const rawStreets = (geoData.streets || [])
      .filter((s) => {
        if (s.current_name?.toLowerCase().includes(q)) return true
        if (s.old_names && s.old_names.some((old) => old.toLowerCase().includes(q))) return true
        return false
      })
      .map((s) => ({
        label: s.short_type ? `${s.short_type} ${s.current_name}` : s.current_name,
        value: s.current_name
      }))

    const nonEmptyCount = [rawMetro, rawDistricts, rawComplexes, rawStreets].filter((arr) => arr.length > 0).length
    const perGroupLimit = nonEmptyCount === 1 ? 6 : 3

    return {
      hasResults: nonEmptyCount > 0,
      isPopular: false,
      metro: rawMetro.slice(0, perGroupLimit),
      districts: rawDistricts.slice(0, perGroupLimit),
      complexes: rawComplexes.slice(0, perGroupLimit),
      streets: rawStreets.slice(0, perGroupLimit)
    }
  }, [query, geoData])

  const searchIntent = useMemo(() => parseSearchIntent(query), [query])
  const [highlightedIndex, setHighlightedIndex] = useState(-1)

  const flattenedSuggestions = useMemo(() => {
    const list = []
    if (suggestions.metro?.length > 0) {
      suggestions.metro.forEach((m) => list.push({ type: 'metro', label: `м. ${m.label}`, value: m.value, sub: m.line }))
    }
    if (suggestions.districts?.length > 0) {
      suggestions.districts.forEach((d) => list.push({ type: 'district', label: `р-н ${d.label}`, value: d.value, sub: 'Харків' }))
    }
    if (suggestions.complexes?.length > 0) {
      suggestions.complexes.forEach((c) => list.push({ type: 'complex', label: c.label, value: c.value, sub: c.address }))
    }
    if (suggestions.streets?.length > 0) {
      suggestions.streets.forEach((s) => list.push({ type: 'street', label: s.label, value: s.value, sub: 'Вулиця' }))
    }
    return list
  }, [suggestions])

  const handleSelectSuggestion = (type, val) => {
    setIsSuggestionsOpen(false)
    setIsMobileSearchOpen(false)
    setHighlightedIndex(-1)
    if (!val) return

    trackSearchFilter({
      deal_type: deal,
      category: 'apartment',
      district: type === 'district' ? val : 'all',
      metro: type === 'metro' ? val : 'none',
      complex: type === 'complex' ? val : 'none',
      street: type === 'street' ? val : 'none',
      query: !['district', 'metro', 'complex', 'street'].includes(type) ? val : undefined,
      source: 'home_hero',
    })

    const targetPath = deal === 'rent' ? '/orenda-kvartyr' : '/flats'

    if (type === 'metro') {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal, metroStations: [val] } } })
      return
    }
    if (type === 'district') {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal, districts: [val] } } })
      return
    }
    if (type === 'complex') {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal, searchComplex: val } } })
      return
    }
    if (type === 'street') {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal, searchStreet: val } } })
      return
    }
    navigate(targetPath, { state: { catalogPreset: { reset: true, deal, q: val } } })
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setIsSuggestionsOpen(false)
    setIsMobileSearchOpen(false)
    setHighlightedIndex(-1)
    const targetPath = deal === 'rent' ? '/orenda-kvartyr' : '/flats'
    const trimmed = query.trim()
    if (!trimmed) {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal } } })
      return
    }
    trackSearchFilter({
      deal_type: deal,
      category: 'apartment',
      query: trimmed,
      source: 'home_hero',
    })
    if (searchIntent.type === 'tag') {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal, q: `#${searchIntent.value}` } } })
      return
    }
    if (searchIntent.type === 'phone') {
      navigate(targetPath, { state: { catalogPreset: { reset: true, deal, q: searchIntent.value } } })
      return
    }
    navigate(targetPath, { state: { catalogPreset: { reset: true, deal, q: trimmed } } })
  }

  const handleSetDealSale = () => {
    setDeal('sale')
  }

  const handleSetDealRent = () => {
    setDeal('rent')
  }

  const handleInputChange = (e) => {
    loadGeoData()
    setQuery(e.target.value)
    setIsSuggestionsOpen(true)
    setHighlightedIndex(-1)
  }

  const handleInputFocus = () => {
    loadGeoData()
    setIsSuggestionsOpen(true)
  }

  const handleOpenMobileSearch = () => {
    loadGeoData()
    setIsSuggestionsOpen(false)
    setHighlightedIndex(-1)
    setIsMobileSearchOpen(true)
  }

  const handleCloseMobileSearch = useCallback(() => {
    setIsMobileSearchOpen(false)
  }, [])

  const handleClearQuery = () => {
    setQuery('')
    setHighlightedIndex(-1)
    if (typeof window !== 'undefined' && window.innerWidth >= 640) {
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!isSuggestionsOpen) {
        setIsSuggestionsOpen(true)
        return
      }
      if (flattenedSuggestions.length === 0) return
      setHighlightedIndex((prev) => (prev + 1 < flattenedSuggestions.length ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isSuggestionsOpen) {
        setIsSuggestionsOpen(true)
        return
      }
      if (flattenedSuggestions.length === 0) return
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : flattenedSuggestions.length - 1))
    } else if (e.key === 'Enter') {
      if (isSuggestionsOpen && highlightedIndex >= 0 && flattenedSuggestions[highlightedIndex]) {
        e.preventDefault()
        const selected = flattenedSuggestions[highlightedIndex]
        handleSelectSuggestion(selected.type, selected.value)
        return
      }
    } else if (e.key === 'Escape') {
      setIsSuggestionsOpen(false)
      setHighlightedIndex(-1)
    }
  }

  return (
    <div>
      <SeoMeta
        title="Харків Ріелтер — Агентство нерухомості у Харкові"
        description="Купити, продати або орендувати квартиру, будинок чи комерційну нерухомість у Харкові. Перевірена база об'єктів, єОселя, єВідновлення, 13 філій — надійно з 1996 року."
        url="/"
      />

      {/* Hero — cinematic, left-aligned with safe clipping for dropdown */}
      <section className="relative min-h-[calc(100dvh-6.5rem-env(safe-area-inset-bottom))] md:min-h-[calc(100dvh-2.25rem)] flex items-center bg-navy">
        {/* Background image positioned below fixed navbar so top sky & flagpole aren't clipped */}
        <div className="absolute inset-x-0 top-[68px] sm:top-[76px] bottom-0 overflow-hidden pointer-events-none">
          <picture className="block w-full h-full">
            <source media="(max-width: 767px)" srcSet={heroMobile} type="image/webp" />
            <img
              src={heroDesktop}
              alt="Харків Ріелтер - елітна нерухомість"
              width={2560}
              height={1440}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-[60%_center] sm:object-[center_32%]"
            />
          </picture>
          {/* Localized subtle halo strictly behind the title text — leaves city, snow, trees & flag 100% crisp and uncovered */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_55%_44%_at_26%_44%,rgba(12,26,52,0.36)_0%,rgba(12,26,52,0.10)_58%,transparent_100%)]"
          />
        </div>

        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 pt-20 pb-20 sm:pt-24 sm:pb-28 text-left">
          <p className="inline-flex px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-white/25 bg-[#16325B]/75 backdrop-blur-md text-white text-[11px] sm:text-xs tracking-[0.14em] sm:tracking-[0.25em] uppercase font-inter font-medium mb-4 sm:mb-5 shadow-md whitespace-nowrap">
            Корпорація нерухомості · з 1996 року
          </p>

          <h1 className="font-cormorant font-extrabold tracking-tight leading-[1.02] text-5xl sm:text-6xl lg:text-7xl xl:text-8xl mb-7 max-w-4xl [text-shadow:0_3px_18px_rgba(10,22,44,0.88),0_1px_3px_rgba(10,22,44,0.95)]">
            <span className="text-sky-300">Харків</span>
            <br />
            <span className="text-amber-300">Ріелтер</span>
          </h1>

          {/* Search pill with live popup autocomplete */}
          <div className="relative max-w-2xl lg:max-w-4xl z-30" ref={searchContainerRef}>
            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-0 w-full border border-white/30 bg-[#16325B]/70 backdrop-blur-xl rounded-2xl sm:rounded-full p-2 shadow-[0_18px_44px_rgba(10,24,48,0.36)]"
            >
              <div className="relative flex gap-1 rounded-lg sm:rounded-full bg-black/35 p-1 mx-1 shrink-0">
                <button
                  type="button"
                  onClick={handleSetDealSale}
                  tabIndex={0}
                  aria-pressed={deal === 'sale'}
                  className={cn(
                    'relative z-10 flex-1 px-5 py-2 rounded-md sm:rounded-full text-xs tracking-widest uppercase font-inter font-medium transition-colors cursor-pointer',
                    deal === 'sale' ? 'text-navy' : 'text-cream/75 hover:text-cream'
                  )}
                >
                  {deal === 'sale' && (
                    <motion.div
                      layoutId="home-deal-pill"
                      className="absolute inset-0 bg-white rounded-md sm:rounded-full shadow-sm -z-10"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                  Купити
                </button>
                <button
                  type="button"
                  onClick={handleSetDealRent}
                  tabIndex={0}
                  aria-pressed={deal === 'rent'}
                  className={cn(
                    'relative z-10 flex-1 px-5 py-2 rounded-md sm:rounded-full text-xs tracking-widest uppercase font-inter font-medium transition-colors cursor-pointer',
                    deal === 'rent' ? 'text-navy' : 'text-cream/75 hover:text-cream'
                  )}
                >
                  {deal === 'rent' && (
                    <motion.div
                      layoutId="home-deal-pill"
                      className="absolute inset-0 bg-white rounded-md sm:rounded-full shadow-sm -z-10"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                  Орендувати
                </button>
              </div>

              {/* Mobile Search Trigger opens full-screen solid-white modal above keyboard */}
              <div className="flex sm:hidden flex-1 items-center min-w-0 gap-1">
                <button
                  type="button"
                  onClick={handleOpenMobileSearch}
                  aria-label="Відкрити пошук нерухомості"
                  tabIndex={0}
                  className="flex-1 min-w-0 flex items-center gap-2.5 px-4 py-3 text-left outline-none"
                >
                  <Search className="w-4 h-4 text-white/85 shrink-0" aria-hidden="true" />
                  <span className={cn('text-sm truncate font-inter', query ? 'text-white font-medium' : 'text-white/90')}>
                    {query || 'Район, метро, ЖК, #ID або тел.'}
                  </span>
                </button>
                {query && (
                  <button
                    type="button"
                    onClick={handleClearQuery}
                    aria-label="Очистити поле пошуку"
                    tabIndex={0}
                    className="p-2 text-white/70 hover:text-white transition-colors mr-1 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Desktop Inline Search Input */}
              <div className="hidden sm:flex relative flex-1 items-center min-w-0">
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  value={query}
                  onChange={handleInputChange}
                  onFocus={handleInputFocus}
                  onKeyDown={handleKeyDown}
                  placeholder="Район, метро, вулиця, ЖК, #ID або тел. агента..."
                  aria-label="Пошук за районом, метро, вулицею, ЖК, кодом об'єкта або номером агента"
                  autoComplete="off"
                  spellCheck="false"
                  aria-expanded={isSuggestionsOpen && !isMobileSearchOpen}
                  aria-autocomplete="list"
                  aria-controls={isSuggestionsOpen && !isMobileSearchOpen ? 'hero-search-suggestions' : undefined}
                  className="w-full px-5 py-3 bg-transparent text-sm text-white placeholder:text-white/90 outline-none font-inter"
                />
                {query && (
                  <button
                    type="button"
                    onClick={handleClearQuery}
                    aria-label="Очистити поле пошуку"
                    className="p-1.5 text-white/70 hover:text-white transition-colors mr-2 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="px-8 py-3 bg-white text-navy rounded-full text-xs tracking-widest uppercase font-inter font-bold whitespace-nowrap hover:bg-cream transition-colors shadow-sm shrink-0"
              >
                Знайти
              </button>
            </form>

            {/* Live Autocomplete Dropdown Popup (Desktop) */}
            <AnimatePresence>
              {isSuggestionsOpen && !isMobileSearchOpen && (
                <motion.div
                  id="hero-search-suggestions"
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="hidden sm:block absolute top-full left-0 right-0 mt-2.5 bg-white rounded-2xl shadow-[0_24px_50px_rgba(15,23,42,0.28)] border border-border/80 overflow-hidden z-50 font-inter text-foreground"
                >
                  <div className="p-3 max-h-[min(320px,calc(100dvh-220px))] overflow-y-auto custom-scrollbar">
                  {searchIntent.type === 'tag' || searchIntent.type === 'phone' ? (
                    <div className="p-1">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleSelectSuggestion(
                            'query',
                            searchIntent.type === 'tag' ? `#${searchIntent.value}` : searchIntent.value
                          )
                        }}
                        tabIndex={0}
                        className="w-full text-left px-3.5 py-3 rounded-xl bg-navy/5 hover:bg-navy text-foreground hover:text-white transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-navy text-white group-hover:bg-white group-hover:text-navy flex items-center justify-center shrink-0 transition-colors">
                            {searchIntent.type === 'tag' ? (
                              <Hash className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Phone className="w-4 h-4" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">
                              {searchIntent.type === 'tag'
                                ? `Знайти об'єкт #${searchIntent.value}`
                                : `Всі об'єкти агента ${query.trim()}`}
                            </p>
                            <p className="text-xs text-muted-foreground group-hover:text-white/80 truncate">
                              {searchIntent.type === 'tag'
                                ? "Пошук по всій базі за кодом об'єкта"
                                : 'Показати оголошення за номером телефону'}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-white shrink-0 transition-colors" />
                      </button>
                    </div>
                  ) : suggestions.hasResults ? (
                    (() => {
                      const activeGroups = []
                      if (suggestions.metro?.length > 0) {
                        activeGroups.push({
                          id: 'metro',
                          title: 'Метро',
                          icon: TrainFront,
                          iconColor: 'text-blue-600',
                          dotColor: 'bg-blue-500',
                          items: suggestions.metro,
                          type: 'metro',
                          prefix: 'м. '
                        })
                      }
                      if (suggestions.districts?.length > 0) {
                        activeGroups.push({
                          id: 'districts',
                          title: 'Райони',
                          icon: MapPin,
                          iconColor: 'text-amber-500',
                          dotColor: 'bg-amber-500',
                          items: suggestions.districts,
                          type: 'district',
                          prefix: 'р-н '
                        })
                      }
                      if (suggestions.complexes?.length > 0) {
                        activeGroups.push({
                          id: 'complexes',
                          title: 'ЖК',
                          icon: Building2,
                          iconColor: 'text-purple-600',
                          dotColor: 'bg-purple-500',
                          items: suggestions.complexes,
                          type: 'complex',
                          prefix: ''
                        })
                      }
                      if (suggestions.streets?.length > 0) {
                        activeGroups.push({
                          id: 'streets',
                          title: 'Вулиці',
                          icon: Navigation,
                          iconColor: 'text-emerald-600',
                          dotColor: 'bg-emerald-500',
                          items: suggestions.streets,
                          type: 'street',
                          prefix: ''
                        })
                      }

                      const isSingleGroup = activeGroups.length === 1
                      const gridColsClass =
                        activeGroups.length === 4
                          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                          : activeGroups.length === 3
                            ? 'grid-cols-1 sm:grid-cols-3'
                            : activeGroups.length === 2
                              ? 'grid-cols-1 sm:grid-cols-2'
                              : 'grid-cols-1'

                      return (
                        <div className={cn('grid gap-2.5', gridColsClass)}>
                          {activeGroups.map((g) => {
                            const IconComp = g.icon
                            return (
                              <div key={g.id} className="min-w-0">
                                <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">
                                  <IconComp className={cn('w-3.5 h-3.5 shrink-0', g.iconColor)} />
                                  <span>{g.title}</span>
                                </div>
                                <div
                                  className={cn(
                                    'space-y-0.5',
                                    isSingleGroup && 'grid grid-cols-1 sm:grid-cols-3 gap-x-2.5 gap-y-0.5 space-y-0'
                                  )}
                                >
                                  {g.items.map((item) => {
                                    const flatIdx = flattenedSuggestions.findIndex(
                                      (x) => x.type === g.type && x.value === item.value
                                    )
                                    const isHighlighted = highlightedIndex === flatIdx
                                    return (
                                      <button
                                        key={item.value}
                                        type="button"
                                        onMouseDown={(e) => {
                                          e.preventDefault()
                                          handleSelectSuggestion(g.type, item.value)
                                        }}
                                        tabIndex={0}
                                        className={cn(
                                          'w-full text-left px-2 py-1.5 rounded-xl transition-colors flex items-center justify-between group cursor-pointer',
                                          isHighlighted
                                            ? 'bg-navy/10 text-navy font-semibold ring-1 ring-navy/20'
                                            : 'hover:bg-muted/80'
                                        )}
                                      >
                                        <div className="flex items-center gap-2 min-w-0">
                                          <span className={cn('w-2 h-2 rounded-full shrink-0', g.dotColor)} />
                                          <span className="text-xs sm:text-[13px] font-semibold text-foreground group-hover:text-navy truncate">
                                            {g.prefix}
                                            {item.label}
                                          </span>
                                        </div>
                                        <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-navy opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )
                    })()
                  ) : (
                    /* Friendly Empty State with Direct Search */
                    <div className="py-4 px-4 text-center">
                      <p className="text-xs sm:text-[13px] text-foreground/80 font-medium mb-1">
                        Не знайдено точних назв серед метро, районів, вулиць чи ЖК
                      </p>
                      <p className="text-xs text-muted-foreground mb-3">
                        Ви можете знайти «{query.trim()}» по всій базі описів та оголошень
                      </p>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleSelectSuggestion('query', query.trim())
                        }}
                        tabIndex={0}
                        className="inline-flex items-center gap-2 px-4 py-1.5 bg-navy text-white text-xs font-semibold rounded-xl hover:bg-navy/90 transition-colors shadow-sm"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Шукати «{query.trim()}» у каталозі</span>
                      </button>
                    </div>
                  )}

                  {/* Free Search fallback action at bottom when typing */}
                  {query.trim().length > 0 && searchIntent.type === 'text' && suggestions.hasResults && (
                    <div className="pt-2 mt-2 border-t border-border/50">
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault()
                          handleSelectSuggestion('query', query.trim())
                        }}
                        tabIndex={0}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl bg-muted/50 hover:bg-navy hover:text-white transition-colors flex items-center justify-between group cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Search className="w-3.5 h-3.5 text-gold shrink-0 group-hover:text-white transition-colors" />
                          <span className="text-xs font-semibold">Шукати всі об'єкти за запитом: «{query.trim()}»</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-white transition-colors shrink-0" />
                      </button>
                    </div>
                  )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <MobileSearchModal
          isOpen={isMobileSearchOpen}
          onClose={handleCloseMobileSearch}
          query={query}
          onQueryChange={handleInputChange}
          onClearQuery={handleClearQuery}
          deal={deal}
          onDealChange={setDeal}
          searchIntent={searchIntent}
          suggestions={suggestions}
          onSelectSuggestion={handleSelectSuggestion}
          onSubmit={handleSearch}
        />

        <a
          href="#featured"
          className="absolute bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#16325B]/75 hover:bg-[#16325B]/90 backdrop-blur-md border border-white/25 text-white shadow-md transition-colors"
        >
          <span className="text-[11px] tracking-widest uppercase font-inter font-semibold">
            Дивитись<span className="sr-only"> топові об&apos;єкти</span>
          </span>
          <ChevronDown className="w-3.5 h-3.5 animate-[subtle-float_2.2s_cubic-bezier(0.22,1,0.36,1)_infinite]" aria-hidden="true" />
        </a>
      </section>

      {/* Stats — signature royal-blue gradient band */}
      <section className="bg-gradient-to-r from-[#16325B] via-[#1B3B6B] to-[#1F4478]">
        <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-2 lg:grid-cols-4 gap-10">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <s.icon className="w-6 h-6 text-amber-300 mx-auto mb-4" />
              <p className="font-cormorant font-extrabold tracking-tight text-4xl sm:text-5xl text-white">{s.value}</p>
              <p className="text-sm text-blue-100/80 mt-2 font-inter">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured Properties */}
      <section id="featured" className="max-w-7xl mx-auto px-4 sm:px-6 py-24">
        <SectionHeader
          eyebrow="Перевірена підбірка"
          title="Актуальні пропозиції Харкова"
          subtitle="Добірка квартир із реальними фото та перевіреними документами — обирайте за ремонтом, бюджетом або державною програмою"
          className="mb-7 sm:mb-8"
        />

        {/* Category Filter Tabs + View All CTA */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-2 overflow-x-auto py-1 scrollbar-none flex-1 min-w-0">
            {FEATURED_CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const isSelected = activeCategory === cat.id
              const count = categoryCounts[cat.id] || 0
              return (
                <button
                  key={cat.id}
                  type="button"
                  tabIndex={0}
                  onClick={() => handleCategoryChange(cat.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-inter font-medium transition-all shrink-0 cursor-pointer',
                    isSelected
                      ? 'bg-navy text-white shadow-md shadow-navy/30 border border-navy ring-2 ring-primary/20'
                      : 'bg-card hover:bg-secondary text-muted-foreground hover:text-foreground border border-border'
                  )}
                >
                  <Icon className={cn('w-4 h-4', isSelected ? 'text-amber-300' : 'text-muted-foreground')} />
                  <span className={isSelected ? 'text-white font-semibold' : ''}>{cat.label}</span>
                  {count > 0 && (
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded-full text-[11px] font-semibold',
                        isSelected ? 'bg-white/20 text-white' : 'bg-secondary text-muted-foreground'
                      )}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <Link
            to={currentCategoryObj.catalogUrl}
            state={{ catalogPreset: currentCategoryObj.preset }}
            onMouseEnter={handlePrefetchCatalog}
            className="hidden md:inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-[#16325B] text-[#16325B] hover:text-white border border-slate-200/90 hover:border-[#16325B] shadow-[0_2px_10px_rgba(22,50,91,0.04)] text-xs sm:text-sm font-semibold font-inter transition-all shrink-0 whitespace-nowrap group"
          >
            <span>
              {categoryCounts[activeCategory] > 0
                ? `Дивитись усі ${categoryCounts[activeCategory].toLocaleString('uk-UA')}`
                : 'Весь каталог'}
            </span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Cards Grid / Carousel View */}
        <div {...carouselSwipe} className="touch-pan-y">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(itemsPerPage)].map((_, i) => (
                <PropertyCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredProperties.length === 0 ? (
            <div className="text-center py-16 bg-card border border-border rounded-2xl">
              <Building2 className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-foreground font-medium font-inter">
                У цій категорії зараз немає об'єктів
              </p>
              <button
                type="button"
                tabIndex={0}
                aria-label="Дивитися всі пропозиції"
                onClick={() => handleCategoryChange('renovated')}
                className="mt-4 px-5 py-2.5 gradient-brand text-white font-semibold text-xs rounded-full hover:opacity-95 transition-all font-inter shadow-sm cursor-pointer"
              >
                Показати квартири з ремонтом
              </button>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
              <motion.div
                key={`${activeCategory}-${safeCurrentSlide}`}
                custom={slideDirection}
                initial={{ opacity: 0, x: slideDirection * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: slideDirection * -24 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {visibleProperties.map((p, i) => (
                  <div key={p.id} className="h-full">
                    <PropertyCard property={p} priority={i === 0} />
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Unified Bottom Carousel Controls */}
        {totalPages > 1 && (() => {
          const maxDots = itemsPerPage === 1 ? 6 : 8
          const visibleCount = Math.min(totalPages, maxDots)
          const startPage = totalPages <= maxDots
            ? 0
            : Math.min(Math.max(0, safeCurrentSlide - Math.floor(maxDots / 2)), totalPages - maxDots)
          return (
            <div className="flex items-center justify-center gap-3 sm:gap-4 mt-9">
              <button
                type="button"
                tabIndex={0}
                aria-label="Попередні об'єкти"
                disabled={safeCurrentSlide === 0}
                onClick={handlePrevSlide}
                className={cn(
                  'w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center shrink-0 transition-all',
                  safeCurrentSlide === 0
                    ? 'border-slate-200/70 bg-white/50 text-slate-300 cursor-not-allowed'
                    : 'border-slate-200/90 bg-white hover:bg-[#16325B] hover:text-white hover:border-[#16325B] text-[#16325B] shadow-[0_2px_8px_rgba(22,50,91,0.06)] active:scale-95 cursor-pointer'
                )}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="flex items-center justify-center gap-0.5 px-2 py-1 rounded-full bg-white/80 border border-slate-200/70 shadow-[0_1px_4px_rgba(22,50,91,0.04)]">
                {[...Array(visibleCount)].map((_, offset) => {
                  const pageIndex = startPage + offset
                  const isCurrent = pageIndex === safeCurrentSlide
                  return (
                    <button
                      key={pageIndex}
                      type="button"
                      tabIndex={0}
                      aria-label={`Сторінка ${pageIndex + 1}`}
                      aria-current={isCurrent ? 'true' : undefined}
                      onClick={() => handleSlideDotClick(pageIndex)}
                      className="h-8 px-1.5 shrink-0 flex items-center justify-center cursor-pointer"
                    >
                      <span
                        className={cn(
                          'h-2 rounded-full transition-all duration-200 block',
                          isCurrent ? 'w-6 bg-[#16325B]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                        )}
                      />
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                tabIndex={0}
                aria-label="Наступні об'єкти"
                disabled={safeCurrentSlide >= totalPages - 1}
                onClick={handleNextSlide}
                className={cn(
                  'w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center shrink-0 transition-all',
                  safeCurrentSlide >= totalPages - 1
                    ? 'border-slate-200/70 bg-white/50 text-slate-300 cursor-not-allowed'
                    : 'border-slate-200/90 bg-white hover:bg-[#16325B] hover:text-white hover:border-[#16325B] text-[#16325B] shadow-[0_2px_8px_rgba(22,50,91,0.06)] active:scale-95 cursor-pointer'
                )}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )
        })()}

        <div className="text-center mt-6 md:hidden">
          <Link
            to={currentCategoryObj.catalogUrl}
            state={{ catalogPreset: currentCategoryObj.preset }}
            onMouseEnter={handlePrefetchCatalog}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white border border-slate-200/90 text-[#16325B] active:bg-[#16325B] active:text-white shadow-sm text-xs font-bold uppercase tracking-wider font-inter transition-colors"
          >
            <span>
              {categoryCounts[activeCategory] > 0
                ? `Дивитись усі ${categoryCounts[activeCategory].toLocaleString('uk-UA')}`
                : 'Весь каталог'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Why Us — editorial numbered cards */}
      <section className="bg-secondary/40 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <SectionHeader
            eyebrow="Наші переваги"
            title="Чому обирають нас"
            className="mb-12 sm:mb-14"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'ТОП-100 України & 30 років',
                desc: 'Входимо до офіційного рейтингу «ТОП-100 агенцій нерухомості України 2026» за версією ЛУН (платформи ЛУН, Flatfy, Rieltor, Bird). На ринку з 1996 року.',
                numColor: 'text-amber-700 group-hover:text-amber-800',
                barColor: 'bg-amber-600'
              },
              {
                num: '02',
                title: 'Професійна спільнота',
                desc: 'Дійсний член Асоціації фахівців з нерухомості України (АСНУ), Союзу ріелторів Харкова (ХСРіО) та Європейської Асоціації CEREAN.',
                numColor: 'text-sky-600 group-hover:text-sky-700',
                barColor: 'bg-sky-500'
              },
              {
                num: '03',
                title: 'Локальна експертиза',
                desc: 'Глибоке знання кожного району Харкова та області. Понад 100 кваліфікованих співробітників, які допоможуть з будь-яким запитом.',
                numColor: 'text-emerald-600 group-hover:text-emerald-700',
                barColor: 'bg-emerald-500'
              }
            ].map((item, i) => (
              <motion.div
                key={item.num}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="group p-8 rounded-2xl surface-card surface-card-hover relative overflow-hidden"
              >
                <div className="flex items-center justify-between mb-6">
                  <p className={`font-cormorant font-extrabold tracking-tight text-5xl transition-colors ${item.numColor}`}>
                    {item.num}
                  </p>
                  <span className={`h-1 w-10 rounded-full ${item.barColor} opacity-80 group-hover:w-14 transition-all duration-300`} />
                </div>
                <h3 className="font-cormorant font-bold text-2xl mb-3 text-foreground">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed font-inter">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* State Programs: eOselia & eRecovery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          align="center"
          eyebrow="Державна підтримка"
          title="Програми «єОселя» та «єВідновлення»"
          subtitle="Корпорація «Харків Ріелтер» — акредитований партнер банків. Забезпечуємо повний супровід від вибору нерухомості до реєстрації права власності."
          className="mb-10 sm:mb-12"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: єОселя */}
          <div className="surface-card surface-card-hover rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden group">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="px-3 py-1 bg-gold/10 text-gold text-xs font-bold font-inter rounded-full uppercase tracking-wider">
                  Пільгова іпотека від 3% до 7%
                </span>
                <span className="text-xs font-bold font-inter text-muted-foreground">Державна програма</span>
              </div>
              <h3 className="font-cormorant font-bold text-2xl sm:text-3xl text-foreground mb-3">
                Програма «єОселя»
              </h3>
              <p className="text-muted-foreground text-sm font-inter leading-relaxed mb-6">
                Кредитування житла за зниженими ставками для військовослужбовців, медиків, педагогів, науковців (3%), а також ветеранів, захисників та ВПО (7%).
              </p>
              <ul className="space-y-3 text-xs sm:text-sm font-inter text-foreground mb-8">
                <li className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Акредитація в банках: Ощадбанк, ПриватБанк, Укргазбанк</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Швидкий підбір об'єктів під нормативну площу та бюджет</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Award className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Супровід оцінки та банківської верифікації без черг</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/eoselia"
                className="flex-1 py-3 px-5 border border-gold/40 text-foreground hover:bg-gold/10 text-xs tracking-wider uppercase font-inter font-bold rounded-full text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Умови програми</span>
              </Link>
              <Link
                to="/kvartyry-eoselia-harkiv"
                className="flex-1 py-3 px-5 gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold rounded-full text-center hover:opacity-90 transition-opacity shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>Об'єкти єОселя</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 2: єВідновлення */}
          <div className="surface-card surface-card-hover rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden group">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="px-3 py-1 bg-emerald-600/10 text-emerald-800 text-xs font-bold font-inter rounded-full uppercase tracking-wider">
                  Сертифікати через «Дія»
                </span>
                <span className="text-xs font-bold font-inter text-muted-foreground">Компенсація</span>
              </div>
              <h3 className="font-cormorant font-bold text-2xl sm:text-3xl text-foreground mb-3">
                Програма «єВідновлення»
              </h3>
              <p className="text-muted-foreground text-sm font-inter leading-relaxed mb-6">
                Купівля нової квартири або будинку взамін зруйнованого житла за рахунок державного житлового сертифіката у Харкові та передмісті.
              </p>
              <ul className="space-y-3 text-xs sm:text-sm font-inter text-foreground mb-8">
                <li className="flex items-center gap-2.5">
                  <Hammer className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Повна юридична перевірка правовстановлюючих документів</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Hammer className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Безпечне бронювання коштів сертифіката через Дію</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Hammer className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Нотаріальне оформлення угоди без затримок та ризиків</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <Link
                to="/evidnovlennya"
                className="flex-1 py-3 px-5 border border-emerald-600/40 text-foreground hover:bg-emerald-600/10 text-xs tracking-wider uppercase font-inter font-bold rounded-full text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Умови програми</span>
              </Link>
              <Link
                to="/kvartyry-evidnovlennya-harkiv"
                className="flex-1 py-3 px-5 bg-emerald-700 text-white text-xs tracking-wider uppercase font-inter font-bold rounded-full text-center hover:bg-emerald-800 transition-colors shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>Об'єкти єВідновлення</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA — 3D volumetric spheres & frosted glass */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-24">
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
        >
          <GlassBanner
            eyebrow="Безкоштовна консультація"
            title="Готові розпочати пошук?"
            subtitle="Наші експерти допоможуть знайти ідеальний об'єкт під ваші запити та бюджет у Харкові"
            buttonLabel="Зв'язатися з нами"
            buttonTo="/kontakty"
          />
        </motion.div>
      </section>
    </div>
  )
}

export default HomePage
