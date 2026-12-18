import FilterPopover, { FilterTitle } from './FilterPopover'

const INPUT_CLASS =
  'w-full bg-white border border-slate-200/90 text-sm px-3.5 py-2.5 rounded-xl outline-none focus:border-navy/45 focus:ring-2 focus:ring-navy/15 transition-all text-foreground placeholder:text-slate-400'

const formatRangeBound = (value, unit) => {
  const num = Number(value)
  const formatted = Number.isFinite(num) ? num.toLocaleString('uk-UA') : String(value)
  if (unit === '$') return `$${formatted}`
  if (unit) return `${formatted} ${unit}`
  return formatted
}

const RangeFilter = ({ label, title = label, unit = '', minValue, maxValue, onMinChange, onMaxChange }) => {
  const fromWord = 'від'
  const toWord = 'до'
  const hasRange = Boolean(minValue || maxValue)
  let displayLabel = ''
  if (hasRange) {
    if (minValue && maxValue) {
      displayLabel = `${label}: ${formatRangeBound(minValue, unit)}–${formatRangeBound(maxValue, unit)}`
    } else if (minValue) {
      displayLabel = `${label}: ${fromWord} ${formatRangeBound(minValue, unit)}`
    } else {
      displayLabel = `${label}: ${toWord} ${formatRangeBound(maxValue, unit)}`
    }
  }

  return (
    <FilterPopover
      label={label}
      displayLabel={displayLabel}
      isActive={hasRange}
      contentClassName="w-[min(272px,calc(100vw-1.5rem))] p-4 sm:p-5"
    >
    <FilterTitle>{title}</FilterTitle>
    <div className="flex items-center gap-2 mb-2">
      <input
        type="number"
        min="0"
        inputMode="numeric"
        placeholder={fromWord}
        aria-label={`${label}: ${fromWord}`}
        value={minValue}
        onChange={(e) => onMinChange(e.target.value)}
        className={INPUT_CLASS}
      />
      <span className="text-muted-foreground" aria-hidden="true">–</span>
      <input
        type="number"
        min="0"
        inputMode="numeric"
        placeholder={toWord}
        aria-label={`${label}: ${toWord}`}
        value={maxValue}
        onChange={(e) => onMaxChange(e.target.value)}
        className={INPUT_CLASS}
      />
    </div>
  </FilterPopover>
  )
}

export default RangeFilter
