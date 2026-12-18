import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react'
import { cn, getOptimizedImageUrl, DETAIL_IMG_WIDTH, DETAIL_IMG_QUALITY } from '@/lib/utils'

const SWIPE_THRESHOLD = 42

const PropertyLightbox = ({
  isOpen,
  images = [],
  activeIndex = 0,
  title = '',
  onClose,
  onSelectIndex,
}) => {
  const [isZoomed, setIsZoomed] = useState(false)
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [displayedIndex, setDisplayedIndex] = useState(activeIndex)
  const [fallbackRawMap, setFallbackRawMap] = useState({})
  const dragStartRef = useRef({ x: 0, y: 0, originX: 0, originY: 0 })
  const swipeStartRef = useRef({ x: 0, y: 0 })
  const lastTapRef = useRef(0)
  const thumbStripRef = useRef(null)
  const thumbItemRefs = useRef([])
  const requestedIndexRef = useRef(activeIndex)
  const loadedHighResRef = useRef(new Set())
  const preloadedHighResRef = useRef(new Set())

  const total = images.length

  const getHighResUrl = useCallback((rawUrl) => {
    if (!rawUrl) return ''
    if (fallbackRawMap[rawUrl]) return rawUrl
    return getOptimizedImageUrl(rawUrl, DETAIL_IMG_WIDTH, DETAIL_IMG_QUALITY)
  }, [fallbackRawMap])

  const resetZoom = useCallback(() => {
    setIsZoomed(false)
    setPanOffset({ x: 0, y: 0 })
    setIsDragging(false)
  }, [])

  const handlePrev = useCallback(
    (e) => {
      if (e) e.stopPropagation()
      if (total <= 1) return
      resetZoom()
      onSelectIndex(activeIndex === 0 ? total - 1 : activeIndex - 1)
    },
    [activeIndex, total, onSelectIndex, resetZoom]
  )

  const handleNext = useCallback(
    (e) => {
      if (e) e.stopPropagation()
      if (total <= 1) return
      resetZoom()
      onSelectIndex(activeIndex === total - 1 ? 0 : activeIndex + 1)
    },
    [activeIndex, total, onSelectIndex, resetZoom]
  )

  const handleToggleZoom = useCallback(
    (e) => {
      if (e) e.stopPropagation()
      setIsZoomed((prev) => {
        if (prev) {
          setPanOffset({ x: 0, y: 0 })
          return false
        }
        return true
      })
    },
    []
  )

  useEffect(() => {
    if (!isOpen) {
      resetZoom()
      return
    }

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handlePrev()
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleNext()
        return
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        setIsZoomed(true)
        return
      }
      if (e.key === '-') {
        e.preventDefault()
        resetZoom()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose, handlePrev, handleNext, resetZoom])

  useEffect(() => {
    if (!isOpen) return
    const strip = thumbStripRef.current
    const activeThumb = thumbItemRefs.current[activeIndex]
    if (!strip || !activeThumb) return
    const targetLeft = activeThumb.offsetLeft - strip.clientWidth / 2 + activeThumb.clientWidth / 2
    strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
  }, [isOpen, activeIndex])

  useEffect(() => {
    if (!isOpen || total === 0 || typeof window === 'undefined') return
    requestedIndexRef.current = activeIndex

    const warmSlide = (idx) => {
      const rawUrl = images[idx]
      if (!rawUrl) return
      const hiUrl = getHighResUrl(rawUrl)
      if (!hiUrl) return

      if (loadedHighResRef.current.has(hiUrl)) {
        if (idx === requestedIndexRef.current) {
          setDisplayedIndex(idx)
        }
        return
      }

      if (preloadedHighResRef.current.has(hiUrl)) return
      preloadedHighResRef.current.add(hiUrl)

      const preloadImg = new window.Image()
      preloadImg.decoding = 'async'
      preloadImg.onload = () => {
        loadedHighResRef.current.add(hiUrl)
        if (idx === requestedIndexRef.current) {
          setDisplayedIndex(idx)
        }
      }
      preloadImg.onerror = () => {
        if (hiUrl !== rawUrl && !preloadedHighResRef.current.has(rawUrl)) {
          preloadedHighResRef.current.add(rawUrl)
          const rawImg = new window.Image()
          rawImg.decoding = 'async'
          rawImg.onload = () => {
            loadedHighResRef.current.add(rawUrl)
            setFallbackRawMap((prev) => ({ ...prev, [rawUrl]: true }))
            if (idx === requestedIndexRef.current) {
              setDisplayedIndex(idx)
            }
          }
          rawImg.src = rawUrl
        }
      }
      preloadImg.src = hiUrl
    }

    const activeRaw = images[activeIndex]
    const activeHi = getHighResUrl(activeRaw)
    if (activeHi && loadedHighResRef.current.has(activeHi)) {
      setDisplayedIndex(activeIndex)
    } else {
      warmSlide(activeIndex)
    }

    if (total > 1) {
      const neighbors = [
        (activeIndex + 1) % total,
        (activeIndex - 1 + total) % total,
        (activeIndex + 2) % total,
      ]
      neighbors.forEach((nIdx) => warmSlide(nIdx))
    }
  }, [isOpen, activeIndex, images, total, getHighResUrl])

  if (!isOpen || total === 0 || typeof document === 'undefined') return null

  const safeDisplayIndex = displayedIndex < total ? displayedIndex : activeIndex
  const currentRawUrl = images[safeDisplayIndex] || images[0]
  const currentHighResUrl = getHighResUrl(currentRawUrl)
  const isTransitionPending = safeDisplayIndex !== activeIndex

  const handleBackdropClick = () => {
    if (isZoomed) {
      resetZoom()
      return
    }
    onClose()
  }

  const handleImageDoubleClick = (e) => {
    e.stopPropagation()
    handleToggleZoom()
  }

  const handleMouseDown = (e) => {
    if (!isZoomed) return
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originX: panOffset.x,
      originY: panOffset.y,
    }
  }

  const handleMouseMove = (e) => {
    if (!isZoomed || !isDragging) return
    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y
    setPanOffset({
      x: Math.max(-360, Math.min(360, dragStartRef.current.originX + dx)),
      y: Math.max(-280, Math.min(280, dragStartRef.current.originY + dy)),
    })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return
    const touch = e.touches[0]

    const now = Date.now()
    if (now - lastTapRef.current < 280) {
      e.preventDefault()
      handleToggleZoom()
      lastTapRef.current = 0
      return
    }
    lastTapRef.current = now

    if (isZoomed) {
      setIsDragging(true)
      dragStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        originX: panOffset.x,
        originY: panOffset.y,
      }
      return
    }

    swipeStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchMove = (e) => {
    if (!isZoomed || !isDragging || e.touches.length !== 1) return
    const touch = e.touches[0]
    const dx = touch.clientX - dragStartRef.current.x
    const dy = touch.clientY - dragStartRef.current.y
    setPanOffset({
      x: Math.max(-260, Math.min(260, dragStartRef.current.originX + dx)),
      y: Math.max(-240, Math.min(240, dragStartRef.current.originY + dy)),
    })
  }

  const handleTouchEnd = (e) => {
    if (isZoomed) {
      setIsDragging(false)
      return
    }
    if (!e.changedTouches || e.changedTouches.length === 0) return
    const touch = e.changedTouches[0]
    const dx = touch.clientX - swipeStartRef.current.x
    const dy = touch.clientY - swipeStartRef.current.y

    if (Math.abs(dx) >= SWIPE_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        handleNext()
      } else {
        handlePrev()
      }
    }
  }

  const handleHighResLoad = () => {
    if (currentHighResUrl) {
      loadedHighResRef.current.add(currentHighResUrl)
    }
  }

  const handleHighResError = () => {
    if (currentRawUrl && !fallbackRawMap[currentRawUrl] && currentHighResUrl !== currentRawUrl) {
      setFallbackRawMap((prev) => ({ ...prev, [currentRawUrl]: true }))
    }
  }

  const handleThumbClick = (index, e) => {
    e.stopPropagation()
    resetZoom()
    onSelectIndex(index)
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Перегляд фотографій на весь екран"
      className="fixed inset-0 z-[130] bg-black/95 backdrop-blur-sm flex flex-col justify-between select-none"
      onClick={handleBackdropClick}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Top Bar */}
      <div
        className="flex items-center justify-between gap-3 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-3 py-1.5 rounded-full bg-white/10 text-white text-xs font-inter font-semibold tracking-wider shrink-0">
            {activeIndex + 1} / {total}
          </span>
          {title && (
            <p className="hidden sm:block text-white/80 text-sm font-inter truncate max-w-md lg:max-w-xl">
              {title}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            tabIndex={0}
            onClick={handleToggleZoom}
            aria-label={isZoomed ? 'Зменшити фото' : 'Збільшити фото'}
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {isZoomed ? <ZoomOut className="w-5 h-5" /> : <ZoomIn className="w-5 h-5" />}
          </button>

          <button
            type="button"
            tabIndex={0}
            onClick={onClose}
            aria-label="Закрити повноекранний перегляд"
            className="w-11 h-11 rounded-full bg-red-600 hover:bg-red-500 active:scale-95 text-white flex items-center justify-center shadow-lg transition-all cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {/* Center Photo Stage */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center px-2 sm:px-16 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {total > 1 && (
          <button
            type="button"
            tabIndex={0}
            onClick={handlePrev}
            aria-label="Попереднє фото"
            className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={currentHighResUrl}
          alt={title ? `${title} — фото ${activeIndex + 1}` : `Фото ${activeIndex + 1}`}
          decoding="async"
          draggable={false}
          onLoad={handleHighResLoad}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={handleImageDoubleClick}
          onMouseDown={handleMouseDown}
          onError={handleHighResError}
          style={{
            transform: isZoomed
              ? `translate3d(${panOffset.x}px, ${panOffset.y}px, 0) scale(2)`
              : 'translate3d(0, 0, 0) scale(1)',
          }}
          className={cn(
            'max-h-full max-w-full object-contain rounded-lg select-none transition-all duration-150',
            isTransitionPending && 'opacity-80',
            isZoomed ? (isDragging ? 'cursor-grabbing transition-none' : 'cursor-grab') : 'cursor-zoom-in'
          )}
        />

        {total > 1 && (
          <button
            type="button"
            tabIndex={0}
            onClick={handleNext}
            aria-label="Наступне фото"
            className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/55 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {total > 1 && (
        <div
          className="px-3 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] z-20"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            ref={thumbStripRef}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-4xl mx-auto py-1"
          >
            {images.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                tabIndex={0}
                ref={(el) => {
                  thumbItemRefs.current[idx] = el
                }}
                onClick={(e) => handleThumbClick(idx, e)}
                aria-label={`Фото ${idx + 1}`}
                className={cn(
                  'shrink-0 w-16 h-11 sm:w-20 sm:h-14 rounded-lg overflow-hidden border-2 transition-all cursor-pointer',
                  idx === activeIndex
                    ? 'border-white opacity-100 scale-105'
                    : 'border-transparent opacity-50 hover:opacity-90'
                )}
              >
                <img
                  src={getOptimizedImageUrl(imgUrl, 380, 86)}
                  alt=""
                  decoding="async"
                  className="w-full h-full object-cover pointer-events-none"
                  onError={(e) => {
                    if (imgUrl && !e.currentTarget.dataset.rawTried && e.currentTarget.src !== imgUrl) {
                      e.currentTarget.dataset.rawTried = '1'
                      e.currentTarget.src = imgUrl
                    }
                  }}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>,
    document.body
  )
}

export default PropertyLightbox
