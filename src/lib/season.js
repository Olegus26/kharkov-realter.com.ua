import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'

export const SEASONS = ['winter', 'spring', 'summer', 'autumn']
export const TIMES_OF_DAY = ['day', 'sunset', 'night']

const TIME_PARAM_ALIASES = {
  day: 'day',
  morning: 'day',
  utro: 'day',
  ranok: 'day',
  sunset: 'sunset',
  evening: 'sunset',
  vechir: 'sunset',
  zakat: 'sunset',
  night: 'night',
  nich: 'night',
}

/**
 * Extracts month (0-11), hour (0-23), and minute (0-59) in Kharkiv timezone (Europe/Kyiv)
 * so the hero illustration always matches real daylight outside in Kharkiv.
 */
export const getKharkivDateParts = (date = new Date()) => {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Kyiv',
      month: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    }).formatToParts(date)

    const map = {}
    for (const part of parts) {
      if (part.type !== 'literal') {
        map[part.type] = Number(part.value)
      }
    }

    if (
      Number.isFinite(map.month) &&
      Number.isFinite(map.hour) &&
      Number.isFinite(map.minute)
    ) {
      return {
        monthIndex: map.month - 1,
        hours: map.hour % 24,
        minutes: map.minute,
      }
    }
  } catch {
    // Fallback to device clock if Intl timeZone is unavailable
  }

  return {
    monthIndex: date.getMonth(),
    hours: date.getHours(),
    minutes: date.getMinutes(),
  }
}

export const getSeasonByMonth = (monthIndex) => {
  if (monthIndex === 11 || monthIndex === 0 || monthIndex === 1) {
    return 'winter'
  }
  if (monthIndex >= 2 && monthIndex <= 4) {
    return 'spring'
  }
  if (monthIndex >= 5 && monthIndex <= 7) {
    return 'summer'
  }
  return 'autumn'
}

/**
 * Kharkiv daylight schedule:
 * - Winter (Dec, Jan, Feb):
 *     day:    07:30 — 15:30
 *     sunset: 15:30 — 19:00
 *     night:  19:00 — 07:30
 * - Spring (Mar, Apr, May) & Autumn (Sep, Oct, Nov):
 *     day:    06:30 — 17:30
 *     sunset: 17:30 — 20:30
 *     night:  20:30 — 06:30
 * - Summer (Jun, Jul, Aug):
 *     day:    05:00 — 19:30
 *     sunset: 19:30 — 22:00
 *     night:  22:00 — 05:00
 */
export const getTimeOfDayBySchedule = (season, hours, minutes = 0) => {
  const totalMinutes = hours * 60 + minutes

  if (season === 'winter') {
    if (totalMinutes >= 7 * 60 + 30 && totalMinutes < 15 * 60 + 30) return 'day'
    if (totalMinutes >= 15 * 60 + 30 && totalMinutes < 19 * 60) return 'sunset'
    return 'night'
  }

  if (season === 'summer') {
    if (totalMinutes >= 5 * 60 && totalMinutes < 19 * 60 + 30) return 'day'
    if (totalMinutes >= 19 * 60 + 30 && totalMinutes < 22 * 60) return 'sunset'
    return 'night'
  }

  // Spring & Autumn
  if (totalMinutes >= 6 * 60 + 30 && totalMinutes < 17 * 60 + 30) return 'day'
  if (totalMinutes >= 17 * 60 + 30 && totalMinutes < 20 * 60 + 30) return 'sunset'
  return 'night'
}

export const getCurrentSeason = (
  search = typeof window !== 'undefined' ? window.location.search : '',
  date = new Date()
) => {
  const param = new URLSearchParams(search).get('season')?.toLowerCase()
  if (param && SEASONS.includes(param)) {
    return param
  }
  const { monthIndex } = getKharkivDateParts(date)
  return getSeasonByMonth(monthIndex)
}

export const getCurrentTimeOfDay = (
  season,
  search = typeof window !== 'undefined' ? window.location.search : '',
  date = new Date()
) => {
  const rawParam = new URLSearchParams(search).get('time')?.toLowerCase()
  const mappedParam = rawParam ? TIME_PARAM_ALIASES[rawParam] : ''
  if (mappedParam && TIMES_OF_DAY.includes(mappedParam)) {
    return mappedParam
  }
  const { hours, minutes } = getKharkivDateParts(date)
  return getTimeOfDayBySchedule(season, hours, minutes)
}

export const getSeasonalAssets = (
  season = getCurrentSeason(),
  timeOfDay = getCurrentTimeOfDay(season)
) => {
  const safeSeason = SEASONS.includes(season) ? season : 'autumn'
  const safeTime = TIMES_OF_DAY.includes(timeOfDay) ? timeOfDay : 'day'
  const isWinter = safeSeason === 'winter'

  return {
    season: safeSeason,
    timeOfDay: safeTime,
    isWinter,
    logo: isWinter ? '/images/brand/logo-winter.png' : '/images/brand/logo.png',
    heroDesktop: `/images/backgrounds/hero-${safeSeason}-${safeTime}.webp`,
    heroMobile: `/images/backgrounds/hero-${safeSeason}-${safeTime}-mobile.webp`,
    aboutDesktop: `/images/backgrounds/about-${safeSeason}.webp`,
    aboutMobile: `/images/backgrounds/about-${safeSeason}-mobile.webp`,
  }
}

export const useSeasonalAssets = () => {
  const { search } = useLocation()
  const [minuteBucket, setMinuteBucket] = useState(() => Math.floor(Date.now() / 60000))

  useEffect(() => {
    const intervalId = setInterval(() => {
      setMinuteBucket(Math.floor(Date.now() / 60000))
    }, 30000)

    return () => clearInterval(intervalId)
  }, [])

  return useMemo(() => {
    const now = new Date(minuteBucket * 60000)
    const season = getCurrentSeason(search, now)
    const timeOfDay = getCurrentTimeOfDay(season, search, now)
    return getSeasonalAssets(season, timeOfDay)
  }, [search, minuteBucket])
}
