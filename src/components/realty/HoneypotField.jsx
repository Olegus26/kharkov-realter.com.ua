export const HONEYPOT_FIELD_NAME = 'website'

// Reads the hidden anti-spam field from the submitted form (real visitors never fill it)
export const readHoneypot = (event) => {
  const form = event?.currentTarget
  if (!form || !form.elements) return ''
  const field = form.elements.namedItem(HONEYPOT_FIELD_NAME)
  return field && typeof field.value === 'string' ? field.value.trim() : ''
}

const HoneypotField = () => (
  <div aria-hidden="true" className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden">
    <label>
      Website
      <input type="text" name={HONEYPOT_FIELD_NAME} tabIndex={-1} autoComplete="off" defaultValue="" />
    </label>
  </div>
)

export default HoneypotField
