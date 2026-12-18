import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const GlassBanner = ({
  eyebrow,
  title,
  subtitle,
  buttonLabel,
  buttonTo,
  buttonState,
  onButtonClick,
  className = '',
  glassClassName = '',
  compact = false,
  children,
}) => {
  return (
    <div className={cn('cta-banner', compact && 'p-3 sm:p-4', className)}>
      <span className="cta-orb cta-orb-1" aria-hidden="true" />
      <span className="cta-orb cta-orb-2" aria-hidden="true" />
      <span className="cta-orb cta-orb-3" aria-hidden="true" />
      <span className="cta-orb cta-orb-4" aria-hidden="true" />
      <span className="cta-orb cta-orb-5" aria-hidden="true" />

      <div
        className={cn(
          'cta-glass',
          children
            ? 'p-6 sm:p-10'
            : 'max-w-[920px] mx-auto px-5 py-9 sm:px-10 sm:py-14 text-center',
          glassClassName
        )}
      >
        {children ? (
          children
        ) : (
          <>
            {eyebrow && (
              <p className="mb-3.5 text-[11px] sm:text-xs font-inter font-semibold tracking-[0.18em] uppercase text-blue-100/85">
                {eyebrow}
              </p>
            )}

            {title && (
              <h2 className="mb-4 font-cormorant font-extrabold tracking-tight text-3xl sm:text-5xl text-white leading-[1.15]">
                {title}
              </h2>
            )}

            {subtitle && (
              <p className="mx-auto mb-8 max-w-[540px] font-inter text-sm sm:text-base leading-relaxed text-blue-50/85">
                {subtitle}
              </p>
            )}

            {buttonLabel && buttonTo && (
              <Link
                to={buttonTo}
                state={buttonState}
                tabIndex={0}
                aria-label={buttonLabel}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 sm:py-4 rounded-full bg-white text-[#16325B] font-inter text-xs sm:text-[13px] font-bold tracking-wider uppercase shadow-lg hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(10,24,48,0.3)] transition-all"
              >
                <span>{buttonLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}

            {buttonLabel && !buttonTo && onButtonClick && (
              <button
                type="button"
                tabIndex={0}
                onClick={onButtonClick}
                aria-label={buttonLabel}
                className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 sm:py-4 rounded-full bg-white text-[#16325B] font-inter text-xs sm:text-[13px] font-bold tracking-wider uppercase shadow-lg hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(10,24,48,0.3)] transition-all cursor-pointer"
              >
                <span>{buttonLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default GlassBanner
