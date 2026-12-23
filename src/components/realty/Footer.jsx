import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Phone, Mail, MapPin, Clock, Instagram, Facebook, Send as Telegram, Bot, X, ArrowRight } from 'lucide-react'
import { OFFICES, MAIN_PHONE, GENERAL_EMAIL } from '@/data/offices'
import { getPhoneLink } from '@/lib/phones'
import { useSeasonalAssets } from '@/lib/season'
import { UI_TEXT } from '@/lib/i18n'

const ROTATION_INTERVAL_MS = 6000

const Footer = () => {
  const t = UI_TEXT.uk.footer
  const { logo } = useSeasonalAssets()
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false)
  const [activeOfficeIndex, setActiveOfficeIndex] = useState(0)
  const [isContactsPaused, setIsContactsPaused] = useState(false)

  useEffect(() => {
    if (isContactsPaused || OFFICES.length <= 1) return
    const timer = setInterval(() => {
      setActiveOfficeIndex((prev) => (prev + 1) % OFFICES.length)
    }, ROTATION_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [isContactsPaused])

  const currentOffice = OFFICES[activeOfficeIndex] || OFFICES[0]
  const officePhones =
    currentOffice.phones.length >= 2
      ? currentOffice.phones.slice(0, 2)
      : [currentOffice.phones[0], MAIN_PHONE].filter(Boolean)

  const handleContactsMouseEnter = () => {
    setIsContactsPaused(true)
  }

  const handleContactsMouseLeave = () => {
    setIsContactsPaused(false)
  }

  const handleContactsFocus = () => {
    setIsContactsPaused(true)
  }

  const handleContactsBlur = () => {
    setIsContactsPaused(false)
  }

  useEffect(() => {
    if (!isPrivacyOpen || typeof document === 'undefined') return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return
      setIsPrivacyOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPrivacyOpen])

  const handleClosePrivacy = () => {
    setIsPrivacyOpen(false)
  }

  const handlePrivacyCardClick = (e) => {
    e.stopPropagation()
  }

  return (
    <footer data-nosnippet="" data-analytics-place="footer" className="bg-card border-t border-border pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-4 mb-6 group">
              <img
                src={logo}
                alt=""
                width={512}
                height={512}
                className="h-16 w-16 object-contain transition-transform duration-500 group-hover:scale-105"
              />
              <div>
                <p className="font-cormorant font-bold text-xl leading-none tracking-widest text-foreground">ХАРКІВ</p>
                <p className="text-[11px] tracking-[0.22em] text-gold uppercase mt-1 font-semibold">РІЕЛТЕР</p>
              </div>
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed font-inter">
              {t.tagline}
            </p>
            <div className="flex gap-3 mt-6">
              <a
                href="https://www.instagram.com/kharkov_realter/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Харків Ріелтер"
                className="w-11 h-11 border border-pink-200/80 bg-pink-50/70 text-[#E1306C] hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:text-white hover:border-transparent flex items-center justify-center transition-all rounded-lg"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://www.facebook.com/people/%D0%90%D0%9D-%D0%A5%D0%B0%D1%80%D0%BA%D1%96%D0%B2-%D0%A0%D1%96%D0%B5%D0%BB%D1%82%D0%B5%D1%80/100057161062343/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Харків Ріелтер"
                className="w-11 h-11 border border-blue-200/80 bg-blue-50/70 text-[#1877F2] hover:bg-[#1877F2] hover:text-white hover:border-transparent flex items-center justify-center transition-all rounded-lg"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href="https://t.me/kharkov_realter"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram канал Харків Ріелтер"
                className="w-11 h-11 border border-sky-200/80 bg-sky-50/70 text-[#0088cc] hover:bg-[#0088cc] hover:text-white hover:border-transparent flex items-center justify-center transition-all rounded-lg"
              >
                <Telegram className="w-4 h-4" />
              </a>
              <a
                href="https://t.me/kharkovrealter_bot"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram бот Харків Ріелтер"
                className="w-11 h-11 border border-amber-200/80 bg-amber-50/70 text-amber-700 hover:bg-amber-600 hover:text-white hover:border-transparent flex items-center justify-center transition-all rounded-lg"
              >
                <Bot className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-gold mb-5 font-inter font-semibold">{t.navTitle}</p>
            <ul className="space-y-3 font-inter">
              {[
                { to: '/', label: t.navHome },
                { to: '/flats', label: t.navCatalog },
                { to: '/novobudovy', label: t.navNewBuildings },
                { to: '/orenda-kvartyr', label: t.navRent },
                { to: '/agents', label: t.navAgents },
                { to: '/o-korporatcii', label: t.navAbout },
                { to: '/kontakty', label: t.navContacts },
                { to: '/vakansii', label: t.navVacancies },
                { to: '/utilities', label: t.navUtilities },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-gold mb-5 font-inter font-semibold">{t.servicesTitle}</p>
            <ul className="space-y-3 text-sm text-muted-foreground font-inter">
              <li>
                <Link to="/flats" className="hover:text-foreground transition-colors">{t.svcFlats}</Link>
              </li>
              <li>
                <Link to="/novobudovy" className="hover:text-foreground transition-colors">{t.svcNewBuildings}</Link>
              </li>
              <li>
                <Link to="/houses" className="hover:text-foreground transition-colors">{t.svcHouses}</Link>
              </li>
              <li>
                <Link to="/realtys" className="hover:text-foreground transition-colors">{t.svcComm}</Link>
              </li>
              <li>
                <Link to="/orenda-kvartyr" className="hover:text-foreground transition-colors">{t.svcRent}</Link>
              </li>
              <li>
                <Link to="/evidnovlennya" className="hover:text-foreground transition-colors">{t.svcErecovery}</Link>
              </li>
              <li>
                <Link to="/eoselia" className="hover:text-foreground transition-colors">{t.svcEoselia}</Link>
              </li>
              <li>{t.svcLegal}</li>
            </ul>
          </div>

          {/* Contacts */}
          <div
            onMouseEnter={handleContactsMouseEnter}
            onMouseLeave={handleContactsMouseLeave}
            onFocus={handleContactsFocus}
            onBlur={handleContactsBlur}
          >
            <p className="text-xs tracking-[0.2em] uppercase text-gold mb-5 font-inter font-semibold">{t.contactsTitle}</p>
            <div className="space-y-3 text-sm text-muted-foreground font-inter">
              <div className="min-h-[104px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.ul
                    key={currentOffice.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-2.5"
                  >
                    <li className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                      <div className="min-w-0 leading-snug">
                        <p className="font-semibold text-foreground truncate">{currentOffice.name}</p>
                        <p className="text-[13px] text-muted-foreground truncate" title={currentOffice.shortAddress}>
                          {currentOffice.shortAddress}
                        </p>
                      </div>
                    </li>
                    {officePhones.map((phone, idx) => (
                      <li key={`${currentOffice.id}-${idx}`}>
                        <a
                          href={getPhoneLink(phone)}
                          tabIndex={0}
                          aria-label={`Зателефонувати у філію ${currentOffice.name} за номером ${phone}`}
                          className="inline-flex items-center gap-2.5 text-foreground font-semibold hover:text-gold transition-colors"
                        >
                          <Phone className="w-4 h-4 text-gold shrink-0" />
                          <span>{phone}</span>
                        </a>
                      </li>
                    ))}
                  </motion.ul>
                </AnimatePresence>
              </div>

              <ul className="space-y-3 pt-0.5">
                <li>
                  <a
                    href={`mailto:${GENERAL_EMAIL}`}
                    tabIndex={0}
                    aria-label={`Написати на email ${GENERAL_EMAIL}`}
                    className="inline-flex items-center gap-2.5 hover:text-foreground transition-colors"
                  >
                    <Mail className="w-4 h-4 text-gold shrink-0" />
                    <span>{GENERAL_EMAIL}</span>
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-gold shrink-0" />
                  <span>{t.hours}</span>
                </li>
                <li className="pt-1">
                  <Link
                    to="/kontakty"
                    tabIndex={0}
                    aria-label={t.allOffices}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-foreground transition-colors group"
                  >
                    <span>{t.allOffices}</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-xs text-muted-foreground text-center lg:text-left shrink-0 font-inter">
            <p>© 1996–{new Date().getFullYear()} {t.copyright}</p>
            <span className="hidden sm:inline opacity-40">•</span>
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="hover:text-foreground transition-colors underline underline-offset-4"
            >
              {t.privacy}
            </button>
          </div>

          {/* Partner logos */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 lg:gap-4">
            {[
              { src: '/images/partners/rieltor.svg', alt: 'РІЕЛТОР.ua Партнер', h: 'h-6', width: 80, height: 24, href: 'https://0669095104.rieltor.ua/' },
              { src: '/images/partners/lun.svg', alt: 'ЛУН Партнер', h: 'h-5', width: 51, height: 20 },
              { src: '/images/partners/flatfy.svg', alt: 'Flatfy Партнер', h: 'h-5', width: 49, height: 20 },
              { src: '/images/partners/olx.svg', alt: 'OLX Партнер', h: 'h-5', width: 35, height: 20 },
              { src: '/images/partners/dimria.svg', alt: 'dim RIA Партнер', h: 'h-6', width: 79, height: 24, href: 'https://dom.ria.com/uk/agency-48804.html' },
            ].map((partnerLogo, i) => (
              partnerLogo.href ? (
                <a
                  key={i}
                  href={partnerLogo.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={0}
                  aria-label={partnerLogo.alt}
                  className="bg-navy rounded-xl px-5 py-2.5 flex items-center justify-center opacity-90 hover:opacity-100 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5"
                >
                  <img src={partnerLogo.src} alt={partnerLogo.alt} width={partnerLogo.width} height={partnerLogo.height} className={`${partnerLogo.h} w-auto object-contain`} />
                </a>
              ) : (
                <div
                  key={i}
                  className="bg-navy rounded-xl px-5 py-2.5 flex items-center justify-center opacity-90 hover:opacity-100 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5"
                >
                  <img src={partnerLogo.src} alt={partnerLogo.alt} width={partnerLogo.width} height={partnerLogo.height} className={`${partnerLogo.h} w-auto object-contain`} />
                </div>
              )
            ))}
          </div>
        </div>
      </div>

      {/* Privacy Policy Modal */}
      {isPrivacyOpen && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Політика конфіденційності"
          onClick={handleClosePrivacy}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={handlePrivacyCardClick}
            className="bg-card border border-border rounded-3xl max-w-2xl w-full p-5 sm:p-8 relative shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[calc(100dvh-2rem)] flex flex-col"
          >
            <button
              type="button"
              onClick={handleClosePrivacy}
              aria-label="Закрити вікно"
              className="absolute top-4 right-4 z-30 w-11 h-11 rounded-full bg-muted hover:bg-muted/80 text-foreground flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4 pr-11">
              <p className="text-[11px] tracking-widest uppercase text-gold font-inter font-semibold mb-1">Юридична інформація</p>
              <h3 className="font-cormorant font-bold text-2xl sm:text-3xl text-foreground">Політика конфіденційності</h3>
            </div>

            <div className="overflow-y-auto overscroll-contain space-y-4 text-xs sm:text-sm text-muted-foreground font-inter leading-relaxed pr-2 custom-scrollbar">
              <p>
                Ця Політика конфіденційності визначає порядок обробки та захисту персональних даних користувачів сайту Корпорації «Харків Ріелтер» відповідно до Закону України «Про захист персональних даних».
              </p>
              <h4 className="font-bold text-foreground text-sm">1. Збір та використання даних</h4>
              <p>
                Ми збираємо контактні дані (ім'я, номер телефону, коментарі), які користувач добровільно надає при заповненні форм зворотного зв'язку, запису на огляд об'єкта або відгуку на вакансію. Ці дані використовуються виключно для надання консультацій та організації перегляду нерухомості.
              </p>
              <h4 className="font-bold text-foreground text-sm">2. Захист та нерозголошення</h4>
              <p>
                Ми гарантуємо конфіденційність наданої інформації. Дані не передаються третім особам, крім випадків, прямо передбачених чинним законодавством України.
              </p>
              <h4 className="font-bold text-foreground text-sm">3. Ваші права</h4>
              <p>
                Користувач має право відкликати згоду на обробку персональних даних у будь-який момент, звернувшись за телефоном або електронною поштою {GENERAL_EMAIL}.
              </p>
            </div>

            <div className="pt-5 border-t border-border mt-4 flex justify-end">
              <button
                type="button"
                onClick={handleClosePrivacy}
                className="px-6 py-2.5 bg-navy text-white text-xs font-inter font-semibold rounded-full hover:bg-navy/90 transition-colors"
              >
                Зрозуміло
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </footer>
  )
}

export default Footer
