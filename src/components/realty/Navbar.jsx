import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Menu,
  X,
  Heart,
  ChevronDown,
  LifeBuoy,
  Home as HomeIcon,
  Building2,
  PhoneCall,
  Hammer,
  Users,
  Info,
  MessageSquare,
  Briefcase,
  Layers,
  Phone,
  Send
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useFavorites } from '@/lib/FavoritesContext'
import { useSeasonalAssets } from '@/lib/season'
import {
  getPhonesForToday,
  getPhoneLink,
  getTelegramPhoneLink,
  getViberPhoneLink,
  getWhatsAppPhoneLink,
} from '@/lib/phones'
import { OFFICES } from '@/data/offices'
import { SEO_LANDING_PATHS } from '@/data/seoLandings'
import { UI_TEXT } from '@/lib/i18n'

const NAV_PILL_TRANSITION = { type: 'spring', stiffness: 420, damping: 38, mass: 0.85 }
const NAV_PILL_INSTANT = { duration: 0 }

const getDesktopNavClass = (isActive, isButton = false) =>
  cn(
    'relative z-10 px-3 py-1.5 xl:px-3.5 xl:py-2 rounded-full text-xs xl:text-sm font-medium whitespace-nowrap transition-colors duration-200',
    isButton && 'flex items-center gap-1 outline-none',
    isActive ? 'text-white' : 'text-foreground/75 hover:text-foreground hover:bg-black/5'
  )

const Navbar = ({
  isMobileMenuOpen: controlledMenuOpen,
  onToggleMobileMenu,
  onCloseMobileMenu,
  showMobileHamburger = false,
}) => {
  const { logo } = useSeasonalAssets()
  const [internalMobileMenuOpen, setInternalMobileMenuOpen] = useState(false)
  const isMobileMenuOpen = typeof controlledMenuOpen === 'boolean' ? controlledMenuOpen : internalMobileMenuOpen
  const [isServicesOpen, setIsServicesOpen] = useState(false)
  const [isReviewsOpen, setIsReviewsOpen] = useState(false)
  const [isMobileServicesOpen, setIsMobileServicesOpen] = useState(false)
  const [isMobileReviewsOpen, setIsMobileReviewsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const location = useLocation()
  const t = UI_TEXT.uk.nav
  const catalogRootPath = '/flats'
  const { favorites } = useFavorites()
  const favoritesCount = favorites.length
  const servicesRef = useRef(null)
  const reviewsRef = useRef(null)

  const handleToggleMobileMenu = () => {
    if (onToggleMobileMenu) {
      onToggleMobileMenu()
      return
    }
    setInternalMobileMenuOpen((prev) => !prev)
  }

  const handleToggleServices = () => {
    setIsServicesOpen((prev) => !prev)
    setIsReviewsOpen(false)
  }

  const handleToggleReviews = () => {
    setIsReviewsOpen((prev) => !prev)
    setIsServicesOpen(false)
  }

  const handleToggleMobileServices = () => {
    setIsMobileServicesOpen((prev) => !prev)
  }

  const handleToggleMobileReviews = () => {
    setIsMobileReviewsOpen((prev) => !prev)
  }

  const handleCloseAll = useCallback(() => {
    if (onCloseMobileMenu) {
      onCloseMobileMenu()
    } else {
      setInternalMobileMenuOpen(false)
    }
    setIsServicesOpen(false)
    setIsReviewsOpen(false)
    setIsMobileServicesOpen(false)
    setIsMobileReviewsOpen(false)
  }, [onCloseMobileMenu])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (servicesRef.current && !servicesRef.current.contains(e.target)) {
        setIsServicesOpen(false)
      }
      if (reviewsRef.current && !reviewsRef.current.contains(e.target)) {
        setIsReviewsOpen(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const todayPrimaryPhone = getPhonesForToday()[0]
  const todayPhoneHref = getPhoneLink(todayPrimaryPhone)
  const todayTelegramHref = getTelegramPhoneLink(todayPrimaryPhone)
  const todayViberHref = getViberPhoneLink(todayPrimaryPhone)
  const todayWhatsAppHref = getWhatsAppPhoneLink(todayPrimaryPhone)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18)
    }
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleCloseAll()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleCloseAll])

  useEffect(() => {
    if (typeof document === 'undefined') return
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isMobileMenuOpen])

  useEffect(() => {
    handleCloseAll()
  }, [location.pathname, location.search, handleCloseAll])

  const normalizedPath = location.pathname.replace(/\/+$/, '') || '/'
  const isHomeActive = normalizedPath === '/'

  const isCatalogActive =
    normalizedPath.startsWith('/flats') ||
    normalizedPath.startsWith('/houses') ||
    normalizedPath.startsWith('/realtys') ||
    normalizedPath.startsWith('/ru') ||
    normalizedPath.startsWith('/obekti') ||
    normalizedPath.startsWith('/property') ||
    SEO_LANDING_PATHS.includes(normalizedPath)

  const isServicesActive =
    ['/novobudovy', '/eoselia', '/evidnovlennya', '/utilities'].includes(normalizedPath) ||
    normalizedPath.startsWith('/novobudovy/')
  const isAboutActive = normalizedPath === '/o-korporatcii'
  const isAgentsActive = normalizedPath === '/agents'
  const isVacanciesActive = normalizedPath === '/vakansii'
  const isContactActive = normalizedPath === '/kontakty'
  const isFavoritesActive = normalizedPath === '/favorites'

  const activeNavId = isServicesOpen
    ? 'services'
    : isReviewsOpen
      ? 'reviews'
      : isHomeActive
        ? 'home'
        : isCatalogActive
          ? 'catalog'
          : isServicesActive
            ? 'services'
            : isAboutActive
              ? 'about'
              : isAgentsActive
                ? 'agents'
                : isVacanciesActive
                  ? 'vacancies'
                  : isContactActive
                    ? 'contact'
                    : null

  const navRef = useRef(null)
  const tabRefs = useRef({})
  const hasShownPillRef = useRef(false)
  const [pillStyle, setPillStyle] = useState({ x: 0, width: 0, visible: false, animate: false })

  const setTabRef = useCallback(
    (id) => (el) => {
      tabRefs.current[id] = el
    },
    []
  )

  const measureActivePill = useCallback(
    (shouldAnimate) => {
      if (!activeNavId) {
        hasShownPillRef.current = false
        setPillStyle((prev) => (prev.visible ? { ...prev, visible: false, animate: false } : prev))
        return
      }
      const navEl = navRef.current
      const tabEl = tabRefs.current[activeNavId]
      if (!navEl || !tabEl) return

      const navRect = navEl.getBoundingClientRect()
      const tabRect = tabEl.getBoundingClientRect()
      if (tabRect.width === 0) return

      const x = tabRect.left - navRect.left
      const width = tabRect.width
      const animate = Boolean(shouldAnimate && hasShownPillRef.current)
      hasShownPillRef.current = true
      setPillStyle({ x, width, visible: true, animate })
    },
    [activeNavId]
  )

  useLayoutEffect(() => {
    measureActivePill(true)
  }, [measureActivePill])

  useEffect(() => {
    let isCancelled = false
    const handleResize = () => {
      measureActivePill(false)
    }
    window.addEventListener('resize', handleResize)
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!isCancelled) measureActivePill(false)
      })
    }
    return () => {
      isCancelled = true
      window.removeEventListener('resize', handleResize)
    }
  }, [measureActivePill])

  return (
    <header
      data-nosnippet=""
      className={cn(
        'fixed top-0 inset-x-0 z-[70] transition-transform duration-300 ease-out will-change-transform',
        scrolled
          ? '-translate-y-11 md:-translate-y-9'
          : isMobileMenuOpen
            ? (showMobileHamburger ? '-translate-y-11 md:-translate-y-9' : 'translate-y-0 md:-translate-y-9')
            : 'translate-y-0'
      )}
    >
      {/* Thin Top-Bar: daily rotating primary duty phone + quick messenger icons, centered, hides on scroll */}
      <div data-analytics-place="top_bar" className="h-11 md:h-9 bg-gradient-to-r from-[#16325B] to-[#1F4478] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-full flex items-center justify-center gap-2 sm:gap-4">
          <a
            href={todayPhoneHref}
            tabIndex={0}
            aria-label={`Зателефонувати черговому експерту ${todayPrimaryPhone}`}
            className="min-h-[44px] md:min-h-0 px-1 inline-flex items-center gap-1.5 text-white hover:text-sky-200 text-xs sm:text-[13px] font-inter font-bold tracking-wide transition-colors whitespace-nowrap"
          >
            <Phone className="w-3.5 h-3.5 text-sky-200 shrink-0" aria-hidden="true" />
            <span>{todayPrimaryPhone}</span>
          </a>

          <span className="h-3.5 w-px bg-white/20 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-1 sm:gap-2">
            <a
              href={todayTelegramHref}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={0}
              aria-label={`Написати у Telegram ${todayPrimaryPhone}`}
              title={`Telegram: ${todayPrimaryPhone}`}
              className="w-11 h-11 md:w-8 md:h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            </a>

            <a
              href={todayViberHref}
              tabIndex={0}
              aria-label={`Написати у Viber ${todayPrimaryPhone}`}
              title={`Viber: ${todayPrimaryPhone}`}
              className="w-11 h-11 md:w-8 md:h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                <path d="M9.5 9.5c.4 1.8 1.7 3.1 3.5 3.5l1.1-1.1c.2-.2.5-.2.7-.1.7.3 1.4.4 2.2.5.3 0 .5.3.5.6v1.6c0 .3-.2.5-.5.5C11.8 15 9 12.2 9 7c0-.3.2-.5.5-.5h1.6c.3 0 .6.2.6.5.1.8.2 1.5.5 2.2.1.2.1.5-.1.7L9.5 9.5z" />
              </svg>
            </a>

            <a
              href={todayWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={0}
              aria-label={`Написати у WhatsApp ${todayPrimaryPhone}`}
              title={`WhatsApp: ${todayPrimaryPhone}`}
              className="w-11 h-11 md:w-8 md:h-8 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
                <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
                <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Light Header */}
      <div
        className={cn(
          'transition-colors duration-300',
          isMobileMenuOpen
            ? 'bg-white border-b border-border/80 shadow-sm'
            : scrolled
              ? 'bg-white/95 backdrop-blur-xl border-b border-black/5 shadow-sm'
              : 'bg-white/95 backdrop-blur-xl border-b border-black/5'
        )}
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2.5 xl:gap-4">
        {/* Logo */}
        <Link
          to="/"
          onClick={handleCloseAll}
          className="flex items-center gap-2.5 sm:gap-3 shrink-0 group focus:outline-none"
        >
          <img
            src={logo}
            alt=""
            width={512}
            height={512}
            className="h-8 w-8 sm:h-9 sm:w-9 object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <div>
            <p className="font-cormorant font-bold text-base sm:text-lg leading-none tracking-widest text-foreground">{t.brandTop}</p>
            <p className="text-[11px] tracking-[0.22em] text-gold uppercase font-semibold">{t.brandBottom}</p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav ref={navRef} className="relative hidden lg:flex items-center gap-1 xl:gap-2" aria-label={t.mainNavAria}>
          <motion.span
            aria-hidden="true"
            data-nav-pill="true"
            initial={false}
            animate={{
              x: pillStyle.x,
              width: pillStyle.width,
              opacity: pillStyle.visible ? 1 : 0,
            }}
            transition={pillStyle.animate ? NAV_PILL_TRANSITION : NAV_PILL_INSTANT}
            className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-full bg-gradient-to-r from-[#16325B] to-[#1F4478] border border-white/15 shadow-sm z-0"
          />

          <Link
            ref={setTabRef('home')}
            to="/"
            onClick={handleCloseAll}
            aria-current={activeNavId === 'home' ? 'page' : undefined}
            className={getDesktopNavClass(activeNavId === 'home')}
          >
            {t.home}
          </Link>

          <Link
            ref={setTabRef('catalog')}
            to={catalogRootPath}
            onClick={handleCloseAll}
            aria-current={activeNavId === 'catalog' ? 'page' : undefined}
            className={getDesktopNavClass(activeNavId === 'catalog')}
          >
            {t.catalog}
          </Link>

          {/* Services Dropdown (єОселя, єВідновлення, Utilities) */}
          <div className="relative" ref={servicesRef}>
            <button
              ref={setTabRef('services')}
              type="button"
              onClick={handleToggleServices}
              aria-expanded={isServicesOpen}
              aria-haspopup="true"
              className={getDesktopNavClass(activeNavId === 'services', true)}
            >
              <span>{t.services}</span>
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', isServicesOpen && 'rotate-180')} />
            </button>

              <AnimatePresence>
                {isServicesOpen && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 z-50">
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="w-80 bg-white rounded-2xl shadow-[0_16px_40px_rgba(15,23,42,0.14)] border border-border/70 p-2 space-y-1"
                    >
                      <Link
                        to="/novobudovy"
                        onClick={handleCloseAll}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-navy/10 text-navy flex items-center justify-center shrink-0 group-hover:bg-navy group-hover:text-white transition-colors">
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-foreground group-hover:text-navy transition-colors">{t.newBuildingsTitle}</span>
                          <span className="text-[11px] text-muted-foreground truncate">{t.newBuildingsDesc}</span>
                        </div>
                      </Link>

                      <Link
                        to="/eoselia"
                        onClick={handleCloseAll}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-600 flex items-center justify-center shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                          <HomeIcon className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-foreground group-hover:text-blue-600 transition-colors">{t.eoseliaTitle}</span>
                          <span className="text-[11px] text-muted-foreground truncate">{t.eoseliaDesc}</span>
                        </div>
                      </Link>

                      <Link
                        to="/evidnovlennya"
                        onClick={handleCloseAll}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                          <Hammer className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-foreground group-hover:text-emerald-600 transition-colors">{t.evidnovlennyaTitle}</span>
                          <span className="text-[11px] text-muted-foreground truncate">{t.evidnovlennyaDesc}</span>
                        </div>
                      </Link>

                      <div className="border-t border-border/40 my-1" />

                      <Link
                        to="/utilities"
                        onClick={handleCloseAll}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0 group-hover:bg-amber-500 group-hover:text-white transition-colors">
                          <LifeBuoy className="w-4 h-4" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold text-foreground group-hover:text-amber-700 transition-colors">{t.utilitiesTitle}</span>
                          <span className="text-[11px] text-muted-foreground truncate">{t.utilitiesDesc}</span>
                        </div>
                      </Link>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>

          <Link
            ref={setTabRef('about')}
            to="/o-korporatcii"
            onClick={handleCloseAll}
            aria-current={activeNavId === 'about' ? 'page' : undefined}
            className={getDesktopNavClass(activeNavId === 'about')}
          >
            {t.about}
          </Link>

          <Link
            ref={setTabRef('agents')}
            to="/agents"
            onClick={handleCloseAll}
            aria-current={activeNavId === 'agents' ? 'page' : undefined}
            className={getDesktopNavClass(activeNavId === 'agents')}
          >
            {t.agents}
          </Link>

          {/* Reviews Dropdown */}
          <div className="relative" ref={reviewsRef}>
            <button
              ref={setTabRef('reviews')}
              type="button"
              onClick={handleToggleReviews}
              aria-expanded={isReviewsOpen}
              aria-haspopup="true"
              className={getDesktopNavClass(activeNavId === 'reviews', true)}
            >
              <span>{t.reviews}</span>
              <ChevronDown className={cn('w-3.5 h-3.5 transition-transform duration-200', isReviewsOpen && 'rotate-180')} />
            </button>

              <AnimatePresence>
                {isReviewsOpen && (
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 z-50">
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="w-[296px] bg-white rounded-2xl shadow-[0_16px_40px_rgba(15,23,42,0.14)] border border-border/70 overflow-hidden flex flex-col"
                    >
                      <div className="px-4 py-2.5 border-b border-border/40 bg-muted/20 shrink-0">
                        <p className="text-[11px] tracking-widest uppercase font-semibold text-muted-foreground font-inter">{t.reviewsHeading}</p>
                      </div>
                      <div className="max-h-[280px] overflow-y-auto px-2 py-1.5 mr-1 my-1 space-y-0.5 custom-scrollbar">
                        {OFFICES.map((office) => (
                          <a
                            key={office.id}
                            href={office.reviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={0}
                            aria-label={`${t.reviewBranchAria} ${office.name}`}
                            className="flex flex-col px-3 py-2 hover:bg-muted/70 rounded-xl transition-colors group"
                            onClick={handleCloseAll}
                          >
                            <span className="font-semibold text-xs text-foreground group-hover:text-navy transition-colors">{office.name}</span>
                            <span className="text-[11px] text-muted-foreground truncate">{office.shortAddress}</span>
                          </a>
                        ))}
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>

          <Link
            ref={setTabRef('vacancies')}
            to="/vakansii"
            onClick={handleCloseAll}
            aria-current={activeNavId === 'vacancies' ? 'page' : undefined}
            className={getDesktopNavClass(activeNavId === 'vacancies')}
          >
            {t.vacancies}
          </Link>

          <Link
            ref={setTabRef('contact')}
            to="/kontakty"
            onClick={handleCloseAll}
            aria-current={activeNavId === 'contact' ? 'page' : undefined}
            className={getDesktopNavClass(activeNavId === 'contact')}
          >
            {t.contacts}
          </Link>
        </nav>

        {/* Right Section: Favorites, Phone Dropdown, Consultation CTA & Mobile Hamburger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Favorites Heart */}
          <Link
            to="/favorites"
            onClick={handleCloseAll}
            aria-label={`${t.favoritesAria} (${favoritesCount})`}
            className={cn(
              'relative w-11 h-11 rounded-full items-center justify-center transition-colors focus:outline-none shrink-0',
              showMobileHamburger ? 'flex' : 'hidden md:flex',
              isFavoritesActive ? 'text-gold' : 'text-foreground/60 hover:text-gold'
            )}
          >
            <Heart className={cn('w-5 h-5', isFavoritesActive && 'fill-gold text-gold')} />
            {favoritesCount > 0 && (
              <span className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 bg-gold text-white text-[11px] font-bold flex items-center justify-center rounded-full shadow-sm leading-none">
                {favoritesCount > 99 ? '99+' : favoritesCount}
              </span>
            )}
          </Link>

          <Link
            to="/kontakty"
            className="hidden lg:block px-5 py-2.5 gradient-gold rounded-full text-xs tracking-wide uppercase font-inter font-semibold hover:opacity-90 transition-opacity text-white shadow-sm shrink-0 whitespace-nowrap"
          >
            {t.consultation}
          </Link>

          {/* Accessible Hamburger Toggle (visible on md tablet or property page where bottom bar is absent) */}
          <button
            type="button"
            onClick={handleToggleMobileMenu}
            aria-label={isMobileMenuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
            tabIndex={0}
            className={cn(
              'w-11 h-11 rounded-full items-center justify-center text-foreground hover:bg-black/5 active:bg-black/10 transition-colors focus:outline-none focus:ring-2 focus:ring-gold/40',
              showMobileHamburger ? 'flex lg:hidden' : 'hidden md:flex lg:hidden'
            )}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>
      </div>

      {/* Mobile Navigation Drawer rendered via portal so fixed backdrop covers full viewport */}
      {isMobileMenuOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div
            aria-hidden="true"
            onClick={handleCloseAll}
            className={cn(
              'lg:hidden fixed inset-0',
              showMobileHamburger
                ? 'top-16 sm:top-20 z-[65] bg-navy/45'
                : 'z-[71] md:z-[65] md:top-20 bg-navy/50 backdrop-blur-[2px] md:backdrop-blur-none'
            )}
          />
          <motion.div
            id="mobile-navigation"
            initial={{ opacity: 0, y: showMobileHamburger ? -10 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={cn(
              'lg:hidden fixed inset-x-0 bg-white border-t overflow-y-auto overscroll-contain',
              showMobileHamburger
                ? 'top-16 sm:top-20 z-[65] border-border/60 px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-h-[calc(100dvh-4rem)] sm:max-h-[calc(100dvh-5rem)] shadow-2xl'
                : 'z-[71] bottom-[calc(60px+env(safe-area-inset-bottom))] rounded-t-3xl border-slate-200/90 px-4 pt-3 pb-4 max-h-[calc(100dvh-60px-env(safe-area-inset-bottom)-4.5rem)] shadow-[0_-16px_44px_rgba(15,23,42,0.22)] md:bottom-auto md:top-20 md:z-[65] md:rounded-none md:border-border/60 md:pt-4 md:pb-6 md:max-h-[calc(100dvh-5rem)] md:shadow-2xl'
            )}
          >
          {!showMobileHamburger && (
            <div className="md:hidden flex justify-center pb-2.5" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-slate-300" />
            </div>
          )}
          <nav className="space-y-1">
            <Link
              to="/"
              onClick={handleCloseAll}
              className={cn(
                'items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                showMobileHamburger ? 'flex' : 'hidden md:flex',
                isHomeActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <HomeIcon className="w-5 h-5 text-gold shrink-0" />
              <span>{t.home}</span>
            </Link>

            <Link
              to={catalogRootPath}
              onClick={handleCloseAll}
              className={cn(
                'items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                showMobileHamburger ? 'flex' : 'hidden md:flex',
                isCatalogActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <Building2 className="w-5 h-5 text-gold shrink-0" />
              <span>{t.catalogFull}</span>
            </Link>

            {/* Mobile "Послуги" Accordion */}
            <div className="flex flex-col pt-1">
              <button
                type="button"
                onClick={handleToggleMobileServices}
                aria-expanded={isMobileServicesOpen}
                className={cn(
                  'flex items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors w-full',
                  isMobileServicesOpen || isServicesActive ? 'bg-muted text-foreground font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
                )}
              >
                <Layers className="w-5 h-5 text-gold shrink-0" />
                <span>{t.services}</span>
                <ChevronDown className={cn('w-4 h-4 ml-auto transition-transform duration-200', isMobileServicesOpen && 'rotate-180')} />
              </button>

              {isMobileServicesOpen && (
                <div className="pl-4 pr-1 py-1 space-y-1">
                  <Link
                    to="/novobudovy"
                    onClick={handleCloseAll}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-navy/10 text-navy flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">{t.newBuildingsTitle}</span>
                      <span className="text-[11px] text-muted-foreground">{t.newBuildingsShortDesc}</span>
                    </div>
                  </Link>

                  <Link
                    to="/eoselia"
                    onClick={handleCloseAll}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-blue-500/15 text-blue-600 flex items-center justify-center shrink-0">
                      <HomeIcon className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">{t.eoseliaTitle}</span>
                      <span className="text-[11px] text-muted-foreground">{t.eoseliaDesc}</span>
                    </div>
                  </Link>

                  <Link
                    to="/evidnovlennya"
                    onClick={handleCloseAll}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-700 flex items-center justify-center shrink-0">
                      <Hammer className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">{t.evidnovlennyaTitle}</span>
                      <span className="text-[11px] text-muted-foreground">{t.evidnovlennyaDesc}</span>
                    </div>
                  </Link>

                  <Link
                    to="/utilities"
                    onClick={handleCloseAll}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted/70 transition-colors"
                  >
                    <div className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                      <LifeBuoy className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-xs text-foreground">{t.utilitiesTitle}</span>
                      <span className="text-[11px] text-muted-foreground">{t.utilitiesShortDesc}</span>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/o-korporatcii"
              onClick={handleCloseAll}
              className={cn(
                'flex items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                isAboutActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <Info className="w-5 h-5 text-gold shrink-0" />
              <span>{t.about}</span>
            </Link>

            <Link
              to="/agents"
              onClick={handleCloseAll}
              className={cn(
                'flex items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                isAgentsActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <Users className="w-5 h-5 text-gold shrink-0" />
              <span>{t.agents}</span>
            </Link>

            {/* Mobile Reviews Accordion */}
            <div className="flex flex-col pt-1">
              <button
                type="button"
                onClick={handleToggleMobileReviews}
                aria-expanded={isMobileReviewsOpen}
                className={cn(
                  'flex items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors w-full',
                  isMobileReviewsOpen ? 'bg-muted text-foreground font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
                )}
              >
                <MessageSquare className="w-5 h-5 text-gold shrink-0" />
                <span>{t.reviewsByBranch}</span>
                <ChevronDown className={cn('w-4 h-4 ml-auto transition-transform duration-200', isMobileReviewsOpen && 'rotate-180')} />
              </button>

              {isMobileReviewsOpen && (
                <div className="ml-3 pl-3 border-l border-border/50 space-y-1 py-1 max-h-48 overflow-y-auto">
                  {OFFICES.map((office) => (
                    <a
                      key={office.id}
                      href={office.reviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleCloseAll}
                      className="block py-1.5 px-2 rounded-lg text-xs text-muted-foreground hover:text-foreground"
                    >
                      <div className="font-semibold text-foreground text-[12px]">{office.name}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{office.shortAddress}</div>
                    </a>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/vakansii"
              onClick={handleCloseAll}
              className={cn(
                'flex items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                isVacanciesActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <Briefcase className="w-5 h-5 text-gold shrink-0" />
              <span>{t.vacancies}</span>
            </Link>

            <Link
              to="/kontakty"
              onClick={handleCloseAll}
              className={cn(
                'flex items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                isContactActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <PhoneCall className="w-5 h-5 text-gold shrink-0" />
              <span>{t.contacts}</span>
              <span className="ml-auto px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                {OFFICES.length} філій
              </span>
            </Link>

            <Link
              to="/favorites"
              onClick={handleCloseAll}
              className={cn(
                'items-center gap-3.5 px-4 py-3 rounded-xl text-base font-medium transition-colors',
                showMobileHamburger ? 'flex' : 'hidden md:flex',
                isFavoritesActive ? 'bg-navy/10 text-navy font-semibold' : 'text-foreground hover:bg-muted/70 active:bg-muted'
              )}
            >
              <Heart className={cn('w-5 h-5 shrink-0', isFavoritesActive ? 'fill-gold text-gold' : 'text-gold')} />
              <span>Обране {favoritesCount > 0 && <span className="text-sm text-gold font-semibold">({favoritesCount})</span>}</span>
            </Link>
          </nav>

          <div className="mt-3 pt-3 border-t border-border/60">
            <Link
              to="/kontakty"
              onClick={handleCloseAll}
              className="w-full min-h-[44px] flex items-center justify-center px-4 py-2.5 gradient-gold rounded-xl text-xs tracking-wide uppercase font-semibold text-white shadow-sm"
            >
              Замовити консультацію
            </Link>
          </div>
        </motion.div>
        </>,
        document.body
      )}
    </header>
  )
}

export default Navbar
