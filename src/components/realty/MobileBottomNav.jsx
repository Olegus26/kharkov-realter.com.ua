import { Link, useLocation } from 'react-router-dom'
import { Home, Building2, Map as MapIcon, Heart, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFavorites } from '@/lib/FavoritesContext'
import { SEO_LANDING_PATHS } from '@/data/seoLandings'
import { readLastCatalogPath } from '@/lib/catalogStateStore'
import { UI_TEXT } from '@/lib/i18n'

const CATALOG_PATHS = ['/flats', '/houses', '/realtys', ...SEO_LANDING_PATHS]
const SECONDARY_PATHS = ['/eoselia', '/evidnovlennya', '/utilities', '/o-korporatcii', '/agents', '/vakansii', '/kontakty']

const MobileBottomNav = ({
  hidden = false,
  isMapView = false,
  isMenuOpen = false,
  onToggleMenu,
  onCloseMenu,
}) => {
  const location = useLocation()
  const t = UI_TEXT.uk.bottomNav
  const { favorites } = useFavorites()
  const favoritesCount = favorites.length

  if (hidden) return null

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/'
  const isCatalogRoute = CATALOG_PATHS.some((p) => normalizedPath === p || normalizedPath.startsWith(`${p}/`))
  const lastCatalogPath = readLastCatalogPath()
  const fallbackCatalogPath = lastCatalogPath && CATALOG_PATHS.includes(lastCatalogPath) ? lastCatalogPath : '/flats'
  const currentCatalogPath = isCatalogRoute ? normalizedPath : fallbackCatalogPath

  const isHomeActive = !isMenuOpen && normalizedPath === '/'
  const isCatalogActive = !isMenuOpen && isCatalogRoute && !isMapView
  const isMapActive = !isMenuOpen && isMapView
  const isFavoritesActive = !isMenuOpen && normalizedPath === '/favorites'
  const isMenuActive = isMenuOpen || SECONDARY_PATHS.includes(normalizedPath)

  const getTabClass = (isActive) =>
    cn(
      'min-h-[56px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-inter font-semibold leading-none transition-colors select-none cursor-pointer',
      isActive ? 'text-[#16325B]' : 'text-slate-500 hover:text-[#16325B]'
    )

  return (
    <nav
      data-nosnippet=""
      aria-label={t.ariaLabel}
      className="md:hidden fixed bottom-0 inset-x-0 z-[72] bg-white/95 backdrop-blur-xl border-t border-slate-200/80 shadow-[0_-6px_24px_rgba(22,50,91,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-[60px]">
        <Link
          to="/"
          onClick={onCloseMenu}
          aria-current={isHomeActive ? 'page' : undefined}
          className={getTabClass(isHomeActive)}
        >
          <Home className={cn('w-5 h-5 shrink-0', isHomeActive && 'stroke-[2.25]')} aria-hidden="true" />
          <span>{t.home}</span>
        </Link>

        <Link
          to={currentCatalogPath}
          state={{ catalogPreset: { viewMode: 'list' } }}
          onClick={onCloseMenu}
          aria-current={isCatalogActive ? 'page' : undefined}
          className={getTabClass(isCatalogActive)}
        >
          <Building2 className={cn('w-5 h-5 shrink-0', isCatalogActive && 'stroke-[2.25]')} aria-hidden="true" />
          <span>{t.catalog}</span>
        </Link>

        <Link
          to={currentCatalogPath}
          state={{ catalogPreset: { viewMode: 'map' } }}
          onClick={onCloseMenu}
          aria-current={isMapActive ? 'page' : undefined}
          className={getTabClass(isMapActive)}
        >
          <MapIcon className={cn('w-5 h-5 shrink-0', isMapActive && 'stroke-[2.25]')} aria-hidden="true" />
          <span>{t.map}</span>
        </Link>

        <Link
          to="/favorites"
          onClick={onCloseMenu}
          aria-label={`${t.favorites} (${favoritesCount})`}
          aria-current={isFavoritesActive ? 'page' : undefined}
          className={getTabClass(isFavoritesActive)}
        >
          <span className="relative inline-flex items-center justify-center">
            <Heart
              className={cn(
                'w-5 h-5 shrink-0',
                isFavoritesActive && 'fill-[#16325B] text-[#16325B] stroke-[2.25]'
              )}
              aria-hidden="true"
            />
            {favoritesCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#16325B] text-white text-[11px] font-bold flex items-center justify-center leading-none shadow-sm">
                {favoritesCount > 99 ? '99+' : favoritesCount}
              </span>
            )}
          </span>
          <span>{t.favorites}</span>
        </Link>

        <button
          type="button"
          onClick={onToggleMenu}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
          aria-label={isMenuOpen ? t.closeMenu : t.openMenu}
          className={getTabClass(isMenuActive)}
        >
          {isMenuOpen ? (
            <X className="w-5 h-5 shrink-0 stroke-[2.25]" aria-hidden="true" />
          ) : (
            <Menu className={cn('w-5 h-5 shrink-0', isMenuActive && 'stroke-[2.25]')} aria-hidden="true" />
          )}
          <span>{t.menu}</span>
        </button>
      </div>
    </nav>
  )
}

export default MobileBottomNav
