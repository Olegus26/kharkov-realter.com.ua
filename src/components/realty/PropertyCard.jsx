import { memo, useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BedDouble, Maximize2, MapPin, Heart, Building, Home, Hammer } from 'lucide-react'
import { cn, getOptimizedImageUrl, CARD_IMG_WIDTH, CARD_IMG_QUALITY } from '@/lib/utils'
import { useFavorites } from '@/lib/FavoritesContext'
import { UI_TEXT } from '@/lib/i18n'

const PROGRAM_BADGES = [
  { key: 'erecovery', label: 'єВідновлення', icon: Hammer, className: 'bg-emerald-700/95 backdrop-blur-md text-white' },
  { key: 'eoselia', label: 'єОселя', icon: Home, className: 'bg-gradient-to-r from-[#16325B]/95 to-[#1F4478]/95 backdrop-blur-md text-white' },
]

const STATUS_STAMPS = [
  { key: 'is_sold', src: '/images/stamps/stamp-sold.webp', alt: 'Продано' },
  { key: 'deposit', src: '/images/stamps/stamp-deposit.webp', alt: 'Завдаток' },
]

const escapeRegExp = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const formatPrice = (price, deal) => {
  if (!price) return '—'
  if (deal === 'rent') return `${price.toLocaleString('uk-UA')} грн`
  if (price >= 1_000_000) return `$${(price / 1_000_000).toFixed(2)} млн`
  return `$${price.toLocaleString('uk-UA')}`
}

const buildPropertyAlt = (property, displayAddress) => {
  const typeLabel =
    property.type === 'house'
      ? 'будинок'
      : property.type === 'commercial'
        ? 'комерційне приміщення'
        : 'квартира'
  const parts = [
    property.rooms ? `${property.rooms}-кімнатна` : '',
    typeLabel,
    property.area ? `${property.area} м²` : '',
    displayAddress || property.region || '',
    'Харків',
  ].filter(Boolean)
  return parts.join(', ')
}

export const PropertyCardSkeleton = () => (
  <div
    aria-hidden="true"
    className="surface-card rounded-[20px] overflow-hidden flex flex-col h-full"
  >
    <div className="aspect-[4/3] bg-slate-200/70 animate-pulse relative">
      <div className="absolute bottom-3 left-3 w-28 h-8 rounded-lg bg-white/80" />
    </div>
    <div className="p-4 sm:p-5 flex flex-col flex-grow gap-2.5">
      <div className="h-5 w-4/5 rounded-md bg-slate-200/75 animate-pulse" />
      <div className="h-3.5 w-3/5 rounded-md bg-slate-100 animate-pulse" />
      <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="h-3.5 w-14 rounded bg-slate-100 animate-pulse" />
        <div className="h-3.5 w-14 rounded bg-slate-100 animate-pulse" />
        <div className="h-3.5 w-16 rounded bg-slate-100 animate-pulse" />
      </div>
    </div>
  </div>
)

const PropertyCard = memo(({ property, className = '', priority = false }) => {
  const { isFavorite, toggleFavorite } = useFavorites()
  const liked = isFavorite(property.id)
  const [failedSrcs, setFailedSrcs] = useState({})
  const [fallbackRawSrcs, setFallbackRawSrcs] = useState({})
  const t = UI_TEXT.uk.card

  const stamp = STATUS_STAMPS.find(({ key }) => property[key])

  const coverPhotoSrc = useMemo(() => {
    const first = Array.isArray(property.images) ? property.images.find(Boolean) : ''
    return first || property.image_url || ''
  }, [property.images, property.image_url])

  const pricePerM2 = property.price && property.area
    ? Math.round(property.price / property.area)
    : null

  const formattedPricePerM2 = useMemo(() => {
    if (!pricePerM2) return null
    if (property.deal === 'rent') {
      return `${pricePerM2.toLocaleString('uk-UA')} грн/м²`
    }
    return `$${pricePerM2.toLocaleString('uk-UA')}/м²`
  }, [pricePerM2, property.deal])

  const safeBuilding = property.type === 'house' ? '' : property.building

  const displayAddress = useMemo(() => {
    const parts = [property.street, safeBuilding].filter(Boolean)
    if (parts.length > 0) return parts.join(', ')
    const strippedTitle =
      property.title
        ?.replace(/^(\d+-кімн\.\s+)?(квартира|будинок|пентхаус|вілла|комерційне\s+приміщення|приміщення|об'єкт)[,\s]*/i, '')
        ?.replace(/\s*\([^)]*\)$/, '')
        ?.trim() || property.title
    if (property.type === 'house' && property.building) {
      return strippedTitle?.replace(new RegExp(`,\\s*${escapeRegExp(property.building)}\\b`, 'i'), '').trim()
    }
    return strippedTitle
  }, [property.street, safeBuilding, property.title, property.type, property.building])

  const displayLandmark = useMemo(() => {
    if (property.mregion) {
      if (property.metro && !property.mregion.toLowerCase().includes(property.metro.toLowerCase())) {
        return `${property.mregion} • м. ${property.metro}`
      }
      return property.mregion
    }
    if (property.metro) return `м. ${property.metro}`
    if (property.region) return property.region
    if (property.location) {
      let loc = property.location
      if (property.street) loc = loc.replace(new RegExp(`[,\\s]*${escapeRegExp(property.street)}[^,]*`, 'gi'), '')
      if (property.building) loc = loc.replace(new RegExp(`[,\\s]*${escapeRegExp(property.building)}`, 'gi'), '')
      loc = loc.replace(/^[,\\s]+|[,\\s]+$/g, '').trim()
      return loc || property.location
    }
    return ''
  }, [property.mregion, property.metro, property.region, property.location, property.street, property.building])

  const visibleBadges = useMemo(() => {
    const list = []
    for (const badge of PROGRAM_BADGES) {
      if (property[badge.key]) {
        list.push(badge)
      }
    }
    return list.slice(0, 2)
  }, [property])

  const handleToggleFavorite = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    toggleFavorite(property.id, property)
  }, [property, toggleFavorite])

  const optimizedImageUrl = useMemo(() => {
    if (!coverPhotoSrc) return ''
    if (fallbackRawSrcs[coverPhotoSrc]) return coverPhotoSrc
    return getOptimizedImageUrl(coverPhotoSrc, CARD_IMG_WIDTH, CARD_IMG_QUALITY)
  }, [coverPhotoSrc, fallbackRawSrcs])

  const imageAlt = useMemo(
    () => buildPropertyAlt(property, displayAddress),
    [property, displayAddress]
  )

  const handleImageError = () => {
    if (coverPhotoSrc && !fallbackRawSrcs[coverPhotoSrc] && optimizedImageUrl !== coverPhotoSrc) {
      setFallbackRawSrcs((prev) => ({ ...prev, [coverPhotoSrc]: true }))
      return
    }
    if (coverPhotoSrc) {
      setFailedSrcs((prev) => ({ ...prev, [coverPhotoSrc]: true }))
    }
  }

  const isImageMissing = !coverPhotoSrc || Boolean(failedSrcs[coverPhotoSrc])

  const handleStampError = (e) => {
    e.currentTarget.style.display = 'none'
  }

  const areaParts = [property.area, property.area_live, property.area_kitchen].filter((v) => v > 0)
  const areaSummary = areaParts.length > 0 ? `${areaParts.join(' / ')} м²` : null
  const areaTitle = [
    property.area > 0 ? `${t.areaTotal}: ${property.area} м²` : '',
    property.area_live > 0 ? `${t.areaLive}: ${property.area_live} м²` : '',
    property.area_kitchen > 0 ? `${t.areaKitchen}: ${property.area_kitchen} м²` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <article
      className={cn(
        'group surface-card surface-card-hover rounded-[20px] overflow-hidden flex flex-col h-full',
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Link to={`/obekti/${property.id}`} className="block w-full h-full">
          {isImageMissing ? (
            <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-muted-foreground">
              <Building className="w-10 h-10 opacity-30" aria-hidden="true" />
            </div>
          ) : (
            <img
              src={optimizedImageUrl}
              alt={imageAlt}
              width={720}
              height={540}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              onError={handleImageError}
              className={cn(
                'w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 will-change-transform',
                property.is_sold && 'grayscale-[35%]'
              )}
            />
          )}

          {stamp && (
            <div className="absolute inset-0 bg-black/30 backdrop-blur-[0.5px] flex items-center justify-center pointer-events-none">
              <img
                src={stamp.src}
                alt={stamp.key === 'is_sold' ? t.soldAlt : t.depositAlt}
                width={400}
                height={400}
                loading="lazy"
                decoding="async"
                className="w-3/4 h-3/4 object-contain scale-110 drop-shadow-xl"
                onError={handleStampError}
              />
            </div>
          )}

          {/* Top-left Badges (capped at max 2 for visual clarity) */}
          {visibleBadges.length > 0 && (
            <div className="absolute top-3 left-3 right-14 flex flex-wrap gap-1.5">
              {visibleBadges.map(({ key, label, icon: Icon, className: badgeClass }) => (
                <span
                  key={key}
                  className={cn('flex items-center gap-1.5 px-2.5 py-1 text-[11px] tracking-wide font-inter font-semibold rounded-lg shadow-md', badgeClass)}
                >
                  {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
                  {label}
                </span>
              ))}
            </div>
          )}

          {/* Dense frosted white Price & Price/m² badges readable on any dark or bright photo */}
          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
            <div className="card-price-badge px-3 py-1.5 rounded-lg flex items-baseline gap-1">
              <p className="font-inter text-lg sm:text-xl font-bold text-[#16325B] tracking-tight leading-none tabular-nums">
                {formatPrice(property.price, property.deal)}
              </p>
              {property.deal === 'rent' && (
                <span className="text-[11px] font-semibold text-[#1F4478]/85 font-inter">{t.perMonth}</span>
              )}
            </div>

            {formattedPricePerM2 && (
              <span className="card-price-badge px-2.5 py-1.5 text-[#16325B] text-[11px] font-inter font-bold rounded-lg tracking-tight shrink-0 tabular-nums">
                {formattedPricePerM2}
              </span>
            )}
          </div>
        </Link>

        <div className="absolute top-3 right-3 z-10">
          <motion.button
            type="button"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleToggleFavorite}
            className="w-11 h-11 sm:w-9 sm:h-9 bg-white/80 hover:bg-white backdrop-blur-md border border-white/75 shadow-sm rounded-full transition-colors group/btn flex items-center justify-center cursor-pointer"
            aria-label={liked ? t.removeFav : t.addFav}
          >
            <motion.div animate={{ scale: liked ? [1, 1.2, 1] : 1 }} transition={{ duration: 0.3 }}>
              <Heart
                className={cn('w-4 h-4 transition-colors', {
                  'text-red-500 fill-red-500': liked,
                  'text-[#16325B]/75 group-hover/btn:text-[#16325B]': !liked,
                })}
              />
            </motion.div>
          </motion.button>
        </div>
      </div>

      {/* Info (F-pattern order: address, specs row, location) */}
      <div className="p-4 sm:p-5 flex flex-col flex-grow bg-white">
        <h3
          className="font-inter text-base sm:text-[17px] font-bold mb-1 text-[#16325B] group-hover:text-[#1F4478] transition-colors line-clamp-1 tracking-tight"
          title={displayAddress}
        >
          {displayAddress}
        </h3>

        {displayLandmark ? (
          <div className="flex items-center gap-1.5 text-slate-500 text-xs mb-3.5">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-[#1F4478]/75" aria-hidden="true" />
            <span className="truncate" title={displayLandmark}>{displayLandmark}</span>
          </div>
        ) : (
          <div className="mb-3.5" />
        )}

        {/* Specs row: compact 3-group summary (Rooms · Total / Living / Kitchen m² · Floor) */}
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600 font-inter mt-auto tabular-nums">
          {property.rooms > 0 && (
            <span className="flex items-center gap-1 font-medium shrink-0">
              <BedDouble className="w-3.5 h-3.5 shrink-0 text-[#1F4478]/70" aria-hidden="true" />
              <span>{property.rooms} {t.roomsShort}</span>
            </span>
          )}

          {areaSummary && (
            <span className="flex items-center gap-1 font-medium min-w-0 truncate" title={areaTitle}>
              <Maximize2 className="w-3.5 h-3.5 shrink-0 text-[#1F4478]/70" aria-hidden="true" />
              <span className="truncate">{areaSummary}</span>
            </span>
          )}

          {property.floor > 0 ? (
            <span className="flex items-center gap-1 font-medium shrink-0">
              <Building className="w-3.5 h-3.5 shrink-0 text-[#1F4478]/70" aria-hidden="true" />
              <span>{property.floor}/{property.floors_total || property.floor} {t.floorShort}</span>
            </span>
          ) : property.year_built > 0 ? (
            <span className="flex items-center gap-1 text-slate-500 text-xs shrink-0">
              <span>{property.year_built} {t.yearShort}</span>
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
})

PropertyCard.displayName = 'PropertyCard'

export default PropertyCard
