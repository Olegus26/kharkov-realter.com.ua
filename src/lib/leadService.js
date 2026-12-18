import { getPhoneValidationError, normalizeUaPhone } from '@/lib/utils'
import { trackLead } from '@/lib/analytics'

const LEAD_ENDPOINTS = ['/api/lead', '/api/lead.php']

export const submitLead = async ({
  type = 'consult',
  name,
  phone,
  email = '',
  message = '',
  propertyId = null,
  propertyTitle = null,
  agentPhones = [],
  honeypot = '',
}) => {
  // Bot filled the hidden field: pretend success without sending anything
  if (honeypot) {
    return { success: true }
  }

  if (!name || !name.trim() || !phone || !phone.trim()) {
    return { success: false, error: "Будь ласка, заповніть обов'язкові поля: ім'я та телефон" }
  }

  const phoneError = getPhoneValidationError(phone)
  if (phoneError) {
    return { success: false, error: phoneError }
  }

  const normalizedAgentPhones = Array.isArray(agentPhones)
    ? Array.from(new Set(agentPhones.map((p) => normalizeUaPhone(p)).filter(Boolean))).slice(0, 3)
    : []

  const body = JSON.stringify({
    type,
    name: name.trim(),
    phone: normalizeUaPhone(phone) || phone.trim(),
    email: email ? email.trim() : '',
    message: message ? message.trim() : '',
    propertyId: propertyId ? String(propertyId) : '',
    propertyTitle: propertyTitle ? String(propertyTitle) : '',
    agentPhones: normalizedAgentPhones,
  })

  let lastServerError = ''

  for (const endpoint of LEAD_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body,
      })

      const contentType = res.headers.get('content-type') || ''
      if (!contentType.includes('application/json')) continue

      const data = await res.json()
      if (res.ok && data?.ok) {
        trackLead({ formType: type, propertyId: propertyId ? String(propertyId) : '' })
        return { success: true }
      }

      if (data?.error) {
        lastServerError = data.error
        if (res.status === 400 || res.status === 429) {
          return { success: false, error: data.error }
        }
      }
    } catch {
      // Try next endpoint
    }
  }

  return {
    success: false,
    error:
      lastServerError ||
      'Не вдалося надіслати заявку онлайн. Будь ласка, зателефонуйте нам або напишіть у месенджер.',
  }
}
