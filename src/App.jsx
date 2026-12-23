import { Component, lazy, Suspense, useEffect } from 'react'
import { HelmetProvider } from 'react-helmet-async'
import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { queryClientInstance } from '@/lib/query-client'
import PageNotFound from '@/lib/PageNotFound'
import { FavoritesProvider } from '@/lib/FavoritesContext'
import { initGlobalClickTracking, trackPageView } from '@/lib/analytics'
import SiteLayout from '@/components/realty/SiteLayout'
import ScrollToTop from '@/components/realty/ScrollToTop'
import HomePage from '@/pages/realty/Home'
import CatalogPage from '@/pages/realty/Catalog'
import PropertyDetail from '@/pages/realty/PropertyDetail'
import { SEO_LANDINGS_BY_PATH } from '@/data/seoLandings'

const CHUNK_RELOAD_KEY = 'chunk_reload_ried'

const lazyWithRetry = (importer) =>
  lazy(async () => {
    try {
      const mod = await importer()
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY)
      }
      return mod
    } catch (err) {
      if (typeof window !== 'undefined' && !sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, '1')
        window.location.reload()
        return new Promise(() => {})
      }
      throw err
    }
  })

const AgentsPage = lazyWithRetry(() => import('@/pages/realty/Agents'))
const AboutPage = lazyWithRetry(() => import('@/pages/realty/About'))
const ContactPage = lazyWithRetry(() => import('@/pages/realty/Contact'))
const FavoritesPage = lazyWithRetry(() => import('@/pages/realty/Favorites'))
const UtilitiesPage = lazyWithRetry(() => import('@/pages/realty/Utilities'))
const VacanciesPage = lazyWithRetry(() => import('@/pages/realty/Vacancies'))
const EOseliaPage = lazyWithRetry(() => import('@/pages/realty/EOselia'))
const EVidnovlennyaPage = lazyWithRetry(() => import('@/pages/realty/EVidnovlennya'))
const NewBuildingsPage = lazyWithRetry(() => import('@/pages/realty/NewBuildings'))
const NewBuildingDetailPage = lazyWithRetry(() => import('@/pages/realty/NewBuildingDetail'))

const CATALOG_CATEGORY_BY_PATH = {
  '/flats': 'apartment',
  '/houses': 'house',
  '/realtys': 'commercial',
}

// Minimal loading fallback — full viewport height keeps Footer below the fold to avoid CLS
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Завантаження">
    <div className="flex gap-1.5">
      {[0, 150, 300].map((delay) => (
        <div
          key={delay}
          className="w-2 h-2 rounded-full bg-gold/60 animate-[subtle-float_1.2s_cubic-bezier(0.22,1,0.36,1)_infinite]"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  </div>
)

const RuRedirect = () => <Navigate to="/flats" replace />

const FavoritesAliasRedirect = () => {
  const { search } = useLocation()
  return <Navigate to={`/favorites${search}`} replace />
}

const CatalogWrapper = () => {
  const { pathname } = useLocation()
  const normalized = pathname.replace(/\/+$/, '') || '/'
  const landing = SEO_LANDINGS_BY_PATH[normalized]
  if (landing) {
    return (
      <CatalogPage
        key={normalized}
        defaultCategory={landing.category}
        defaultDeal={landing.deal}
        defaultDistricts={landing.districts}
        seoLanding={landing}
      />
    )
  }

  if (normalized.startsWith('/zhk_') || normalized.startsWith('/zhk-') || normalized === '/pavlovskiy-kvartal') {
    return <Navigate to="/flats" replace />
  }

  const category = CATALOG_CATEGORY_BY_PATH[normalized]
  if (!category) return <PageNotFound />

  return <CatalogPage key={normalized} defaultCategory={category} />
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  handleReload = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(CHUNK_RELOAD_KEY)
      window.location.reload()
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children

    return (
      <div
        role="alert"
        className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center font-inter"
      >
        <p className="font-cormorant text-4xl font-bold text-foreground mb-3">
          Сторінка оновилася
        </p>
        <p className="text-sm text-muted-foreground max-w-md mb-6">
          Сталася тимчасова помилка відображення або сайт був щойно оновлений. Оновіть сторінку, щоб продовжити.
        </p>
        <button
          type="button"
          tabIndex={0}
          aria-label="Оновити сторінку"
          onClick={this.handleReload}
          className="px-6 py-3 rounded-full bg-navy text-white text-xs font-semibold tracking-wider uppercase hover:bg-navy/90 transition-colors cursor-pointer"
        >
          Оновити сторінку
        </button>
      </div>
    )
  }
}

const lazyElement = (LazyComponent) => (
  <Suspense fallback={<PageLoader />}>
    <LazyComponent />
  </Suspense>
)

const LegacyPropertyRedirect = () => {
  const { id } = useParams()
  const { search } = useLocation()
  if (!id) return <Navigate to="/flats" replace />
  return <Navigate to={`/obekti/${id}${search}`} replace />
}

const LegacyCatalogSubpathRedirect = () => {
  const { catalogType, '*': rest = '' } = useParams()
  const normalizedType = (catalogType || '').replace(/\/+$/, '')
  if (!CATALOG_CATEGORY_BY_PATH[`/${normalizedType}`]) {
    return <PageNotFound />
  }

  const preset = { reset: true, deal: 'sale' }
  const pageMatch = rest.match(/(?:^|\/)page:(\d+)/)
  if (pageMatch) {
    preset.page = Number(pageMatch[1]) || 1
  }
  if (rest.includes('sort:price/direction:asc')) {
    preset.sort = 'price_asc'
  } else if (rest.includes('sort:price/direction:desc')) {
    preset.sort = 'price_desc'
  } else if (rest.includes('sort:area/direction:asc')) {
    preset.sort = 'area_asc'
  } else if (rest.includes('sort:area/direction:desc')) {
    preset.sort = 'area_desc'
  }

  return <Navigate to={`/${normalizedType}`} state={{ catalogPreset: preset }} replace />
}

const PAGE_ROUTES = [
  { path: '/', element: <HomePage /> },
  { path: '/novobudovy', element: lazyElement(NewBuildingsPage) },
  { path: '/novobudovy/:slug', element: lazyElement(NewBuildingDetailPage) },
  { path: '/eoselia', element: lazyElement(EOseliaPage) },
  { path: '/evidnovlennya', element: lazyElement(EVidnovlennyaPage) },
  // Canonical object URL matching the legacy site + 301/replace compatibility for /property/:id & /print_obj/:id
  { path: '/obekti/:id', element: <PropertyDetail /> },
  { path: '/property/:id', element: <LegacyPropertyRedirect /> },
  { path: '/print_obj/:id', element: <LegacyPropertyRedirect /> },
  // Legacy site section redirects
  { path: '/home', element: <Navigate to="/" replace /> },
  { path: '/selections', element: <Navigate to="/flats" replace /> },
  { path: '/selections/*', element: <Navigate to="/flats" replace /> },
  { path: '/novie_nazvaniya_ulitc_harkova', element: <Navigate to="/flats" replace /> },
  { path: '/kontakti_komunalnih_sluzhb_msta_harkv', element: <Navigate to="/utilities" replace /> },
  { path: '/credit_programs', element: <Navigate to="/eoselia" replace /> },
  { path: '/nashi-uslugi', element: <Navigate to="/eoselia" replace /> },
  { path: '/novostroiki-kharkova', element: <Navigate to="/novobudovy" replace /> },
  { path: '/novostroyki_harkova1', element: <Navigate to="/novobudovy" replace /> },
  { path: '/overseas', element: <Navigate to="/flats" replace /> },
  { path: '/otzivi', element: <Navigate to="/kontakty" replace /> },
  { path: '/novosti', element: <Navigate to="/o-korporatcii" replace /> },
  { path: '/announce', element: <Navigate to="/o-korporatcii" replace /> },
  { path: '/nashi_meropriyatiya', element: <Navigate to="/o-korporatcii" replace /> },
  // Single dynamic route guarantees zero unmounts between flats/houses/realtys + legacy CakePHP subpaths
  { path: '/ru', element: <RuRedirect /> },
  { path: '/ru/*', element: <RuRedirect /> },
  { path: '/obrane', element: <FavoritesAliasRedirect /> },
  { path: '/:catalogType', element: <CatalogWrapper /> },
  { path: '/:catalogType/*', element: <LegacyCatalogSubpathRedirect /> },
  { path: '/agents', element: lazyElement(AgentsPage) },
  { path: '/o-korporatcii', element: lazyElement(AboutPage) },
  { path: '/kontakty', element: lazyElement(ContactPage) },
  { path: '/favorites', element: lazyElement(FavoritesPage) },
  { path: '/utilities', element: lazyElement(UtilitiesPage) },
  { path: '/vakansii', element: lazyElement(VacanciesPage) },
]

const AppRoutes = () => (
  <Routes>
    <Route element={<SiteLayout />}>
      {PAGE_ROUTES.map(({ path, element }) => (
        <Route key={path} path={path} element={element} />
      ))}
      <Route path="*" element={<PageNotFound />} />
    </Route>
  </Routes>
)

const AnalyticsTracker = () => {
  const location = useLocation()

  useEffect(() => {
    return initGlobalClickTracking()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      trackPageView(`${location.pathname}${location.search}`)
    }, 150)

    return () => clearTimeout(timer)
  }, [location.pathname, location.search])

  return null
}

const App = () => (
  <HelmetProvider>
    <FavoritesProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AnalyticsTracker />
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </Router>
      </QueryClientProvider>
    </FavoritesProvider>
  </HelmetProvider>
)

export default App