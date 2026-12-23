import { useState, useRef, useEffect } from 'react'
import { Check, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export const Autocomplete = ({
  options = [],
  value,
  onChange,
  placeholder,
  disabled,
  className,
  onInputChange,
  renderItem,
  minChars = 0,
  icon: Icon = Search,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [inputValue, setInputValue] = useState(value || '')
  const containerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) {
      const selected = options.find((o) => o.value === value)
      setInputValue(selected ? selected.label : (value || ''))
    }
  }, [value, isOpen, options])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleInputChange = (e) => {
    setInputValue(e.target.value)
    setIsOpen(true)
    if (onInputChange) onInputChange(e.target.value)
  }

  const handleSelect = (option) => {
    onChange(option.value)
    setIsOpen(false)
  }

  const handleClearSelection = (e) => {
    e.stopPropagation()
    onChange('')
    setInputValue('')
    if (onInputChange) onInputChange('')
  }

  const handleInputFocus = () => {
    setIsOpen(true)
  }

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(inputValue.toLowerCase())
  )

  return (
    <div ref={containerRef} className={cn('relative', isOpen ? 'z-[60]' : 'z-10', className)}>
      <div className="relative flex items-center w-full">
        <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none shrink-0" aria-hidden="true" />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={placeholder}
          className={cn(
            'w-full h-11 bg-white border border-slate-200/90 hover:border-slate-300 focus:border-navy/45 focus:ring-2 focus:ring-navy/15 text-foreground text-sm pl-9 pr-3.5 rounded-xl outline-none transition-all placeholder:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed',
            value && 'pr-9'
          )}
        />
        {value && (
          <button
            type="button"
            tabIndex={0}
            onClick={handleClearSelection}
            aria-label="Очистити вибране значення"
            className="absolute right-2.5 p-1 rounded-lg hover:bg-slate-100 text-muted-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {isOpen && inputValue.length >= minChars && (
        <div className="absolute top-full left-0 right-0 mt-2 surface-popover rounded-2xl p-1.5 z-50 max-h-60 overflow-y-auto font-inter custom-scrollbar">
          {filteredOptions.length === 0 ? (
            <div className="px-3 py-3 text-sm text-muted-foreground text-center">
              Нічого не знайдено
            </div>
          ) : (
            filteredOptions.map((opt, i) => (
              <button
                key={opt.value || i}
                type="button"
                tabIndex={0}
                onClick={() => handleSelect(opt)}
                className={cn(
                  'w-full text-left px-3 py-2 text-sm rounded-xl transition-colors hover:bg-muted/60 flex items-center justify-between',
                  value === opt.value ? 'bg-navy/[0.06] text-[#16325B] font-semibold' : 'text-foreground'
                )}
              >
                <span className="truncate">
                  {renderItem ? renderItem(opt) : opt.label}
                </span>
                {value === opt.value && <Check className="w-4 h-4 text-navy shrink-0 ml-2" />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  )
}
