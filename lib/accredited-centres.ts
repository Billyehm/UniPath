export type AccreditedCentre = {
  id: string
  name: string
  contact_name: string | null
  phone: string
  whatsapp: string | null
  email: string | null
  address: string
  city: string
  state: string
  latitude: number | null
  longitude: number | null
  google_maps_url: string | null
  services: string[]
  notes: string | null
  is_verified: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export function normalizeNigerianPhone(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('234')) return digits
  if (digits.startsWith('0')) return `234${digits.slice(1)}`
  if (/^[789]\d{9}$/.test(digits)) return `234${digits}`
  return digits
}

export function centreMapQuery(centre: AccreditedCentre) {
  if (centre.latitude != null && centre.longitude != null) return `${centre.latitude},${centre.longitude}`
  return `${centre.name}, ${centre.address}, ${centre.city}, ${centre.state}, Nigeria`
}

export function centreDirectionsUrl(centre: AccreditedCentre) {
  if (centre.google_maps_url) return centre.google_maps_url
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(centreMapQuery(centre))}`
}

export function centreMapEmbedUrl(centre: AccreditedCentre) {
  return `https://www.google.com/maps?q=${encodeURIComponent(centreMapQuery(centre))}&output=embed`
}
