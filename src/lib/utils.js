import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs) => twMerge(clsx(inputs))

export const isIframe = typeof window !== 'undefined' && window.self !== window.top

const UA_PHONE_OPERATOR_CODES = new Set([
  '31', '32', '33', '34', '35', '36', '37', '39',
  '41', '43', '44', '45', '46', '47', '48',
  '50', '51', '52', '53', '54', '55', '56', '57',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '73', '75', '77',
  '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
])

const extractUaNationalDigits = (rawValue) => {
  let digits = String(rawValue || '').replace(/\D/g, '')
  if (!digits) return ''

  while (digits.startsWith('380') && digits.length > 3) {
    digits = digits.slice(3)
  }
  if (digits.startsWith('80') && digits.length >= 10) {
    digits = digits.slice(2)
  }
  while (digits.startsWith('0') && digits.length > 1) {
    digits = digits.slice(1)
  }
  if (digits === '0') return ''

  if (digits.startsWith('38') && digits.length >= 11) {
    digits = digits.slice(2)
  }

  if (digits.length > 9) {
    const tailUa = digits.match(/380(\d{9})$/)
    if (tailUa) {
      digits = tailUa[1]
    } else {
      const tailZero = digits.match(/0([1-9]\d{8})$/)
      if (tailZero) {
        digits = tailZero[1]
      }
    }
  }

  return digits.slice(0, 9)
}

export const formatPhone = (value, prevValue = '') => {
  if (!value) return ''

  const raw = String(value)
  const isDeleting = Boolean(prevValue) && raw.length < String(prevValue).length
  const rawDigits = raw.replace(/\D/g, '')

  if (!rawDigits) {
    return !isDeleting && raw.trim() === '+' ? '+' : ''
  }

  if (rawDigits === '3' || rawDigits === '38' || rawDigits === '380') {
    if (isDeleting) return ''
    if (rawDigits === '3') return '+3'
    if (rawDigits === '38') return '+38'
    return '+380 '
  }

  if (rawDigits === '0' || rawDigits === '8' || rawDigits === '80') {
    if (isDeleting) return ''
    if (rawDigits === '8') return '8'
    return '+380 '
  }

  if (rawDigits === '3800') {
    return isDeleting ? '' : '+380 '
  }

  const digits = extractUaNationalDigits(raw)
  if (!digits) {
    return isDeleting ? '' : '+380 '
  }

  let formatted = '+380'
  if (digits.length > 0) formatted += ` (${digits.substring(0, 2)}`
  if (digits.length >= 3) formatted += `) ${digits.substring(2, 5)}`
  if (digits.length >= 6) formatted += `-${digits.substring(5, 7)}`
  if (digits.length >= 8) formatted += `-${digits.substring(7, 9)}`

  return formatted
}

export const normalizeUaPhone = (value) => {
  const national = extractUaNationalDigits(value)
  if (national.length !== 9) return ''
  if (!UA_PHONE_OPERATOR_CODES.has(national.slice(0, 2))) return ''
  if (/^(\d)\1{8}$/.test(national) || /^(\d)\1{6}$/.test(national.slice(2))) return ''
  return `+380${national}`
}

export const getPhoneValidationError = (value) => {
  if (!value || !String(value).trim()) {
    return 'Будь ласка, введіть номер телефону'
  }
  const national = extractUaNationalDigits(value)
  if (national.length < 9) {
    return 'Введіть повний номер телефону (9 цифр після +380), наприклад: +380 (50) 123-45-67'
  }
  if (!UA_PHONE_OPERATOR_CODES.has(national.slice(0, 2))) {
    return 'Перевірте код оператора у номері (наприклад: 050, 066, 067, 063, 095)'
  }
  if (/^(\d)\1{8}$/.test(national) || /^(\d)\1{6}$/.test(national.slice(2))) {
    return 'Будь ласка, введіть реальний номер телефону'
  }
  return ''
}

export const isValidPhone = (value) => getPhoneValidationError(value) === ''

export const CARD_IMG_WIDTH = 720
export const CARD_IMG_QUALITY = 82
export const DETAIL_IMG_WIDTH = 1600
export const DETAIL_IMG_QUALITY = 90

export const getOptimizedImageUrl = (url, width = CARD_IMG_WIDTH, quality = CARD_IMG_QUALITY) => {
  if (!url) return ''
  if (url.startsWith('/') || url.startsWith('data:') || url.includes('wsrv.nl')) return url
  if (url.includes('novostoy.com.ua')) {
    return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width}&q=${quality}&we&output=webp`
  }
  return url
}
