import { useMemo, useEffect, useCallback, useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Heart, Trash2, AlertCircle, Share2, Check, BookmarkPlus, Users, ArrowRight, X } from 'lucide-react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import PropertyCard, { PropertyCardSkeleton } from '@/components/realty/PropertyCard'
import { useCatalogObjects, readSnapshot } from '@/lib/useCatalogObjects'
import { useFavorites } from '@/lib/FavoritesContext'
import { trackShareFavorites } from '@/lib/analytics'
import SeoMeta from '@/components/seo/SeoMeta'
import { cn } from '@/lib/utils'

export const MAX_SHARED_IDS = 100

export const parseSharedIds = (rawParam) => {
  if (rawParam === null || rawParam === undefined) {
    return { hasIdsParam: false, ids: [] }
  }

  const seen = new Set()
  const ids = []

  String(rawParam)
    .split(',')
    .forEach((part) => {
      if (ids.length >= MAX_SHARED_IDS) return
      const token = part.trim()
      if (!/^[1-9]\d*$/.test(token)) return
      const normalized = String(Number(token))
      if (seen.has(normalized)) return
      seen.add(normalized)
      ids.push(normalized)
    })

  return { hasIdsParam: true, ids }
}

const getDeclension = (count) => {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod100 >= 11 && mod100 <= 19) return "об'єктів"
  if (mod10 === 1) return "об'єкт"
  if (mod10 >= 2 && mod10 <= 4) return "об'єкти"
  return "об'єктів"
}

const copyTextToClipboard = async (text) => {
  if (typeof window === 'undefined' || !text) return false

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below for restricted mobile WebViews
    }
  }

  if (typeof document === 'undefined') return false

  try {
    const el = document.createElement('textarea')
    el.value = text
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.opacity = '0'
    document.body.appendChild(el)
    el.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(el)
    return copied
  } catch {
    return false
  }
}

const FavoritesPage = () => {
  const { favorites, favoriteItems, saveFavoriteItem, addFavorites, removeFavorite } = useFavorites()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [copiedShare, setCopiedShare] = useState(false)
  const [importNoticeCount, setImportNoticeCount] = useState(0)
  const shareTimerRef = useRef(null)
  const importTimerRef = useRef(null)

  const rawIdsParam = searchParams.has('ids') ? searchParams.get('ids') : null
  const sharedState = useMemo(() => parseSharedIds(rawIdsParam), [rawIdsParam])
  const isSharedMode = sharedState.hasIdsParam
  const activeIds = isSharedMode ? sharedState.ids : favorites
  const needsCatalog = activeIds.length > 0

  const {
    data: saleCatalog = [],
    isLoading: isSaleLoading,
    isFetching: isSaleFetching,
  } = useCatalogObjects('sale', { enabled: needsCatalog, skipIdleDelay: true })

  const {
    data: rentCatalog = [],
    isLoading: isRentLoading,
    isFetching: isRentFetching,
  } = useCatalogObjects('rent', { enabled: needsCatalog, skipIdleDelay: true })

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current)
      if (importTimerRef.current) clearTimeout(importTimerRef.current)
    }
  }, [])

  const resolvedMap = useMemo(() => {
    const map = new Map()

    // 1. Offline/saved personal items cache
    Object.values(favoriteItems || {}).forEach((item) => {
      if (item?.id) map.set(String(item.id), item)
    })

    // 2. LocalStorage snapshots (quick fallback before full catalog loads)
    const saleSnap = readSnapshot('sale') || []
    const rentSnap = readSnapshot('rent') || []
    ;[...saleSnap, ...rentSnap].forEach((item) => {
      if (item?.id) map.set(String(item.id), item)
    })

    // 3. Live full catalog data from /api/catalog (highest priority — fresh prices & statuses)
    ;[...saleCatalog, ...rentCatalog].forEach((item) => {
      if (item?.id) map.set(String(item.id), item)
    })

    return map
  }, [favoriteItems, saleCatalog, rentCatalog])

  const isResolvingCatalog =
    needsCatalog &&
    (isSaleLoading ||
      isRentLoading ||
      (saleCatalog.length === 0 && isSaleFetching) ||
      (rentCatalog.length === 0 && isRentFetching))

  // Persist resolved live objects ONLY in personal Mode A (never overwrite visitor's storage in shared Mode B)
  useEffect(() => {
    if (isSharedMode || favorites.length === 0) return
    favorites.forEach((id) => {
      const resolved = resolvedMap.get(String(id))
      if (resolved?.id) {
        saveFavoriteItem(resolved)
      }
    })
  }, [isSharedMode, favorites, resolvedMap, saveFavoriteItem])

  const resolvedProperties = useMemo(() => {
    return activeIds.map((id) => {
      const stringId = String(id)
      return resolvedMap.get(stringId) || { id: stringId, isMissing: true }
    })
  }, [activeIds, resolvedMap])

  const handleRemoveFavorite = useCallback(
    (id) => {
      removeFavorite(id)
    },
    [removeFavorite]
  )

  const handleShareFavorites = useCallback(async () => {
    if (typeof window === 'undefined' || favorites.length === 0) return
    const shareIds = favorites.slice(0, MAX_SHARED_IDS).join(',')
    const shareUrl = `${window.location.origin}/favorites?ids=${shareIds}`
    const copied = await copyTextToClipboard(shareUrl)
    if (!copied) return

    trackShareFavorites(favorites.length)
    setCopiedShare(true)
    if (shareTimerRef.current) clearTimeout(shareTimerRef.current)
    shareTimerRef.current = setTimeout(() => {
      setCopiedShare(false)
    }, 3000)
  }, [favorites])

  const handleAddAllSharedToPersonal = useCallback(() => {
    if (sharedState.ids.length === 0) return

    const existingSet = new Set(favorites.map((id) => String(id)))
    const newlyAddedCount = sharedState.ids.filter((id) => !existingSet.has(String(id))).length

    const itemsById = {}
    sharedState.ids.forEach((id) => {
      const item = resolvedMap.get(String(id))
      if (item?.id) {
        itemsById[String(id)] = item
      }
    })

    addFavorites(sharedState.ids, itemsById)
    setImportNoticeCount(newlyAddedCount > 0 ? newlyAddedCount : sharedState.ids.length)
    if (importTimerRef.current) clearTimeout(importTimerRef.current)
    importTimerRef.current = setTimeout(() => {
      setImportNoticeCount(0)
    }, 5000)

    navigate('/favorites', { replace: true })
  }, [sharedState.ids, favorites, resolvedMap, addFavorites, navigate])

  const handleGoToPersonalFavorites = useCallback(() => {
    navigate('/favorites', { replace: true })
  }, [navigate])

  const handleDismissImportNotice = useCallback(() => {
    setImportNoticeCount(0)
  }, [])

  const pageTitle = isSharedMode
    ? `Підбірка об'єктів (${sharedState.ids.length})`
    : "Збережені об'єкти"

  const seoDescription = isSharedMode
    ? `Перегляд збереженої підбірки нерухомості у Харкові (${sharedState.ids.length} ${getDeclension(sharedState.ids.length)}) на сайті Харків Ріелтер.`
    : "Ваш персональний список збережених оголошень нерухомості у Харкові. Порівнюйте ціни, планування та зв'язуйтесь з агентом."

  // Empty state (Mode A empty personal list OR Mode B empty/invalid ?ids=)
  if (activeIds.length === 0) {
    return (
      <div className="min-h-[calc(100dvh-2.25rem)] bg-background pt-28 sm:pt-32 pb-20">
        <SeoMeta
          title={pageTitle}
          description={seoDescription}
          url="/favorites"
          noindex
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6 mb-12">
            <div>
              <p className="text-[11px] tracking-[0.3em] uppercase text-muted-foreground font-inter mb-2">
                {isSharedMode ? 'ПОДІЛЕНА ПІДБІРКА' : 'ОБРАНЕ'}
              </p>
              <h1 className="font-inter font-bold text-4xl sm:text-5xl tracking-tight text-foreground">
                {isSharedMode ? "Підбірка об'єктів" : "Збережені об'єкти"}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground font-inter">0 об'єктів</p>
          </div>

          <div className="flex flex-col items-center justify-center text-center px-6 py-20 sm:py-28 bg-card rounded-3xl shadow-sm border border-border">
            <div className="w-16 h-16 rounded-full border-2 border-border flex items-center justify-center mb-6 text-muted-foreground">
              <Heart className="w-8 h-8" strokeWidth={1.5} />
            </div>
            <p className="font-inter font-medium text-2xl text-foreground mb-2">
              {isSharedMode ? 'Посилання на підбірку порожнє або некоректне' : 'В обраному поки порожньо'}
            </p>
            <p className="text-muted-foreground font-inter mb-8 text-sm max-w-md">
              {isSharedMode
                ? "У посиланні не знайдено коректних кодів об'єктів. Ви можете перейти до свого обраного або обрати житло у каталозі."
                : "Натисніть на серце біля об'єкта у каталозі або на його сторінці, щоб зберегти його тут"}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {isSharedMode && (
                <button
                  type="button"
                  tabIndex={0}
                  onClick={handleGoToPersonalFavorites}
                  aria-label="До мого обраного"
                  className="px-7 py-3.5 bg-white border border-border hover:bg-muted text-[#16325B] text-xs tracking-widest uppercase font-inter font-semibold rounded-full transition-colors cursor-pointer"
                >
                  До мого обраного {favorites.length > 0 ? `(${favorites.length})` : ''}
                </button>
              )}
              <Link
                to="/flats"
                tabIndex={0}
                aria-label="Перейти до каталогу"
                className="px-8 py-3.5 gradient-gold text-white text-xs tracking-widest uppercase font-inter font-semibold rounded-full hover:opacity-90 transition-opacity shadow-md inline-flex items-center gap-2"
              >
                <span>Перейти до каталогу</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100dvh-2.25rem)] bg-background pt-28 sm:pt-32 pb-20">
      <SeoMeta
        title={pageTitle}
        description={seoDescription}
        url="/favorites"
        noindex
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6 mb-8">
          <div>
            <p className="text-[11px] tracking-[0.3em] uppercase text-muted-foreground font-inter mb-2">
              {isSharedMode ? 'ПОДІЛЕНА ПІДБІРКА' : 'ОБРАНЕ'}
            </p>
            <h1 className="font-inter font-bold text-4xl sm:text-5xl tracking-tight text-foreground">
              {isSharedMode ? "Підбірка об'єктів" : "Збережені об'єкти"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground font-inter font-medium">
              {activeIds.length} {getDeclension(activeIds.length)}
            </p>

            {!isSharedMode && (
              <button
                type="button"
                tabIndex={0}
                onClick={handleShareFavorites}
                aria-label="Поділитися списком обраних об'єктів"
                className={cn(
                  'inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs tracking-wider uppercase font-inter font-bold transition-all shadow-sm cursor-pointer',
                  copiedShare
                    ? 'bg-emerald-600 text-white shadow-emerald-600/20'
                    : 'gradient-gold text-white hover:opacity-95'
                )}
              >
                {copiedShare ? (
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{copiedShare ? 'Посилання скопійовано' : 'Поділитися обраним'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Share Clipboard Toast Banner (Mode A) */}
        {!isSharedMode && copiedShare && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-inter shadow-sm"
          >
            <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Посилання на ваше обране скопійовано — надішліть його клієнту, рієлтору або друзям у месенджер.</span>
          </div>
        )}

        {/* Import Success Notice (after merging shared list into Mode A) */}
        {!isSharedMode && importNoticeCount > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-inter shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Підбірку успішно додано до вашого обраного!</span>
            </div>
            <button
              type="button"
              tabIndex={0}
              onClick={handleDismissImportNotice}
              aria-label="Закрити сповіщення"
              className="w-11 h-11 rounded-full hover:bg-emerald-100 flex items-center justify-center text-emerald-800 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Mode B Banner: Viewing Someone Else's Shared List */}
        {isSharedMode && (
          <div className="mb-8 rounded-2xl border border-slate-200 bg-gradient-to-br from-[#EAF2FB] via-[#F5F9FE] to-white p-5 sm:p-6 shadow-[0_6px_24px_rgba(22,50,91,0.06)]">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#16325B] text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="font-inter font-bold text-base sm:text-lg text-[#16325B] leading-snug">
                    Ви переглядаєте чужий список обраного ({sharedState.ids.length} {getDeclension(sharedState.ids.length)})
                  </p>
                  <p className="font-inter text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    Ваше власне обране не змінено. Натискайте на сердечко на окремих картках, щоб зберегти лише потрібні варіанти, або додайте весь список одразу.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  tabIndex={0}
                  onClick={handleAddAllSharedToPersonal}
                  aria-label="Додати всі об'єкти з підбірки в моє обране"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 gradient-gold text-white text-xs tracking-wider uppercase font-inter font-bold rounded-full hover:opacity-95 transition-opacity shadow-md cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Додати все в моє обране</span>
                </button>

                <button
                  type="button"
                  tabIndex={0}
                  onClick={handleGoToPersonalFavorites}
                  aria-label="Перейти до мого обраного"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white hover:bg-slate-50 border border-slate-300 text-[#16325B] text-xs tracking-wider uppercase font-inter font-bold rounded-full transition-colors shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <Heart className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
                  <span>До мого обраного{favorites.length > 0 ? ` (${favorites.length})` : ''}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {resolvedProperties.map((item, idx) => {
            if (item.isMissing) {
              if (isResolvingCatalog) {
                return (
                  <PropertyCardSkeleton key={`loading-${item.id}`} />
                )
              }

              return (
                <div
                  key={`missing-${item.id}`}
                  className="bg-card border border-border/80 rounded-2xl p-6 flex flex-col justify-between h-[400px] text-center shadow-sm"
                >
                  <div className="flex flex-col items-center pt-8">
                    <div className="w-14 h-14 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center mb-4">
                      <AlertCircle className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <p className="font-semibold text-foreground mb-2">Об'єкт #{item.id}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed px-2">
                      Оголошення знято з публікації, продано або застаріло в базі даних.
                    </p>
                  </div>

                  {!isSharedMode ? (
                    <button
                      type="button"
                      tabIndex={0}
                      aria-label={`Видалити об'єкт ${item.id} з обраного`}
                      onClick={() => handleRemoveFavorite(item.id)}
                      className="w-full py-3 px-4 rounded-xl border border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 text-xs font-medium tracking-wider uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      Видалити з обраного
                    </button>
                  ) : (
                    <Link
                      to="/flats"
                      tabIndex={0}
                      className="w-full py-3 px-4 rounded-xl border border-border hover:bg-muted text-xs font-medium tracking-wider uppercase transition-colors flex items-center justify-center gap-2 text-foreground"
                    >
                      <span>Шукати схожі</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )
            }

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.35) }}
              >
                <PropertyCard property={item} />
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default FavoritesPage
