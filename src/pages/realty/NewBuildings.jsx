import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, LayoutGroup } from 'framer-motion'
import {
  Search,
  MapPin,
  Building2,
  Home as HomeIcon,
  LayoutGrid,
  SlidersHorizontal,
  X,
  ArrowRight,
  Layers,
  Check,
  ChevronDown,
} from 'lucide-react'
import newBuildingsIndex from '@/data/newBuildingsIndex.json'
import { useCatalogObjects } from '@/lib/useCatalogObjects'
import { buildComplexLiveStats } from '@/lib/complexMatcher'
import PageHeader from '@/components/realty/PageHeader'
import CheckboxFilter from '@/components/realty/catalog/CheckboxFilter'
import { FilterTitle } from '@/components/realty/catalog/FilterPopover'
import ActiveFilterBadge from '@/components/realty/catalog/ActiveFilterBadge'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import SeoMeta from '@/components/seo/SeoMeta'
import JsonLd, { generateBreadcrumbSchema } from '@/components/seo/JsonLd'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'kr_novobudovy_filters_v2'
const PAGE_STEP = 24
const CLASS_ORDER = ['Економ', 'Комфорт', 'Бізнес', 'Преміум']

const METRO_DOT_BY_LINE = {
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
}

const isCottageComplex = (complex) =>
  /^(?:км|кп|таунхаус)\s/i.test(complex?.name || '') ||
  /-cottages$/i.test(complex?.slug || '') ||
  /-townhouse$/i.test(complex?.slug || '')

const readSavedState = () => {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

const getLayoutsWord = (count) => {
  const m10 = count % 10
  const m100 = count % 100
  if (m100 >= 11 && m100 <= 19) return 'планувань'
  if (m10 === 1) return 'планування'
  if (m10 >= 2 && m10 <= 4) return 'планування'
  return 'планувань'
}

const getFlatsWord = (count) => {
  const m10 = count % 10
  const m100 = count % 100
  if (m100 >= 11 && m100 <= 19) return 'квартир'
  if (m10 === 1) return 'квартира'
  if (m10 >= 2 && m10 <= 4) return 'квартири'
  return 'квартир'
}

const DeveloperSelectPopover = ({ options, value, onChange, triggerClassName = '' }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((opt) => opt.toLowerCase().includes(q))
  }, [options, query])

  const handleSelect = (nextValue) => {
    onChange(nextValue)
    setIsOpen(false)
    setQuery('')
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        className={cn(
          'relative w-full h-11 px-4 rounded-xl text-sm font-medium flex items-center justify-between gap-2.5 transition-colors border outline-none focus-visible:ring-2 focus-visible:ring-navy/20 cursor-pointer [&[data-state=open]>svg]:rotate-180',
          value
            ? 'bg-navy/[0.06] border-navy/35 text-[#16325B] font-semibold hover:bg-navy/10'
            : 'bg-slate-50/90 hover:bg-slate-100 border-slate-200/80 text-foreground',
          triggerClassName
        )}
      >
        <span className="truncate">{value || 'Забудовник'}</span>
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        className="w-[min(320px,calc(100vw-2rem))] p-3.5 flex flex-col max-w-[calc(100vw-1.5rem)] max-h-[min(420px,var(--radix-popover-content-available-height,calc(100dvh-6rem)))] surface-popover rounded-2xl overflow-hidden"
        side="bottom"
        sticky="always"
        avoidCollisions
        align="start"
        collisionPadding={{ top: 76, bottom: 16, left: 12, right: 12 }}
      >
        <FilterTitle className="mb-2.5 px-1 shrink-0">Забудовник</FilterTitle>

        {options.length > 6 && (
          <div className="relative mb-2.5 shrink-0">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Пошук забудовника..."
              aria-label="Пошук забудовника"
              className="w-full h-9 pl-8 pr-7 rounded-xl border border-slate-200/80 bg-slate-50/90 focus:bg-white focus:border-navy/45 text-xs font-inter text-foreground placeholder:text-slate-400 outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистити пошук забудовника"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-slate-200/70 text-muted-foreground cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        <div className="flex-1 min-h-0 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar space-y-0.5">
          <button
            type="button"
            onClick={() => handleSelect('')}
            className={cn(
              'w-full text-left px-3 py-2 text-xs font-inter rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer',
              !value
                ? 'bg-navy/[0.06] text-[#16325B] font-semibold'
                : 'text-foreground hover:bg-muted/70 font-medium'
            )}
          >
            <span>Усі забудовники</span>
            {!value && <Check className="w-3.5 h-3.5 text-[#16325B] shrink-0" aria-hidden="true" />}
          </button>

          {filteredOptions.map((dev) => {
            const isSelected = value === dev
            return (
              <button
                key={dev}
                type="button"
                onClick={() => handleSelect(isSelected ? '' : dev)}
                className={cn(
                  'w-full text-left px-3 py-2 text-xs font-inter rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer',
                  isSelected
                    ? 'bg-navy/[0.06] text-[#16325B] font-semibold'
                    : 'text-foreground hover:bg-muted/70 font-medium'
                )}
              >
                <span className="truncate">{dev}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#16325B] shrink-0" aria-hidden="true" />}
              </button>
            )
          })}

          {filteredOptions.length === 0 && (
            <p className="px-3 py-4 text-xs text-muted-foreground text-center font-inter">
              Нічого не знайдено
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const ComplexCard = ({ complex, liveStat, priority = false }) => {
  const [imgFailed, setImgFailed] = useState(false)
  const firstMetro = Array.isArray(complex.metro) && complex.metro.length > 0 ? complex.metro[0] : null
  const areaLabel =
    complex.areaMin && complex.areaMax
      ? complex.areaMin === complex.areaMax
        ? `${Math.round(complex.areaMin)} м²`
        : `${Math.round(complex.areaMin)}–${Math.round(complex.areaMax)} м²`
      : null
  const isKm = isCottageComplex(complex)

  return (
    <article className="group surface-card surface-card-hover rounded-[20px] overflow-hidden flex flex-col h-full">
      <Link
        to={`/novobudovy/${complex.slug}`}
        aria-label={`${complex.name} — характеристики та планування`}
        className="relative aspect-[4/3] overflow-hidden bg-slate-100 block shrink-0"
      >
        {complex.cover && !imgFailed ? (
          <img
            src={complex.cover}
            alt={`${complex.name}, Харків`}
            width={1014}
            height={570}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 will-change-transform"
          />
        ) : (
          <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-muted-foreground gap-2">
            {isKm ? (
              <HomeIcon className="w-10 h-10 opacity-30" aria-hidden="true" />
            ) : (
              <Building2 className="w-10 h-10 opacity-30" aria-hidden="true" />
            )}
            <span className="text-xs font-inter opacity-60 px-4 text-center">{complex.name}</span>
          </div>
        )}

        {complex.class && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg card-price-badge text-[11px] font-inter font-semibold tracking-wide">
            {complex.class}
          </span>
        )}

        {liveStat && liveStat.count > 0 && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#16325B]/92 backdrop-blur-sm text-white text-[11px] font-inter font-semibold shadow-sm">
              <span>
                {liveStat.count} {getFlatsWord(liveStat.count)} у базі
              </span>
              {liveStat.minPrice && (
                <>
                  <span className="opacity-45" aria-hidden="true">•</span>
                  <span>від ${liveStat.minPrice.toLocaleString('uk-UA')}</span>
                </>
              )}
            </span>
          </div>
        )}
      </Link>

      <div className="p-5 flex flex-col flex-1">
        {complex.developer && (
          <p className="text-[11px] font-inter font-medium text-muted-foreground truncate mb-1">
            {complex.developer}
          </p>
        )}

        <Link
          to={`/novobudovy/${complex.slug}`}
          className="font-cormorant font-extrabold text-xl text-foreground group-hover:text-navy transition-colors leading-snug mb-2 line-clamp-1"
        >
          {complex.name}
        </Link>

        {(complex.district || complex.address) && (
          <p className="text-xs text-muted-foreground font-inter flex items-start gap-1.5 mb-2 line-clamp-1">
            <MapPin className="w-3.5 h-3.5 text-gold shrink-0 mt-0.5" aria-hidden="true" />
            <span className="truncate">
              {[complex.district, complex.address].filter(Boolean).join(' · ')}
            </span>
          </p>
        )}

        {firstMetro && (
          <p className="text-xs text-foreground/80 font-inter flex items-center gap-1.5 mb-3 truncate">
            <span
              className={cn(
                'w-2 h-2 rounded-full shrink-0',
                METRO_DOT_BY_LINE[firstMetro.line] || 'bg-slate-400'
              )}
              aria-hidden="true"
            />
            <span className="truncate">
              м. {firstMetro.name}
              {firstMetro.walkMin
                ? ` · ${firstMetro.walkMin} хв пішки`
                : firstMetro.driveMin
                  ? ` · ${firstMetro.driveMin} хв на авто`
                  : ''}
            </span>
          </p>
        )}

        <div className="mt-auto pt-3.5 border-t border-border/60 flex items-center justify-between gap-2 text-xs font-inter">
          <div className="flex items-center gap-3 text-muted-foreground min-w-0 truncate">
            {complex.layoutsCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <LayoutGrid className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                <span>
                  {complex.layoutsCount} {getLayoutsWord(complex.layoutsCount)}
                </span>
              </span>
            ) : complex.floors ? (
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                <span>{complex.floors} пов.</span>
              </span>
            ) : (
              <span>{isKm ? 'Паспорт КМ' : 'Паспорт ЖК'}</span>
            )}
            {areaLabel && <span className="truncate hidden sm:inline">{areaLabel}</span>}
          </div>

          <Link
            to={`/novobudovy/${complex.slug}`}
            className="inline-flex items-center gap-1 font-semibold text-navy hover:underline shrink-0"
          >
            <span>Детальніше</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

const NewBuildingsPage = () => {
  const saved = useMemo(() => readSavedState(), [])

  const [kind, setKind] = useState(saved?.kind === 'km' ? 'km' : 'jk')
  const [search, setSearch] = useState(saved?.search || '')
  const [districts, setDistricts] = useState(Array.isArray(saved?.districts) ? saved.districts : [])
  const [classes, setClasses] = useState(Array.isArray(saved?.classes) ? saved.classes : [])
  const [developer, setDeveloper] = useState(saved?.developer || '')
  const [onlyWithLiveUnits, setOnlyWithLiveUnits] = useState(Boolean(saved?.onlyWithLiveUnits))
  const [visibleCount, setVisibleCount] = useState(
    Number.isInteger(saved?.visibleCount) && saved.visibleCount >= PAGE_STEP
      ? saved.visibleCount
      : PAGE_STEP
  )

  const { data: saleProperties = [] } = useCatalogObjects('sale')

  const liveStatsBySlug = useMemo(
    () => buildComplexLiveStats(newBuildingsIndex, saleProperties),
    [saleProperties]
  )

  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          kind,
          search,
          districts,
          classes,
          developer,
          onlyWithLiveUnits,
          visibleCount,
        })
      )
    } catch {
      // Storage unavailable
    }
  }, [kind, search, districts, classes, developer, onlyWithLiveUnits, visibleCount])

  const complexesByKind = useMemo(
    () => newBuildingsIndex.filter((c) => (kind === 'km' ? isCottageComplex(c) : !isCottageComplex(c))),
    [kind]
  )

  const districtOptions = useMemo(() => {
    const set = new Set()
    complexesByKind.forEach((c) => {
      if (c.district) set.add(c.district)
    })
    return [...set]
      .sort((a, b) => a.localeCompare(b, 'uk'))
      .map((d) => ({ value: d, label: d }))
  }, [complexesByKind])

  const classOptions = useMemo(() => {
    const set = new Set()
    complexesByKind.forEach((c) => {
      if (c.class) set.add(c.class)
    })
    return CLASS_ORDER.filter((cls) => set.has(cls)).map((cls) => ({ value: cls, label: cls }))
  }, [complexesByKind])

  const developersList = useMemo(() => {
    const counts = new Map()
    complexesByKind.forEach((c) => {
      if (c.developer) {
        counts.set(c.developer, (counts.get(c.developer) || 0) + 1)
      }
    })
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'uk'))
      .map(([dev]) => dev)
  }, [complexesByKind])

  const filteredComplexes = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = complexesByKind.filter((c) => {
      if (districts.length > 0 && !districts.includes(c.district)) return false
      if (classes.length > 0 && !classes.includes(c.class)) return false
      if (developer && c.developer !== developer) return false
      if (kind === 'jk' && onlyWithLiveUnits && !liveStatsBySlug.has(c.slug)) return false
      if (q) {
        const hay = `${c.name} ${c.developer} ${c.address} ${c.district} ${(c.metro || []).map((m) => m.name).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      const aLive = liveStatsBySlug.get(a.slug)?.count || 0
      const bLive = liveStatsBySlug.get(b.slug)?.count || 0
      const scoreA = (aLive > 0 ? 400 : 0) + (a.layoutsCount > 0 ? 200 : 0) + (a.cover ? 100 : 0) + Math.min(aLive, 30) * 4 + Math.min(a.layoutsCount, 50)
      const scoreB = (bLive > 0 ? 400 : 0) + (b.layoutsCount > 0 ? 200 : 0) + (b.cover ? 100 : 0) + Math.min(bLive, 30) * 4 + Math.min(b.layoutsCount, 50)
      if (scoreB !== scoreA) return scoreB - scoreA
      return a.name.localeCompare(b.name, 'uk')
    })
  }, [complexesByKind, search, districts, classes, developer, kind, onlyWithLiveUnits, liveStatsBySlug])

  const hasActiveFilters = Boolean(
    search.trim() ||
      districts.length > 0 ||
      classes.length > 0 ||
      developer ||
      (kind === 'jk' && onlyWithLiveUnits)
  )

  const handleKindChange = (nextKind) => {
    if (nextKind === kind) return
    setKind(nextKind)
    setDistricts([])
    setClasses([])
    setDeveloper('')
    setOnlyWithLiveUnits(false)
    setVisibleCount(PAGE_STEP)
  }

  const handleResetFilters = () => {
    setSearch('')
    setDistricts([])
    setClasses([])
    setDeveloper('')
    setOnlyWithLiveUnits(false)
    setVisibleCount(PAGE_STEP)
  }

  const handleFilterChange = (setter) => (val) => {
    setter(val)
    setVisibleCount(PAGE_STEP)
  }

  const handleShowMore = () => {
    setVisibleCount((prev) => prev + PAGE_STEP)
  }

  const displayedComplexes = filteredComplexes.slice(0, visibleCount)
  const remainingCount = Math.max(0, filteredComplexes.length - displayedComplexes.length)

  return (
    <div className="pt-24 pb-20">
      <SeoMeta
        title="Новобудови Харкова — ЖК, характеристики та планування квартир | Харків Ріелтер"
        description="Каталог новобудов та житлових комплексів Харкова: технічні характеристики, планування 1-, 2-, 3-кімнатних квартир та актуальні пропозиції продажу."
        url="/novobudovy"
      />
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: 'Головна', url: '/' },
          { name: 'Новобудови Харкова', url: '/novobudovy' },
        ])}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <PageHeader
          eyebrow="Новобудови Харкова"
          title="Житлові комплекси та планування"
          subtitle="Повний довідник житлових комплексів Харкова: технічні характеристики будинків, креслення планувань та актуальні квартири у продажу з нашої бази."
          className="mb-8"
        />

        {/* Catalog-style Filter Bar */}
        <section
          aria-label="Фільтри новобудов"
          className="surface-card rounded-2xl p-3 sm:p-4 flex flex-col gap-3 mb-4 relative z-30"
        >
          <LayoutGroup id="novobudovy-filter-bar">
            {(() => {
              const showSecondRow = kind === 'jk'
              return (
                <>
                  {/* Row 1: ЖК / КМ segmented switcher + Full-width Search (+ inline Developer on КМ tab) */}
                  <div
                    className={cn(
                      'flex flex-col md:flex-row md:items-center gap-3',
                      showSecondRow && 'border-b border-slate-200/70 pb-3'
                    )}
                  >
                    <div className="grid grid-cols-2 sm:inline-flex p-1 h-11 bg-slate-100/90 border border-slate-200/60 rounded-xl relative shrink-0">
                      {[
                        { id: 'jk', label: 'Житлові комплекси', shortLabel: 'ЖК' },
                        { id: 'km', label: 'КМ та таунхауси', shortLabel: 'КМ / Таунхауси' },
                      ].map((tab) => {
                        const isActive = kind === tab.id
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleKindChange(tab.id)}
                            aria-pressed={isActive}
                            className={cn(
                              'relative z-10 px-3.5 sm:px-4 text-xs tracking-wider uppercase font-inter font-semibold transition-colors rounded-lg whitespace-nowrap text-center flex items-center justify-center cursor-pointer',
                              isActive ? 'text-white' : 'text-muted-foreground hover:text-foreground'
                            )}
                          >
                            {isActive && (
                              <motion.div
                                layoutId="novobudovy-kind-pill"
                                className="absolute inset-0 gradient-gold shadow-sm rounded-lg -z-10"
                                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                              />
                            )}
                            <span className="hidden sm:inline">{tab.label}</span>
                            <span className="sm:hidden">{tab.shortLabel}</span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="relative flex-1 min-w-0 flex items-center">
                      <Search
                        className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none shrink-0"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => handleFilterChange(setSearch)(e.target.value)}
                        placeholder={
                          kind === 'km'
                            ? 'Назва котеджного містечка, адреса або забудовник...'
                            : 'Назва ЖК, вулиця, метро або забудовник...'
                        }
                        aria-label="Пошук новобудови"
                        className="w-full h-11 bg-slate-50/90 hover:bg-slate-100/80 focus:bg-white border border-slate-200/80 focus:border-navy/45 focus:ring-2 focus:ring-navy/15 rounded-xl pl-10 pr-9 text-sm font-inter text-foreground placeholder:text-slate-400 outline-none transition-all"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => handleFilterChange(setSearch)('')}
                          aria-label="Очистити пошук"
                          className="absolute right-2.5 p-1 rounded-lg hover:bg-slate-200/70 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    {!showSecondRow && developersList.length > 1 && (
                      <div className="md:w-64 shrink-0">
                        <DeveloperSelectPopover
                          options={developersList}
                          value={developer}
                          onChange={handleFilterChange(setDeveloper)}
                        />
                      </div>
                    )}
                  </div>

                  {/* Row 2 (ЖК tab): Full-width balanced 4-column filter grid */}
                  {showSecondRow && (
                    <div
                      className={cn(
                        'grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-inter',
                        liveStatsBySlug.size > 0 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                      )}
                    >
                      {districtOptions.length > 0 && (
                        <CheckboxFilter
                          label="Район"
                          title="Район Харкова"
                          options={districtOptions}
                          selected={districts}
                          onChange={handleFilterChange(setDistricts)}
                          triggerClassName="sm:w-full"
                          contentClassName="w-[min(420px,calc(100vw-2rem))]"
                        />
                      )}

                      {classOptions.length > 0 && (
                        <CheckboxFilter
                          label="Клас житла"
                          title="Клас нерухомості"
                          options={classOptions}
                          selected={classes}
                          onChange={handleFilterChange(setClasses)}
                          triggerClassName="sm:w-full"
                          contentClassName="w-[min(320px,calc(100vw-2rem))]"
                        />
                      )}

                      {developersList.length > 1 && (
                        <DeveloperSelectPopover
                          options={developersList}
                          value={developer}
                          onChange={handleFilterChange(setDeveloper)}
                        />
                      )}

                      {liveStatsBySlug.size > 0 && (
                        <button
                          type="button"
                          onClick={() => handleFilterChange(setOnlyWithLiveUnits)(!onlyWithLiveUnits)}
                          aria-pressed={onlyWithLiveUnits}
                          className={cn(
                            'w-full h-11 px-4 rounded-xl text-sm font-inter font-semibold transition-all flex items-center justify-center gap-2 border select-none cursor-pointer',
                            onlyWithLiveUnits
                              ? 'bg-navy text-white border-navy shadow-sm'
                              : 'bg-slate-50/90 hover:bg-navy/10 text-foreground border-slate-200/80 hover:border-navy/35'
                          )}
                        >
                          <Building2
                            className={cn('w-4 h-4 shrink-0', onlyWithLiveUnits ? 'text-white' : 'text-navy')}
                            aria-hidden="true"
                          />
                          <span className="truncate">Є квартири у продажу ({liveStatsBySlug.size})</span>
                        </button>
                      )}
                    </div>
                  )}
                </>
              )
            })()}
          </LayoutGroup>
        </section>

        {/* Results summary + active filter badges strip (matches Catalog layout) */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-6 px-1 text-xs font-inter">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-xs sm:text-sm font-medium">
              Знайдено <strong className="text-foreground font-bold">{filteredComplexes.length}</strong>{' '}
              {kind === 'km' ? 'КМ' : 'ЖК'}
            </span>

            {hasActiveFilters && (
              <span className="text-border hidden sm:inline" aria-hidden="true">|</span>
            )}

            {search.trim() && (
              <ActiveFilterBadge
                onRemove={() => handleFilterChange(setSearch)('')}
                removeLabel="Прибрати пошук"
              >
                Пошук: «{search.trim()}»
              </ActiveFilterBadge>
            )}
            {districts.map((d) => (
              <ActiveFilterBadge
                key={d}
                onRemove={() => handleFilterChange(setDistricts)(districts.filter((x) => x !== d))}
                removeLabel={`Прибрати ${d}`}
              >
                {d}
              </ActiveFilterBadge>
            ))}
            {classes.map((cls) => (
              <ActiveFilterBadge
                key={cls}
                onRemove={() => handleFilterChange(setClasses)(classes.filter((x) => x !== cls))}
                removeLabel={`Прибрати ${cls}`}
              >
                Клас: {cls}
              </ActiveFilterBadge>
            ))}
            {developer && (
              <ActiveFilterBadge
                onRemove={() => handleFilterChange(setDeveloper)('')}
                removeLabel="Прибрати забудовника"
              >
                {developer}
              </ActiveFilterBadge>
            )}
            {kind === 'jk' && onlyWithLiveUnits && (
              <ActiveFilterBadge
                onRemove={() => handleFilterChange(setOnlyWithLiveUnits)(false)}
                removeLabel="Прибрати фільтр наявності"
                isBold
              >
                Є квартири у продажу
              </ActiveFilterBadge>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-destructive hover:underline font-semibold cursor-pointer shrink-0"
            >
              Скинути фільтри
            </button>
          )}
        </div>

        {/* Results Grid */}
        {displayedComplexes.length === 0 ? (
          <div className="surface-card rounded-2xl py-16 px-6 text-center">
            <SlidersHorizontal className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" aria-hidden="true" />
            <h2 className="font-cormorant font-bold text-2xl text-foreground mb-2">
              {kind === 'km'
                ? 'Котеджних містечок за вашим запитом не знайдено'
                : 'Житлових комплексів за вашим запитом не знайдено'}
            </h2>
            <p className="text-sm text-muted-foreground font-inter mb-6">
              Спробуйте змінити параметри пошуку або скинути фільтри.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-6 py-3 rounded-full gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Скинути фільтри
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedComplexes.map((complex, idx) => (
                <ComplexCard
                  key={complex.slug}
                  complex={complex}
                  liveStat={liveStatsBySlug.get(complex.slug)}
                  priority={idx < 3}
                />
              ))}
            </div>

            {remainingCount > 0 && (
              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={handleShowMore}
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-card border border-border hover:border-navy/40 hover:text-navy text-foreground text-xs tracking-wider uppercase font-inter font-bold shadow-sm transition-all cursor-pointer"
                >
                  <span>Показати ще (залишилось {remainingCount})</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default NewBuildingsPage
