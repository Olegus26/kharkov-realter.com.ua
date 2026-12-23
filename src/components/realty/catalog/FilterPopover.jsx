import { useState, useRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

const getTriggerClass = (isSelected) =>
  cn(
    'relative w-full sm:w-auto h-11 px-4 rounded-xl text-sm font-medium flex items-center justify-between gap-2.5 transition-colors border outline-none focus-visible:ring-2 focus-visible:ring-navy/20 [&[data-state=open]>svg]:rotate-180',
    isSelected
      ? 'bg-navy/[0.06] border-navy/35 text-[#16325B] font-semibold hover:bg-navy/10'
      : 'bg-slate-50/90 hover:bg-slate-100 border-slate-200/80 text-foreground'
  )

// Popover with a rounded-xl trigger. `count` shows a numeric badge, `isActive` highlights active range filters
const FilterPopover = ({
  label,
  displayLabel = '',
  count = 0,
  isActive = false,
  triggerClassName = '',
  contentClassName = 'w-64 p-5',
  children,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef(null)
  const isSelected = count > 0 || isActive
  const shownLabel = isSelected && displayLabel ? displayLabel : label

  const handleOpenChange = (nextOpen) => {
    if (nextOpen && typeof window !== 'undefined' && window.innerWidth < 640 && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      if (rect.top < 80 || rect.bottom > window.innerHeight - 220) {
        window.scrollBy({ top: rect.top - 92, behavior: 'instant' })
      }
    }
    setIsOpen(nextOpen)
  }

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger ref={triggerRef} className={cn(getTriggerClass(isSelected), triggerClassName)}>
        <span className="truncate max-w-[200px]">{shownLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-200" aria-hidden="true" />
        {count > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-navy text-white flex items-center justify-center text-[11px] rounded-full font-bold shadow-sm">
            {count}
          </span>
        )}
        {isActive && !displayLabel && (
          <span className="absolute top-0 right-1 w-3 h-3 bg-navy border-2 border-card rounded-full" />
        )}
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          contentClassName,
          'flex flex-col max-w-[calc(100vw-1.5rem)] max-h-[min(500px,var(--radix-popover-content-available-height,calc(100dvh-6rem)))] surface-popover rounded-2xl overflow-hidden'
        )}
        side="bottom"
        sticky="always"
        avoidCollisions
        align="start"
        collisionPadding={{ top: 76, bottom: 16, left: 12, right: 12 }}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

export const FilterTitle = ({ children, className = 'mb-3' }) => (
  <p className={`text-[11px] tracking-widest uppercase text-muted-foreground font-semibold ${className}`}>{children}</p>
)

export default FilterPopover
