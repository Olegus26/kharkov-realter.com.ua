import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Send, X } from 'lucide-react'
import { UI_TEXT } from '@/lib/i18n'

const BOT_URL = 'https://t.me/kharkovrealter_bot'
const SESSION_KEY = 'kh_catalog_tg_modal_dismissed'

const MascotTelegramModal = ({ deal = 'sale', disabled = false }) => {
  const t = UI_TEXT.uk.mascot
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || disabled) return
    const isDismissed = sessionStorage.getItem(SESSION_KEY) === 'true'
    if (isDismissed) return

    let startScrollY = window.scrollY
    let scrollArmed = false

    const armTimer = setTimeout(() => {
      startScrollY = window.scrollY
      scrollArmed = true
    }, 450)

    const handleScrollTrigger = () => {
      if (!scrollArmed) return
      if (window.scrollY - startScrollY > 1400) {
        setIsOpen(true)
        window.removeEventListener('scroll', handleScrollTrigger)
      }
    }

    const timer = setTimeout(() => {
      setIsOpen(true)
      window.removeEventListener('scroll', handleScrollTrigger)
    }, 35000)

    window.addEventListener('scroll', handleScrollTrigger, { passive: true })

    return () => {
      clearTimeout(armTimer)
      clearTimeout(timer)
      window.removeEventListener('scroll', handleScrollTrigger)
    }
  }, [disabled])

  const handleClose = () => {
    setIsOpen(false)
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(SESSION_KEY, 'true')
    }
  }

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleWindowKeyDown = (e) => {
      if (e.key !== 'Escape') return
      handleClose()
    }
    window.addEventListener('keydown', handleWindowKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleWindowKeyDown)
    }
  }, [isOpen])

  const handleCardClick = (e) => {
    e.stopPropagation()
  }

  const handleKeyDownBackdrop = (e) => {
    if (e.key !== 'Escape') return
    handleClose()
  }

  if (!isOpen || disabled || typeof document === 'undefined') return null

  const titleText = deal === 'rent' ? t.modalTitleRent : t.modalTitleSale

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Підбір нерухомості через Telegram-бот Харків Ріелтер"
      onClick={handleClose}
      onKeyDown={handleKeyDownBackdrop}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        data-analytics-place="mascot_modal"
        onClick={handleCardClick}
        className="relative w-full max-w-[420px] max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden bg-gradient-to-b from-white via-[#F9FBFF] to-[#EEF5FC] border border-slate-200/90 rounded-[28px] shadow-[0_28px_70px_rgba(15,28,52,0.35)] animate-in zoom-in-95 duration-200"
      >
        {/* Soft Clean Close Button matching reference */}
        <button
          type="button"
          tabIndex={0}
          onClick={handleClose}
          aria-label="Закрити вікно"
          className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-30 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-500 hover:text-[#16325B] flex items-center justify-center cursor-pointer transition-all"
        >
          <X className="w-4 h-4 stroke-[2.25] pointer-events-none" />
        </button>

        <div className="overflow-y-auto overscroll-contain px-5 pt-12 pb-6 sm:px-8 sm:pt-9 sm:pb-7 text-center custom-scrollbar">
          {/* Top Tag Pill */}
          <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#EEF4FB] border border-slate-200/90 text-[#16325B] text-xs font-inter font-semibold mb-4">
            <span>{t.emptyBadge}</span>
          </div>

          {/* Bulldog Mascot illustration with magnifying glass */}
          <div className="relative flex flex-col items-center justify-center mb-4">
            <div className="relative w-36 sm:w-44 max-w-[176px] flex items-center justify-center">
              <img
                src="/images/mascots/bulldog-search.webp"
                alt="Бульдог Харків Ріелтер шукає квартиру з лупою"
                width={785}
                height={793}
                loading="lazy"
                decoding="async"
                className="w-full h-auto object-contain relative z-10 drop-shadow-[0_10px_20px_rgba(22,50,91,0.14)]"
              />
            </div>
            <div className="w-28 h-2.5 bg-[#16325B]/[0.08] rounded-full blur-[2px] -mt-1.5" aria-hidden="true" />
          </div>

          {/* Title */}
          <h3 className="font-inter font-extrabold text-2xl sm:text-[26px] text-[#16325B] mb-3 leading-[1.2] tracking-tight">
            {titleText}
          </h3>

          {/* Subtitle */}
          <p className="font-inter text-sm text-slate-600 leading-relaxed max-w-[330px] mx-auto mb-6 font-normal">
            {t.modalDesc}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col gap-2.5">
            <a
              href={BOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={0}
              onClick={handleClose}
              aria-label={t.modalCta}
              className="w-full py-3.5 px-6 bg-gradient-to-r from-[#16325B] to-[#1F4478] hover:opacity-95 text-white font-inter font-bold text-sm sm:text-[15px] rounded-2xl flex items-center justify-center gap-2.5 shadow-[0_10px_24px_rgba(22,50,91,0.24)] transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              <Send className="w-4 h-4 shrink-0 fill-white text-white" aria-hidden="true" />
              <span>{t.modalCta}</span>
            </a>

            <button
              type="button"
              tabIndex={0}
              onClick={handleClose}
              aria-label={t.modalSkip}
              className="text-xs sm:text-sm text-slate-500 hover:text-[#16325B] py-2 font-inter font-medium transition-colors cursor-pointer"
            >
              {t.modalSkip}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

export default MascotTelegramModal
