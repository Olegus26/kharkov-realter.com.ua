import { cn } from '@/lib/utils'

export const EYEBROW_CLASS =
  'text-xs tracking-[0.22em] uppercase text-gold font-inter font-semibold mb-2.5'

export const PAGE_TITLE_CLASS =
  'font-cormorant font-extrabold tracking-tight text-3xl sm:text-5xl text-foreground leading-[1.12]'

export const SECTION_TITLE_CLASS =
  'font-cormorant font-extrabold tracking-tight text-3xl sm:text-4xl lg:text-[42px] text-foreground leading-[1.15]'

export const SUBTITLE_CLASS =
  'text-sm sm:text-base text-muted-foreground font-inter leading-relaxed mt-3 max-w-2xl'

export const PageHeader = ({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  bordered = true,
  rightContent = null,
  className = '',
  children = null,
}) => {
  const isCentered = align === 'center'

  return (
    <header
      className={cn(
        'pt-8 pb-8 sm:pt-10 sm:pb-10',
        bordered ? 'border-b border-border mb-10 sm:mb-12' : 'mb-8 sm:mb-10',
        isCentered && 'text-center',
        className
      )}
    >
      <div className={cn(rightContent && 'flex flex-col md:flex-row md:items-end justify-between gap-4')}>
        <div className={cn(isCentered && 'mx-auto')}>
          {eyebrow && <p className={EYEBROW_CLASS}>{eyebrow}</p>}
          <h1 className={PAGE_TITLE_CLASS}>{title}</h1>
          {subtitle && (
            <p className={cn(SUBTITLE_CLASS, isCentered && 'mx-auto')}>
              {subtitle}
            </p>
          )}
        </div>
        {rightContent}
      </div>
      {children}
    </header>
  )
}

export const SectionHeader = ({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  className = '',
  titleClassName = '',
}) => {
  const isCentered = align === 'center'

  return (
    <div className={cn(isCentered && 'text-center max-w-2xl mx-auto', className)}>
      {eyebrow && <p className={EYEBROW_CLASS}>{eyebrow}</p>}
      <h2 className={cn(SECTION_TITLE_CLASS, titleClassName)}>{title}</h2>
      {subtitle && (
        <p className={cn(SUBTITLE_CLASS, isCentered && 'mx-auto')}>
          {subtitle}
        </p>
      )}
    </div>
  )
}

export default PageHeader
