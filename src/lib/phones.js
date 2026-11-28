import { OFFICES, HOTLINE_PHONE } from '@/data/offices'

const CONSULTATION_PHONE_GROUPS = [
  ['+380 (98) 284-33-43', '+380 (95) 775-08-88'],
  ['+380 (50) 749-85-60', '+380 (67) 571-89-44'],
  ['+380 (50) 135-18-16', '+380 (95) 737-22-61'],
  ['+380 (99) 924-90-31', '+380 (96) 076-02-99'],
  ['+380 (97) 943-07-93', '+380 (97) 016-15-07'],
  ['+380 (99) 933-89-02', '+380 (93) 396-35-10'],
  ['+380 (67) 803-52-48', '+380 (50) 505-91-78'],
  ['+380 (67) 714-36-52', '+380 (66) 909-51-04'],
  ['+380 (73) 056-16-70', '+380 (67) 575-51-09'],
  ['+380 (99) 049-83-91', '+380 (96) 201-02-20'],
  ['+380 (67) 713-63-63', '+380 (50) 713-63-63'],
  ['+380 (50) 949-14-87', '+380 (97) 520-87-50'],
  ['+380 (99) 484-46-69', '+380 (67) 113-11-95'],
  ['+380 (95) 737-22-61', '+380 (93) 396-35-10']
]

export const getPhoneLink = (phoneStr) => {
  if (!phoneStr) return 'tel:+380957372261'
  return `tel:${phoneStr.replace(/[^0-9+]/g, '')}`
}

const getKyivDayIndex = () => {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Kyiv',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())
    const year = Number(parts.find((p) => p.type === 'year')?.value)
    const month = Number(parts.find((p) => p.type === 'month')?.value)
    const day = Number(parts.find((p) => p.type === 'day')?.value)
    if (year && month && day) {
      return Math.floor(Date.UTC(year, month - 1, day) / 86400000) + 1
    }
  } catch {
    // Fallback to local calendar date if Intl timeZone is unavailable
  }
  const now = new Date()
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000) + 1
}

export const getPhonesForToday = () => {
  const index = getKyivDayIndex() % CONSULTATION_PHONE_GROUPS.length
  const phones = CONSULTATION_PHONE_GROUPS[index]
  if (phones && phones.length > 0) {
    return phones
  }
  return [HOTLINE_PHONE]
}

export const getAllOffices = () => OFFICES
