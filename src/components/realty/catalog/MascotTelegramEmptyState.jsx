import { Send, RotateCcw } from 'lucide-react'
import { UI_TEXT } from '@/lib/i18n'

const BOT_URL = 'https://t.me/kharkovrealter_bot'

const MascotTelegramEmptyState = ({ deal = 'sale', onClearFilters }) => {
  const t = UI_TEXT.uk.mascot
  const handleClear = (e) => {
    e.preventDefault()
    if (!onClearFilters) return
    onClearFilters()
  }

  const handleKeyDownClear = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    handleClear(e)
  }

  const headingText = deal === 'rent' ? t.emptyRent : t.emptySale

  return (
    <div data-analytics-place="mascot_empty" className="max-w-xl mx-auto my-12 p-8 sm:p-10 bg-gradient-to-b from-white via-[#F8FBFF] to-[#EEF5FC] border border-slate-200/90 rounded-[28px] text-center shadow-[0_16px_44px_rgba(22,50,91,0.09)] relative overflow-hidden">
      {/* Top badge */}
      <div className="relative z-10 inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#EEF4FB] border border-slate-200/90 text-[#16325B] text-xs font-inter font-semibold mb-5">
        <span>{t.emptyBadge}</span>
      </div>

      {/* Bulldog Mascot illustration */}
      <div className="relative z-10 flex flex-col items-center justify-center mb-5">
        <div className="relative w-40 sm:w-48 max-w-[196px] flex items-center justify-center">
          <img
            src="/images/mascots/bulldog-search.webp"
            alt="Бульдог Харків Ріелтер шукає квартиру з лупою"
            width={785}
            height={793}
            loading="lazy"
            decoding="async"
            className="w-full h-auto object-contain relative z-10 drop-shadow-[0_12px_22px_rgba(22,50,91,0.15)] hover:scale-105 transition-transform duration-300"
          />
        </div>
        <div className="w-32 h-2.5 bg-[#16325B]/[0.08] rounded-full blur-[2px] -mt-1.5" aria-hidden="true" />
      </div>

      {/* Main text */}
      <h3 className="relative z-10 font-inter font-extrabold text-2xl sm:text-3xl text-[#16325B] mb-3 leading-tight tracking-tight">
        {headingText}
      </h3>

      <p className="relative z-10 text-sm sm:text-[15px] text-slate-600 font-inter max-w-md mx-auto leading-relaxed mb-7">
        {t.emptyDesc}
      </p>

      {/* Action Buttons */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-3">
        <a
          href={BOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={0}
          className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-[#16325B] to-[#1F4478] hover:opacity-95 text-white font-inter font-bold text-sm rounded-2xl flex items-center justify-center gap-2.5 shadow-[0_8px_20px_rgba(22,50,91,0.22)] transition-all hover:-translate-y-0.5 active:translate-y-0"
        >
          <Send className="w-4 h-4 fill-white text-white shrink-0" aria-hidden="true" />
          <span>{t.emptyCta}</span>
        </a>

        {onClearFilters && (
          <button
            type="button"
            tabIndex={0}
            onClick={handleClear}
            onKeyDown={handleKeyDownClear}
            className="w-full sm:w-auto px-5 py-3.5 bg-white hover:bg-slate-50 text-[#16325B] font-inter font-semibold text-sm rounded-2xl border border-slate-200 flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.emptyReset}</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default MascotTelegramEmptyState
