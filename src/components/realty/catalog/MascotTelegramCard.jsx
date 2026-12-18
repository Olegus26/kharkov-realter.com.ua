import { Send, X, Check } from 'lucide-react'
import { UI_TEXT } from '@/lib/i18n'

const BOT_URL = 'https://t.me/kharkovrealter_bot'

const MascotTelegramCard = ({ deal = 'sale', variant = 'keys', onDismiss }) => {
  const t = UI_TEXT.uk.mascot
  const handleDismiss = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!onDismiss) return
    onDismiss()
  }

  const handleKeyDownDismiss = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    handleDismiss(e)
  }

  const isSearchVariant = variant === 'search'

  const titleText = isSearchVariant
    ? (deal === 'rent' ? t.cardTitleSearchRent : t.cardTitleSearchSale)
    : (deal === 'rent' ? t.cardTitleKeysRent : t.cardTitleKeysSale)

  const descriptionText = isSearchVariant ? t.cardDescSearch : t.cardDescKeys

  const badgeTag = isSearchVariant ? t.cardBadgeSearch : t.cardBadgeKeys
  const mascotSrc = isSearchVariant ? '/images/mascots/bulldog-search.webp' : '/images/mascots/bulldog-keys.webp'
  const mascotAlt = isSearchVariant
    ? 'Бульдог Харків Ріелтер шукає квартиру з лупою'
    : 'Бульдог Харків Ріелтер тримає ключі від квартири'

  return (
    <div data-analytics-place="mascot_card" className="group relative bg-gradient-to-br from-[#EAF2FB] via-[#F5F9FE] to-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col justify-between h-full p-4 sm:p-5 shadow-[0_6px_24px_rgba(22,50,91,0.07)] hover:shadow-[0_14px_34px_rgba(22,50,91,0.13)] hover:-translate-y-1 transition-all duration-300">
      {/* Subtle architectural house line-art watermark in top-right background */}
      <svg
        viewBox="0 0 220 200"
        fill="none"
        aria-hidden="true"
        className="absolute -top-2 -right-4 w-48 h-44 text-[#16325B]/[0.08] pointer-events-none select-none"
      >
        <path
          d="M92 4v60M28 112l84-62 34 25V46h22v45l36 27M46 99v97h132v-95"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Header bar with clean pill tag and subtle close button */}
      <div className="flex items-center justify-between gap-3 relative z-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-slate-300/80 text-[#16325B] text-[11px] font-inter font-bold tracking-wide shadow-sm">
          <span>{badgeTag}</span>
        </div>

        {onDismiss && (
          <button
            type="button"
            tabIndex={0}
            onClick={handleDismiss}
            onKeyDown={handleKeyDownDismiss}
            aria-label="Закрити оголошення про Telegram-бот"
            className="w-8 h-8 rounded-full bg-white/90 hover:bg-slate-100 text-[#16325B] flex items-center justify-center transition-colors border border-slate-300/80 shadow-sm cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Bulldog Mascot illustration */}
      <div className="relative z-10 flex items-center justify-center my-1">
        <div className="relative w-36 sm:w-40 max-w-[162px] flex items-center justify-center">
          <img
            src={mascotSrc}
            alt={mascotAlt}
            width={774}
            height={798}
            loading="lazy"
            decoding="async"
            className="w-full h-auto max-h-[148px] object-contain relative z-10 drop-shadow-[0_10px_18px_rgba(22,50,91,0.14)] group-hover:scale-105 group-hover:-translate-y-0.5 transition-transform duration-300"
          />
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 text-center flex flex-col items-center">
        <h3 className="font-inter font-extrabold text-base sm:text-[18px] text-[#16325B] leading-snug mb-1.5 tracking-tight">
          {titleText}
        </h3>
        <p className="font-inter text-xs text-slate-600 leading-relaxed max-w-[270px] font-normal">
          {descriptionText}
        </p>

        {/* Soft mint-sky feature pills */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3 text-[11px] font-inter text-[#16325B] font-semibold">
          <span className="inline-flex items-center gap-1 bg-[#E5F3F1] px-2.5 py-0.5 rounded-full border border-[#BFDCD8]">
            <Check className="w-3 h-3 text-[#1C7C74] stroke-[2.5]" aria-hidden="true" />
            <span>{t.cardPillBase}</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-[#E5F3F1] px-2.5 py-0.5 rounded-full border border-[#BFDCD8]">
            <Check className="w-3 h-3 text-[#1C7C74] stroke-[2.5]" aria-hidden="true" />
            <span>{t.cardPillInstant}</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-[#E5F3F1] px-2.5 py-0.5 rounded-full border border-[#BFDCD8]">
            <Check className="w-3 h-3 text-[#1C7C74] stroke-[2.5]" aria-hidden="true" />
            <span>{t.cardPillNoSpam}</span>
          </span>
        </div>
      </div>

      {/* CTA Button */}
      <div className="relative z-10 pt-3">
        <a
          href={BOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={0}
          className="w-full py-3 px-4 bg-gradient-to-r from-[#16325B] to-[#1F4478] hover:opacity-95 text-white font-inter font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(22,50,91,0.22)] transition-all hover:-translate-y-0.5 active:translate-y-0"
        >
          <Send className="w-4 h-4 fill-white text-white shrink-0" aria-hidden="true" />
          <span>{t.cardCta}</span>
        </a>
      </div>
    </div>
  )
}

export default MascotTelegramCard
