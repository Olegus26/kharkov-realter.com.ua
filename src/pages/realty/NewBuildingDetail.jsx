import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  MapPin,
  Layers,
  Hammer,
  Grid2x2,
  Shield,
  Flame,
  ArrowUpDown,
  DoorOpen,
  Wrench,
  Trees,
  Car,
  Zap,
  ShieldCheck,
  Award,
  LayoutGrid,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Calendar,
  BedDouble,
  Send,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  Check,
} from 'lucide-react'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import newBuildingsIndex from '@/data/newBuildingsIndex.json'
import { useCatalogObjects } from '@/lib/useCatalogObjects'
import { filterPropertiesForComplex } from '@/lib/complexMatcher'
import { submitLead } from '@/lib/leadService'
import { cn, formatPhone, getPhoneValidationError } from '@/lib/utils'
import { SectionHeader } from '@/components/realty/PageHeader'
import PropertyCard from '@/components/realty/PropertyCard'
import HoneypotField, { readHoneypot } from '@/components/realty/HoneypotField'
import SeoMeta from '@/components/seo/SeoMeta'
import JsonLd, { generateBreadcrumbSchema, generateNewBuildingSchema } from '@/components/seo/JsonLd'

const PropertyLocationMap = lazy(() => import('@/components/realty/PropertyLocationMap'))

const LAYOUTS_STEP = 24

const LAYOUT_SORT_OPTIONS = [
  { value: 'default', label: 'За замовчуванням' },
  { value: 'area_asc', label: 'Площа: від меншої' },
  { value: 'area_desc', label: 'Площа: від більшої' },
]

const METRO_DOT_BY_LINE = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
}

const SPEC_ICON_BY_NAME = {
  'клас': Award,
  'будинків': Building2,
  'поверховість': Layers,
  'технологія будівництва': Hammer,
  'стіни': Grid2x2,
  'утеплення': Shield,
  'тип опалення': Flame,
  'висота стелі': ArrowUpDown,
  'кількість квартир': DoorOpen,
  'ремонт': Wrench,
  'територія': Trees,
  'паркінг': Car,
  'резервне живлення': Zap,
  'укриття': ShieldCheck,
}

let cachedDetailsMap = null

const loadDetailsMap = async () => {
  if (cachedDetailsMap) return cachedDetailsMap
  const mod = await import('@/data/newBuildingsDetails.json')
  cachedDetailsMap = mod.default || mod
  return cachedDetailsMap
}

const getFlatsWord = (count) => {
  const m10 = count % 10
  const m100 = count % 100
  if (m100 >= 11 && m100 <= 19) return 'квартир'
  if (m10 === 1) return 'квартира'
  if (m10 >= 2 && m10 <= 4) return 'квартири'
  return 'квартир'
}

const getFlatsAccusativeWord = (count) => {
  const m10 = count % 10
  const m100 = count % 100
  if (m100 >= 11 && m100 <= 19) return 'квартир'
  if (m10 === 1) return 'квартиру'
  if (m10 >= 2 && m10 <= 4) return 'квартири'
  return 'квартир'
}

const getLayoutsWord = (count) => {
  const m10 = count % 10
  const m100 = count % 100
  if (m100 >= 11 && m100 <= 19) return 'планувань'
  if (m10 === 1) return 'планування'
  if (m10 >= 2 && m10 <= 4) return 'планування'
  return 'планувань'
}

const DetailSkeleton = () => (
  <div className="pt-24 pb-20">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 animate-pulse">
      <div className="h-4 w-48 bg-muted rounded mb-6" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
        <div className="lg:col-span-7 aspect-[16/9] bg-muted rounded-2xl" />
        <div className="lg:col-span-5 h-[360px] bg-muted rounded-2xl" />
      </div>
      <div className="h-56 bg-muted rounded-2xl mb-12" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-80 bg-muted rounded-2xl" />
        ))}
      </div>
    </div>
  </div>
)

const NewBuildingDetailPage = () => {
  const { slug } = useParams()
  const indexEntry = useMemo(
    () => newBuildingsIndex.find((c) => c.slug === slug) || null,
    [slug]
  )

  const [details, setDetails] = useState(() => (cachedDetailsMap && slug ? cachedDetailsMap[slug] || null : null))
  const [isLoadingDetails, setIsLoadingDetails] = useState(() => Boolean(indexEntry) && !cachedDetailsMap)

  const [activeSlide, setActiveSlide] = useState(0)
  const [failedGallerySrcs, setFailedGallerySrcs] = useState({})
  const [isGalleryLightboxOpen, setIsGalleryLightboxOpen] = useState(false)

  // Floor plan filter & zoom state
  const [selectedRooms, setSelectedRooms] = useState('all')
  const [layoutSort, setLayoutSort] = useState('default')
  const [isLayoutSortOpen, setIsLayoutSortOpen] = useState(false)
  const [visibleLayouts, setVisibleLayouts] = useState(LAYOUTS_STEP)
  const [zoomedLayoutIndex, setZoomedLayoutIndex] = useState(null)
  const [layoutZoomScale, setLayoutZoomScale] = useState(1)
  const [zoomFallbackSrcs, setZoomFallbackSrcs] = useState({})
  const [measuredLayoutDims, setMeasuredLayoutDims] = useState(null)

  // Consultation modal state
  const [isConsultOpen, setIsConsultOpen] = useState(false)
  const [consultForm, setConsultForm] = useState({ name: '', phone: '', note: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    setActiveSlide(0)
    setFailedGallerySrcs({})
    setIsGalleryLightboxOpen(false)
    setSelectedRooms('all')
    setLayoutSort('default')
    setVisibleLayouts(LAYOUTS_STEP)
    setZoomedLayoutIndex(null)
    setLayoutZoomScale(1)
    setZoomFallbackSrcs({})
    setMeasuredLayoutDims(null)
    setIsConsultOpen(false)
    setSubmitted(false)
    setErrorMsg('')

    if (!indexEntry) {
      setDetails(null)
      setIsLoadingDetails(false)
      return
    }

    if (cachedDetailsMap) {
      setDetails(cachedDetailsMap[slug] || null)
      setIsLoadingDetails(false)
      return
    }

    let cancelled = false
    setIsLoadingDetails(true)
    loadDetailsMap()
      .then((map) => {
        if (cancelled) return
        setDetails(map[slug] || null)
        setIsLoadingDetails(false)
      })
      .catch(() => {
        if (cancelled) return
        setDetails(null)
        setIsLoadingDetails(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug, indexEntry])

  const complex = details || indexEntry
  const matchName = complex?.name || ''

  const { data: saleProperties = [] } = useCatalogObjects('sale', { enabled: Boolean(complex) })
  const liveSaleUnits = useMemo(
    () => filterPropertiesForComplex(saleProperties, matchName),
    [saleProperties, matchName]
  )

  const minLivePrice = useMemo(() => {
    let min = Infinity
    liveSaleUnits.forEach((p) => {
      if (p.price > 0 && p.price < min) min = p.price
    })
    return Number.isFinite(min) ? min : null
  }, [liveSaleUnits])

  // Build gallery slides from real complex photos only (no third-party watermarked genplan maps)
  const gallerySlides = useMemo(() => {
    const rawImages = Array.isArray(details?.images) && details.images.length > 0
      ? details.images
      : complex?.cover
        ? [complex.cover]
        : []
    return rawImages.map((url, idx) => ({
      url,
      label: idx === 0 ? 'Фасад' : `Фото ${idx + 1}`,
    }))
  }, [details, complex])

  const allLayouts = useMemo(() => (Array.isArray(details?.layouts) ? details.layouts : []), [details])

  const roomTabs = useMemo(() => {
    const counts = new Map()
    allLayouts.forEach((l) => {
      const bucket = l.rooms >= 4 ? '4+' : l.rooms > 0 ? String(l.rooms) : 'other'
      counts.set(bucket, (counts.get(bucket) || 0) + 1)
    })
    const tabs = [{ key: 'all', label: 'Усі', count: allLayouts.length }]
    const ordered = [
      ['1', '1-кімн.'],
      ['2', '2-кімн.'],
      ['3', '3-кімн.'],
      ['4+', '4+ кімн.'],
      ['other', 'Інші'],
    ]
    ordered.forEach(([key, label]) => {
      if (counts.has(key)) {
        tabs.push({ key, label, count: counts.get(key) })
      }
    })
    return tabs
  }, [allLayouts])

  const filteredLayouts = useMemo(() => {
    const base = selectedRooms === 'all'
      ? allLayouts
      : allLayouts.filter((l) => {
          const bucket = l.rooms >= 4 ? '4+' : l.rooms > 0 ? String(l.rooms) : 'other'
          return bucket === selectedRooms
        })
    if (layoutSort === 'area_asc') {
      return [...base].sort((a, b) => (a.areaMin ?? Infinity) - (b.areaMin ?? Infinity))
    }
    if (layoutSort === 'area_desc') {
      return [...base].sort((a, b) => (b.areaMax ?? 0) - (a.areaMax ?? 0))
    }
    return base
  }, [allLayouts, selectedRooms, layoutSort])

  const displayedLayouts = filteredLayouts.slice(0, visibleLayouts)
  const remainingLayouts = Math.max(0, filteredLayouts.length - displayedLayouts.length)

  const handleOpenConsult = useCallback((prefillNote = '') => {
    setZoomedLayoutIndex(null)
    setIsGalleryLightboxOpen(false)
    setConsultForm((prev) => ({ ...prev, note: prefillNote }))
    setSubmitted(false)
    setErrorMsg('')
    setIsConsultOpen(true)
  }, [])

  const handleCloseConsult = useCallback(() => {
    setIsConsultOpen(false)
    setSubmitted(false)
    setErrorMsg('')
  }, [])

  const handleToggleLayoutZoom = useCallback(() => {
    setLayoutZoomScale((prev) => (prev > 1 ? 1 : 1.75))
  }, [])

  // Reset zoom level & measured fallback dimensions whenever active layout changes
  useEffect(() => {
    setLayoutZoomScale(1)
    setMeasuredLayoutDims(null)
  }, [zoomedLayoutIndex])

  // Keyboard navigation for modals/lightboxes
  useEffect(() => {
    const anyModalOpen = isGalleryLightboxOpen || zoomedLayoutIndex !== null || isConsultOpen
    if (!anyModalOpen || typeof document === 'undefined') return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isConsultOpen) {
          handleCloseConsult()
        } else if (zoomedLayoutIndex !== null) {
          setZoomedLayoutIndex(null)
        } else if (isGalleryLightboxOpen) {
          setIsGalleryLightboxOpen(false)
        }
        return
      }
      if (isGalleryLightboxOpen && gallerySlides.length > 1) {
        if (e.key === 'ArrowRight') {
          setActiveSlide((prev) => (prev + 1) % gallerySlides.length)
        } else if (e.key === 'ArrowLeft') {
          setActiveSlide((prev) => (prev - 1 + gallerySlides.length) % gallerySlides.length)
        }
      }
      if (zoomedLayoutIndex !== null && filteredLayouts.length > 1) {
        if (e.key === 'ArrowRight') {
          setZoomedLayoutIndex((prev) => (prev + 1) % filteredLayouts.length)
        } else if (e.key === 'ArrowLeft') {
          setZoomedLayoutIndex((prev) => (prev - 1 + filteredLayouts.length) % filteredLayouts.length)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [
    isGalleryLightboxOpen,
    zoomedLayoutIndex,
    isConsultOpen,
    gallerySlides.length,
    filteredLayouts.length,
    handleCloseConsult,
  ])

  const handleSubmitConsult = async (e) => {
    e.preventDefault()
    if (!consultForm.name.trim()) {
      setErrorMsg("Будь ласка, вкажіть ваше ім'я")
      return
    }
    const phoneErr = getPhoneValidationError(consultForm.phone)
    if (phoneErr) {
      setErrorMsg(phoneErr)
      return
    }

    setIsSubmitting(true)
    setErrorMsg('')

    const payload = {
      type: 'new_building_consultation',
      name: consultForm.name.trim(),
      phone: consultForm.phone.trim(),
      propertyTitle: complex?.name || '',
      honeypot: readHoneypot(e),
      message: consultForm.note.trim() || `Запит по житловому комплексу ${complex?.name || ''}`,
    }

    const res = await submitLead(payload)
    setIsSubmitting(false)

    if (res.success) {
      setSubmitted(true)
      setConsultForm({ name: '', phone: '', note: '' })
      return
    }
    setErrorMsg(res.error || 'Не вдалося надіслати заявку. Спробуйте ще раз або зателефонуйте нам.')
  }

  if (isLoadingDetails) {
    return <DetailSkeleton />
  }

  if (!complex) {
    return (
      <div className="pt-24 pb-20">
        <SeoMeta
          title="Житловий комплекс не знайдено | Харків Ріелтер"
          description="Перегляньте актуальний каталог новобудов та планувань Харкова."
          url={`/novobudovy/${slug || ''}`}
          noindex
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
          <div className="surface-card rounded-3xl max-w-xl mx-auto p-10">
            <Building2 className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" aria-hidden="true" />
            <h1 className="font-cormorant font-extrabold text-3xl text-foreground mb-3">
              Житловий комплекс не знайдено
            </h1>
            <p className="text-sm text-muted-foreground font-inter mb-8">
              Перейдіть до повного каталогу новобудов Харкова, щоб обрати комплекс і переглянути планування.
            </p>
            <Link
              to="/novobudovy"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold hover:opacity-90 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>До списку новобудов</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const activeSlideItem = gallerySlides[activeSlide] || null
  const activeSlideFailed = activeSlideItem ? Boolean(failedGallerySrcs[activeSlideItem.url]) : true
  const specs = Array.isArray(details?.specs) ? details.specs : []
  const zoomedLayout = zoomedLayoutIndex !== null ? filteredLayouts[zoomedLayoutIndex] : null

  const seoTitle = `${complex.name}, Харків — характеристики та планування квартир | Харків Ріелтер`
  const seoDesc = `${complex.name}${complex.address ? ` (${complex.address})` : ''}${complex.developer ? ` від ${complex.developer}` : ''}: технічні характеристики будинку${allLayouts.length > 0 ? `, ${allLayouts.length} планувань квартир` : ''} та актуальні пропозиції продажу в Харкові.`

  const quickStats = [
    complex.buildingsCount ? { label: 'Будинків', value: complex.buildingsCount } : null,
    complex.floors ? { label: 'Поверховість', value: complex.floors } : null,
    allLayouts.length > 0
      ? { label: 'Планувань', value: String(allLayouts.length) }
      : complex.class
        ? { label: 'Клас', value: complex.class }
        : null,
  ].filter(Boolean)

  const specByName = Object.fromEntries(specs.map((s) => [s.name.toLowerCase(), s.value]))
  const areaRangeLabel =
    complex.areaMin && complex.areaMax
      ? complex.areaMin === complex.areaMax
        ? `${Math.round(complex.areaMin)} м²`
        : `${Math.round(complex.areaMin)}–${Math.round(complex.areaMax)} м²`
      : ''
  const roomsRangeLabel =
    Array.isArray(complex.roomsAvailable) && complex.roomsAvailable.length > 0
      ? complex.roomsAvailable.map((r) => (r >= 4 ? '4+' : String(r))).join(', ') + ' кімн.'
      : ''

  const heroKeySpecs = [
    areaRangeLabel ? { label: 'Площі квартир', value: areaRangeLabel } : null,
    roomsRangeLabel ? { label: 'Кімнатність', value: roomsRangeLabel } : null,
    specByName['технологія будівництва']
      ? { label: 'Технологія', value: specByName['технологія будівництва'] }
      : null,
    specByName['тип опалення']
      ? { label: 'Опалення', value: specByName['тип опалення'] }
      : null,
    specByName['стіни'] ? { label: 'Стіни', value: specByName['стіни'] } : null,
    specByName['паркінг'] ? { label: 'Паркінг', value: specByName['паркінг'] } : null,
  ]
    .filter(Boolean)
    .slice(0, 4)

  return (
    <div className="pt-24 pb-20">
      <SeoMeta
        title={seoTitle}
        description={seoDesc}
        image={complex.cover || undefined}
        url={`/novobudovy/${complex.slug}`}
      />
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Головна', url: '/' },
          { name: 'Новобудови Харкова', url: '/novobudovy' },
          { name: complex.name, url: `/novobudovy/${complex.slug}` },
        ])}
      />
      <JsonLd data={generateNewBuildingSchema(details || complex)} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Unified Left-Aligned Breadcrumb (matches PropertyDetail) */}
        <nav aria-label="Хлібні крихти" className="py-5 sm:py-6 flex items-center gap-3 text-xs sm:text-sm font-inter">
          <Link
            to="/novobudovy"
            className="flex items-center gap-1.5 py-1.5 text-muted-foreground hover:text-gold transition-colors font-medium shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Усі новобудови</span>
          </Link>
          <span className="text-border" aria-hidden="true">/</span>
          <span className="text-muted-foreground truncate max-w-[220px] sm:max-w-md">{complex.name}</span>
        </nav>

        {/* Hero 2-column block */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch mb-12">
          {/* Gallery */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              onClick={activeSlideItem && !activeSlideFailed ? () => setIsGalleryLightboxOpen(true) : undefined}
              className={cn(
                'relative aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:flex-1 lg:min-h-[380px] overflow-hidden bg-slate-100 border border-border rounded-2xl group shadow-sm',
                activeSlideItem && !activeSlideFailed && 'cursor-zoom-in'
              )}
            >
              {activeSlideItem && !activeSlideFailed ? (
                <img
                  src={activeSlideItem.url}
                  alt={`${complex.name} — ${activeSlideItem.label}`}
                  width={1200}
                  height={675}
                  fetchPriority="high"
                  decoding="async"
                  onError={() =>
                    setFailedGallerySrcs((prev) => ({ ...prev, [activeSlideItem.url]: true }))
                  }
                  className="w-full h-full object-cover select-none"
                />
              ) : (
                <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-muted-foreground gap-2">
                  <Building2 className="w-12 h-12 opacity-30" aria-hidden="true" />
                  <span className="text-sm font-inter">{complex.name}</span>
                </div>
              )}

              {activeSlideItem && !activeSlideFailed && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsGalleryLightboxOpen(true)
                  }}
                  aria-label="Відкрити фото на весь екран"
                  className="absolute bottom-4 left-4 px-3 py-1.5 bg-black/55 hover:bg-black/75 backdrop-blur-md text-white text-xs font-inter font-medium rounded-full border border-white/15 flex items-center gap-1.5 transition-colors z-10 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>На весь екран</span>
                </button>
              )}

              {gallerySlides.length > 1 && (
                <>
                  <div className="absolute bottom-4 right-4 px-3 py-1 bg-black/55 backdrop-blur text-white text-[11px] tracking-widest uppercase font-inter rounded-full z-10 pointer-events-none">
                    {activeSlide + 1} / {gallerySlides.length}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveSlide((prev) => (prev - 1 + gallerySlides.length) % gallerySlides.length)
                    }}
                    aria-label="Попереднє фото"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/85 hover:bg-background border border-border flex items-center justify-center text-foreground hover:text-navy transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 z-10 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setActiveSlide((prev) => (prev + 1) % gallerySlides.length)
                    }}
                    aria-label="Наступне фото"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-background/85 hover:bg-background border border-border flex items-center justify-center text-foreground hover:text-navy transition-all opacity-90 sm:opacity-0 sm:group-hover:opacity-100 z-10 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Gallery thumbnails */}
            {gallerySlides.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {gallerySlides.map((slide, idx) => (
                  <button
                    key={`${slide.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveSlide(idx)}
                    aria-label={`Переглянути ${slide.label}`}
                    className={cn(
                      'relative shrink-0 h-16 w-24 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-white',
                      activeSlide === idx
                        ? 'border-navy shadow-sm'
                        : 'border-transparent opacity-70 hover:opacity-100 hover:border-border'
                    )}
                  >
                    <img
                      src={slide.url}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Summary & CTA Card */}
          <div className="lg:col-span-5 surface-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {complex.developer && (
                  <span className="text-xs tracking-[0.14em] uppercase text-gold font-inter font-semibold">
                    {complex.developer}
                  </span>
                )}
                {complex.class && (
                  <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-border text-[11px] font-inter font-semibold text-foreground">
                    {complex.class}
                  </span>
                )}
              </div>

              <h1 className="font-cormorant font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight leading-[1.12] mb-4">
                {complex.name}
              </h1>

              {(complex.address || complex.district) && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground font-inter mb-3">
                  <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {[complex.address, complex.district].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}

              {Array.isArray(complex.metro) && complex.metro.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-5">
                  {complex.metro.map((m) => (
                    <span
                      key={m.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-border text-xs font-inter text-foreground"
                    >
                      <span
                        className={cn('w-2 h-2 rounded-full shrink-0', METRO_DOT_BY_LINE[m.line] || 'bg-slate-400')}
                        aria-hidden="true"
                      />
                      <span>м. {m.name}</span>
                      {(m.walkMin || m.driveMin) && (
                        <span className="text-muted-foreground">
                          · {m.walkMin ? `${m.walkMin} хв пішки` : `${m.driveMin} хв авто`}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}

              {quickStats.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 py-4 border-y border-border/70">
                  {quickStats.map((st) => (
                    <div key={st.label} className="min-w-0">
                      <p className="font-inter font-bold text-base sm:text-lg text-foreground truncate">
                        {st.value}
                      </p>
                      <p className="text-[11px] text-muted-foreground font-inter mt-0.5">
                        {st.label}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {heroKeySpecs.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 border-b border-border/70 mb-5">
                  {heroKeySpecs.map((item) => (
                    <div key={item.label} className="min-w-0">
                      <p className="text-[11px] text-muted-foreground font-inter leading-tight">
                        {item.label}
                      </p>
                      <p className="font-inter font-semibold text-xs sm:text-[13px] text-foreground truncate mt-0.5" title={item.value}>
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={cn('space-y-2.5', heroKeySpecs.length === 0 && 'mt-5')}>
              {liveSaleUnits.length > 0 ? (
                <>
                  <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-border flex items-center justify-between gap-2 text-xs font-inter mb-1">
                    <span className="text-muted-foreground">
                      У нашій базі зараз{' '}
                      <strong className="text-foreground font-bold">
                        {liveSaleUnits.length} {getFlatsWord(liveSaleUnits.length)}
                      </strong>
                    </span>
                    {minLivePrice && (
                      <span className="font-bold text-navy whitespace-nowrap">
                        від ${minLivePrice.toLocaleString('uk-UA')}
                      </span>
                    )}
                  </div>

                  <Link
                    to="/flats"
                    state={{
                      catalogPreset: {
                        reset: true,
                        deal: 'sale',
                        searchComplex: matchName,
                      },
                    }}
                    className="w-full py-3.5 px-5 rounded-full gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold hover:opacity-90 transition-opacity shadow-sm flex items-center justify-center gap-2"
                  >
                    <span>
                      Дивитись {liveSaleUnits.length} {getFlatsAccusativeWord(liveSaleUnits.length)} в ЖК
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleOpenConsult(`Цікавить консультація по ${complex.name}.`)}
                    className="w-full py-3 px-5 rounded-full border border-navy/25 bg-card hover:bg-muted text-navy text-xs tracking-wider uppercase font-inter font-bold transition-colors cursor-pointer"
                  >
                    Консультація по ЖК
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenConsult(`Цікавлять актуальні квартири у ${complex.name}.`)
                    }
                    className="w-full py-3.5 px-5 rounded-full gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold hover:opacity-90 transition-opacity shadow-sm cursor-pointer"
                  >
                    Запитати актуальні варіанти в ЖК
                  </button>
                  <Link
                    to="/flats"
                    className="w-full py-3 px-5 rounded-full border border-border bg-card hover:bg-muted text-foreground text-xs tracking-wider uppercase font-inter font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Перейти до каталогу квартир</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Project Characteristics Grid */}
        {specs.length > 0 && (
          <section className="mb-14" id="specs">
            <SectionHeader
              eyebrow="Паспорт проєкту"
              title="Характеристики проєкту"
              subtitle="Основні технічні параметри житлового комплексу"
              className="mb-7"
            />

            <div className="surface-card rounded-2xl p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
                {specs.map((spec) => {
                  const IconComp = SPEC_ICON_BY_NAME[spec.name.toLowerCase()] || Building2
                  return (
                    <div key={spec.name} className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-navy flex items-center justify-center shrink-0 mt-0.5">
                        <IconComp className="w-[18px] h-[18px]" strokeWidth={1.8} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-inter font-bold text-sm sm:text-[15px] text-foreground leading-snug break-words">
                          {spec.value}
                        </p>
                        <p className="text-xs text-muted-foreground font-inter mt-0.5">
                          {spec.name.toLowerCase()}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* Floor Plans Section */}
        {allLayouts.length > 0 && (
          <section className="mb-14" id="layouts">
            <SectionHeader
              eyebrow="Архітектура"
              title={`Планування квартир у ${complex.name}`}
              subtitle={`${allLayouts.length} ${getLayoutsWord(allLayouts.length)} — натисніть на будь-яке креслення для збільшення`}
              className="mb-5"
            />

            {/* Aligned Room Filters + Sort Toolbar */}
            {(roomTabs.length > 2 || allLayouts.length > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                {roomTabs.length > 2 ? (
                  <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Фільтр планувань за кімнатністю">
                    {roomTabs.map((tab) => {
                      const isActive = selectedRooms === tab.key
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => {
                            setSelectedRooms(tab.key)
                            setVisibleLayouts(LAYOUTS_STEP)
                          }}
                          className={cn(
                            'h-9 px-4 rounded-full text-xs font-inter font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5',
                            isActive
                              ? 'bg-navy text-white border-navy shadow-sm'
                              : 'bg-card text-foreground border-border hover:bg-muted/70'
                          )}
                        >
                          <span>{tab.label}</span>
                          <span
                            className={cn(
                              'text-[11px] px-1.5 py-0.5 rounded-full leading-none',
                              isActive ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                            )}
                          >
                            {tab.count}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                ) : (
                  <div />
                )}

                {allLayouts.length > 1 && (
                  <Popover open={isLayoutSortOpen} onOpenChange={setIsLayoutSortOpen}>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label="Сортування планувань"
                        className="flex items-center gap-2 h-9 bg-white hover:bg-slate-50 text-foreground text-xs font-inter font-semibold rounded-full px-4 outline-none transition-colors border border-slate-200/80 shadow-[0_1px_4px_rgba(22,50,91,0.04)] shrink-0 cursor-pointer"
                      >
                        <span>
                          {LAYOUT_SORT_OPTIONS.find((opt) => opt.value === layoutSort)?.label ||
                            LAYOUT_SORT_OPTIONS[0].label}
                        </span>
                        <ChevronDown
                          className={cn(
                            'w-3.5 h-3.5 text-muted-foreground transition-transform duration-200',
                            isLayoutSortOpen && 'rotate-180'
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-52 p-1.5 rounded-2xl surface-popover z-50" align="end">
                      <div className="space-y-0.5">
                        {LAYOUT_SORT_OPTIONS.map((opt) => {
                          const isSelected = layoutSort === opt.value
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setLayoutSort(opt.value)
                                setIsLayoutSortOpen(false)
                              }}
                              className={cn(
                                'w-full text-left px-3 py-2 text-xs font-inter rounded-xl transition-colors font-medium flex items-center justify-between cursor-pointer',
                                isSelected
                                  ? 'bg-navy/[0.06] text-[#16325B] font-semibold'
                                  : 'text-foreground hover:bg-muted/70'
                              )}
                            >
                              <span>{opt.label}</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#16325B] shrink-0" aria-hidden="true" />}
                            </button>
                          )
                        })}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {displayedLayouts.map((layout, idx) => (
                <article
                  key={layout.id}
                  className="surface-card surface-card-hover rounded-2xl overflow-hidden flex flex-col group"
                >
                  <button
                    type="button"
                    onClick={() => setZoomedLayoutIndex(idx)}
                    aria-label={`Збільшити планування ${layout.roomsLabel}, ${layout.area}`}
                    className="relative aspect-square bg-white p-4 flex items-center justify-center border-b border-border/60 cursor-zoom-in overflow-hidden"
                  >
                    <img
                      src={layout.image}
                      alt={`Планування ${complex.name} — ${layout.roomsLabel}, ${layout.area}`}
                      width={layout.w || 600}
                      height={layout.h || 600}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span
                      className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-slate-100/90 text-navy flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-hidden="true"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <div className="p-4 flex flex-col gap-2.5 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-inter font-extrabold text-base text-foreground">
                        {layout.area || layout.roomsLabel}
                      </p>
                      <span className="text-xs font-inter font-medium text-muted-foreground shrink-0">
                        {layout.roomsLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground font-inter pt-2 border-t border-border/50">
                      {layout.floors && (
                        <span className="inline-flex items-center gap-1 truncate" title={`Поверхи: ${layout.floors}`}>
                          <Layers className="w-3 h-3 text-gold shrink-0" aria-hidden="true" />
                          <span className="truncate">Пов.: {layout.floors}</span>
                        </span>
                      )}
                      {layout.building && (
                        <span className="inline-flex items-center gap-1 truncate" title={layout.building}>
                          <Building2 className="w-3 h-3 text-gold shrink-0" aria-hidden="true" />
                          <span className="truncate">{layout.building}</span>
                        </span>
                      )}
                      {layout.delivery && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Calendar className="w-3 h-3 text-gold shrink-0" aria-hidden="true" />
                          <span className="truncate">{layout.delivery}</span>
                        </span>
                      )}
                      {layout.status && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <LayoutGrid className="w-3 h-3 text-gold shrink-0" aria-hidden="true" />
                          <span className="truncate">{layout.status}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {remainingLayouts > 0 && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleLayouts((prev) => prev + LAYOUTS_STEP)}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-card border border-border hover:border-navy/40 hover:text-navy text-foreground text-xs tracking-wider uppercase font-inter font-bold shadow-sm transition-all cursor-pointer"
                >
                  <span>Показати ще планування ({remainingLayouts})</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* Live Apartments from CRM */}
        {liveSaleUnits.length > 0 && (
          <section className="mb-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <SectionHeader
                eyebrow="Актуально у продажу"
                title={`Квартири у ${complex.name}`}
                subtitle="Перевірені пропозиції з нашої актуальної бази об'єктів"
              />
              <Link
                to="/flats"
                state={{
                  catalogPreset: {
                    reset: true,
                    deal: 'sale',
                    searchComplex: matchName,
                  },
                }}
                className="inline-flex items-center gap-1.5 text-xs font-inter font-bold uppercase tracking-wider text-navy hover:underline shrink-0"
              >
                <span>Дивитись усі {liveSaleUnits.length}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {liveSaleUnits.slice(0, 6).map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </section>
        )}

        {/* Location Map */}
        {complex.lat && complex.lng && (
          <section className="mb-8">
            <Suspense
              fallback={
                <div className="h-[320px] rounded-2xl border border-border bg-card animate-pulse" />
              }
            >
              <PropertyLocationMap
                explicitCoords={[complex.lat, complex.lng]}
                explicitAddress={[complex.name, complex.address, complex.district].filter(Boolean).join(' · ')}
              />
            </Suspense>
          </section>
        )}
      </div>

      {/* Gallery Fullscreen Lightbox */}
      {isGalleryLightboxOpen &&
        activeSlideItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Галерея ${complex.name}`}
            onClick={() => setIsGalleryLightboxOpen(false)}
            className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full flex flex-col items-center"
            >
              <div className="w-full flex items-center justify-between text-white mb-3 px-1">
                <span className="text-sm font-inter font-semibold">
                  {complex.name} · {activeSlideItem.label} ({activeSlide + 1}/{gallerySlides.length})
                </span>
                <button
                  type="button"
                  onClick={() => setIsGalleryLightboxOpen(false)}
                  aria-label="Закрити галерею"
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative w-full max-h-[80dvh] flex items-center justify-center bg-black/40 rounded-2xl overflow-hidden">
                <img
                  src={activeSlideItem.url}
                  alt={`${complex.name} — ${activeSlideItem.label}`}
                  className="max-h-[78dvh] max-w-full object-contain rounded-xl"
                />
                {gallerySlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlide((prev) => (prev - 1 + gallerySlides.length) % gallerySlides.length)
                      }
                      aria-label="Попереднє фото"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveSlide((prev) => (prev + 1) % gallerySlides.length)}
                      aria-label="Наступне фото"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Floor Plan Zoom Lightbox */}
      {zoomedLayout &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const zoomedSrc =
              zoomFallbackSrcs[zoomedLayout.id] || zoomedLayout.zoomImage || zoomedLayout.image
            const natW = zoomedLayout.w || measuredLayoutDims?.w || 0
            const natH = zoomedLayout.h || measuredLayoutDims?.h || 0
            const isSmallScan = natW > 0 && natH > 0 && Math.max(natW, natH) < 560
            const baseWidthPx = isSmallScan ? Math.min(Math.round(natW * 2), 620) : null
            const isZoomedIn = layoutZoomScale > 1
            const zoomedWidthPx = Math.round(
              (baseWidthPx || Math.min(natW || 720, 740)) * layoutZoomScale
            )

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-label={`Планування ${complex.name}`}
                onClick={() => setZoomedLayoutIndex(null)}
                className="fixed inset-0 z-[130] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bg-card border border-border rounded-3xl max-w-4xl w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col"
                >
                  <div className="px-5 sm:px-6 py-4 border-b border-border flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-inter truncate">{complex.name}</p>
                      <h2 className="font-cormorant font-extrabold text-xl sm:text-2xl text-foreground truncate">
                        {zoomedLayout.roomsLabel} · {zoomedLayout.area}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                      {filteredLayouts.length > 1 && (
                        <span className="text-xs text-muted-foreground font-inter mr-1">
                          {zoomedLayoutIndex + 1} / {filteredLayouts.length}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={handleToggleLayoutZoom}
                        aria-label={isZoomedIn ? 'Повернути звичайний масштаб' : 'Збільшити креслення'}
                        title={isZoomedIn ? 'Зменшити' : 'Збільшити'}
                        className="w-9 h-9 rounded-full border border-border hover:bg-muted flex items-center justify-center text-foreground transition-colors cursor-pointer"
                      >
                        {isZoomedIn ? (
                          <ZoomOut className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <ZoomIn className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomedLayoutIndex(null)}
                        aria-label="Закрити вікно планування"
                        className="w-10 h-10 rounded-full hover:bg-muted flex items-center justify-center text-foreground transition-colors cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="relative bg-white">
                    <div
                      className={cn(
                        'w-full flex items-center justify-center px-4 sm:px-16 py-6',
                        isZoomedIn
                          ? 'h-[56dvh] min-h-[340px] max-h-[560px] overflow-auto items-start justify-start'
                          : 'min-h-[320px] sm:min-h-[460px]'
                      )}
                    >
                      <img
                        key={zoomedLayout.id}
                        src={zoomedSrc}
                        alt={`Планування ${complex.name} — ${zoomedLayout.roomsLabel}, ${zoomedLayout.area}`}
                        onClick={handleToggleLayoutZoom}
                        onLoad={(e) => {
                          if (!zoomedLayout.w && e.currentTarget.naturalWidth > 0) {
                            setMeasuredLayoutDims({
                              w: e.currentTarget.naturalWidth,
                              h: e.currentTarget.naturalHeight,
                            })
                          }
                        }}
                        onError={() => {
                          if (zoomedSrc !== zoomedLayout.image && zoomedLayout.image) {
                            setZoomFallbackSrcs((prev) => ({
                              ...prev,
                              [zoomedLayout.id]: zoomedLayout.image,
                            }))
                          }
                        }}
                        style={
                          isZoomedIn
                            ? { width: `${zoomedWidthPx}px` }
                            : baseWidthPx
                              ? { width: `${baseWidthPx}px` }
                              : undefined
                        }
                        className={cn(
                          'h-auto object-contain select-none transition-[width] duration-200',
                          isZoomedIn
                            ? 'max-w-none mx-auto cursor-zoom-out'
                            : 'max-h-[56dvh] max-w-full cursor-zoom-in'
                        )}
                      />
                    </div>

                    {filteredLayouts.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedLayoutIndex(
                              (prev) => (prev - 1 + filteredLayouts.length) % filteredLayouts.length
                            )
                          }
                          aria-label="Попереднє планування"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 border border-border shadow-md hover:bg-slate-50 text-navy flex items-center justify-center transition-colors cursor-pointer z-10"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedLayoutIndex((prev) => (prev + 1) % filteredLayouts.length)
                          }
                          aria-label="Наступне планування"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 border border-border shadow-md hover:bg-slate-50 text-navy flex items-center justify-center transition-colors cursor-pointer z-10"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="px-5 sm:px-6 py-4 border-t border-border bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-inter text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <BedDouble className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                        <span>{zoomedLayout.roomsLabel}</span>
                      </span>
                      {zoomedLayout.floors && (
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                          <span>Поверхи: {zoomedLayout.floors}</span>
                        </span>
                      )}
                      {zoomedLayout.building && (
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                          <span>{zoomedLayout.building}</span>
                        </span>
                      )}
                      {zoomedLayout.delivery && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                          <span>{zoomedLayout.delivery}</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleOpenConsult(
                          `Цікавить планування у ${complex.name}: ${zoomedLayout.roomsLabel}, ${zoomedLayout.area}${zoomedLayout.building ? `, ${zoomedLayout.building}` : ''}.`
                        )
                      }
                      className="px-6 py-3 rounded-full gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold hover:opacity-90 transition-opacity shadow-sm shrink-0 cursor-pointer"
                    >
                      Підібрати квартиру з таким плануванням
                    </button>
                  </div>
                </div>
              </div>
            )
          })(),
          document.body
        )}

      {/* Consultation Modal */}
      {isConsultOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Консультація по ${complex.name}`}
            onClick={handleCloseConsult}
            className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl relative"
            >
              <button
                type="button"
                onClick={handleCloseConsult}
                aria-label="Закрити форму"
                className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <p className="text-xs tracking-[0.2em] uppercase text-gold font-inter font-semibold mb-1.5">
                {complex.name}
              </p>
              <h2 className="font-cormorant font-extrabold text-2xl sm:text-3xl text-foreground mb-2">
                Підбір квартири в ЖК
              </h2>
              <p className="text-xs text-muted-foreground font-inter mb-5">
                Залиште контакти — наш експерт надішле актуальні ціни та вільні варіанти у цьому комплексі.
              </p>

              {submitted ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" aria-hidden="true" />
                  <p className="font-inter font-bold text-base text-emerald-900">Заявку прийнято</p>
                  <p className="text-xs text-emerald-800 font-inter mt-1">
                    Експерт зв&apos;яжеться з вами найближчим часом.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitConsult} className="relative space-y-3.5 font-inter">
                  <HoneypotField />
                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-red-50 text-red-600 text-xs border border-red-200">
                      {errorMsg}
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">
                      Ваше ім&apos;я *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Олександр"
                      value={consultForm.name}
                      onChange={(e) => setConsultForm((prev) => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">
                      Номер телефону *
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      placeholder="+380 (50) 000-00-00"
                      value={consultForm.phone}
                      onChange={(e) =>
                        setConsultForm((prev) => ({
                          ...prev,
                          phone: formatPhone(e.target.value, prev.phone),
                        }))
                      }
                      className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:border-navy"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">
                      Коментар або побажання
                    </label>
                    <textarea
                      rows={3}
                      value={consultForm.note}
                      onChange={(e) => setConsultForm((prev) => ({ ...prev, note: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:border-navy resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 rounded-full gradient-gold text-white text-xs tracking-wider uppercase font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{isSubmitting ? 'Надсилання...' : 'Отримати варіанти в ЖК'}</span>
                  </button>

                  <p className="text-xs text-emerald-800 flex items-center justify-center gap-1.5 pt-1 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>Без спаму — відповість профільний експерт</span>
                  </p>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

export default NewBuildingDetailPage
