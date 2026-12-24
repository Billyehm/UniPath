import { NextResponse } from 'next/server'
import { getApiUser } from '@/lib/api-auth'
import { createAdminClient } from '@/lib/supabase/admin'

type CentreInput = {
  id?: string
  name?: string
  contactName?: string | null
  phone?: string
  whatsapp?: string | null
  email?: string | null
  address?: string
  city?: string
  state?: string
  latitude?: number | string | null
  longitude?: number | string | null
  googleMapsUrl?: string | null
  services?: string[] | string
  notes?: string | null
  isVerified?: boolean
  isActive?: boolean
  sortOrder?: number | string
}

function isMissingTable(error: { code?: string; message?: string } | null) {
  return Boolean(error && (error.code === '42P01' || error.code === 'PGRST205' || /accredited_centres.*(does not exist|not found|schema cache)/i.test(error.message ?? '')))
}

function clean(value: unknown, max = 300) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function optionalClean(value: unknown, max = 500) {
  const text = clean(value, max)
  return text || null
}

function parseCoordinate(value: unknown, min: number, max: number, label: string) {
  if (value === null || value === undefined || value === '') return { value: null as number | null }
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number) || number < min || number > max) return { error: `${label} must be between ${min} and ${max}.` }
  return { value: number }
}

function validateCentre(body: CentreInput) {
  const name = clean(body.name, 180)
  const phone = clean(body.phone, 40)
  const address = clean(body.address, 400)
  const city = clean(body.city, 120)
  const state = clean(body.state, 120)
  const email = optionalClean(body.email, 180)
  const googleMapsUrl = optionalClean(body.googleMapsUrl, 1000)

  if (name.length < 2) return { error: 'Enter the centre name.' }
  if (phone.replace(/\D/g, '').length < 7) return { error: 'Enter a valid centre phone number.' }
  if (address.length < 3) return { error: 'Enter the centre address.' }
  if (city.length < 2) return { error: 'Enter the city.' }
  if (state.length < 2) return { error: 'Enter the state.' }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address, or leave email empty.' }
  if (googleMapsUrl) {
    try {
      const url = new URL(googleMapsUrl)
      if (!['http:', 'https:'].includes(url.protocol)) return { error: 'Google Maps link must start with http:// or https://.' }
    } catch {
      return { error: 'Enter a valid Google Maps link, or leave it empty.' }
    }
  }

  const latitude = parseCoordinate(body.latitude, -90, 90, 'Latitude')
  if (latitude.error) return { error: latitude.error }
  const longitude = parseCoordinate(body.longitude, -180, 180, 'Longitude')
  if (longitude.error) return { error: longitude.error }
  if ((latitude.value === null) !== (longitude.value === null)) {
    return { error: 'Enter both latitude and longitude, or leave both empty.' }
  }

  const rawServices = Array.isArray(body.services) ? body.services : typeof body.services === 'string' ? body.services.split(',') : []
  const services = [...new Set(rawServices.map((item) => clean(item, 80)).filter(Boolean))].slice(0, 20)
  const sortOrder = Number(body.sortOrder ?? 0)

  return {
    value: {
      name,
      contact_name: optionalClean(body.contactName, 180),
      phone,
      whatsapp: optionalClean(body.whatsapp, 40),
      email,
      address,
      city,
      state,
      latitude: latitude.value,
      longitude: longitude.value,
      google_maps_url: googleMapsUrl,
      services,
      notes: optionalClean(body.notes, 1000),
      is_verified: Boolean(body.isVerified),
      is_active: body.isActive !== false,
      sort_order: Number.isFinite(sortOrder) ? Math.trunc(sortOrder) : 0,
      updated_at: new Date().toISOString(),
    },
  }
}

async function requireStaff() {
  const { user, staff } = await getApiUser()
  if (!user) return { error: NextResponse.json({ error: 'Please sign in first.' }, { status: 401 }) }
  if (!staff) return { error: NextResponse.json({ error: 'Staff access is needed for this.' }, { status: 403 }) }
  return { user }
}

export async function GET(request: Request) {
  const { user, staff } = await getApiUser()
  if (!user) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })

  const wantsAll = new URL(request.url).searchParams.get('all') === '1'
  if (wantsAll && !staff) return NextResponse.json({ error: 'Staff access is needed for this.' }, { status: 403 })

  try {
    const admin = createAdminClient()
    let query = admin.from('accredited_centres').select('*').order('sort_order').order('state').order('city').order('name')
    if (!wantsAll) query = query.eq('is_active', true)
    const { data, error } = await query
    if (error) {
      if (isMissingTable(error)) return NextResponse.json({ centres: [], setupNeeded: true })
      throw error
    }
    return NextResponse.json({ centres: data ?? [], setupNeeded: false })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Could not load accredited centres.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await requireStaff()
  if (auth.error) return auth.error
  const parsed = validateCentre(await request.json().catch(() => ({})))
  if (parsed.error || !parsed.value) return NextResponse.json({ error: parsed.error || 'Check the centre details.' }, { status: 400 })

  const { data, error } = await createAdminClient().from('accredited_centres').insert(parsed.value).select('*').single()
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: 'Run the accredited centres migration in Supabase first.', setupNeeded: true }, { status: 503 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ centre: data }, { status: 201 })
}

export async function PATCH(request: Request) {
  const auth = await requireStaff()
  if (auth.error) return auth.error
  const body = await request.json().catch(() => ({})) as CentreInput
  if (!body.id) return NextResponse.json({ error: 'Centre id is missing.' }, { status: 400 })
  const parsed = validateCentre(body)
  if (parsed.error || !parsed.value) return NextResponse.json({ error: parsed.error || 'Check the centre details.' }, { status: 400 })

  const { data, error } = await createAdminClient().from('accredited_centres').update(parsed.value).eq('id', body.id).select('*').maybeSingle()
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: 'Run the accredited centres migration in Supabase first.', setupNeeded: true }, { status: 503 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!data) return NextResponse.json({ error: 'Centre not found.' }, { status: 404 })
  return NextResponse.json({ centre: data })
}

export async function DELETE(request: Request) {
  const auth = await requireStaff()
  if (auth.error) return auth.error
  const body = await request.json().catch(() => ({})) as { id?: string }
  if (!body.id) return NextResponse.json({ error: 'Centre id is missing.' }, { status: 400 })

  const { error } = await createAdminClient().from('accredited_centres').delete().eq('id', body.id)
  if (error) {
    if (isMissingTable(error)) return NextResponse.json({ error: 'Run the accredited centres migration in Supabase first.', setupNeeded: true }, { status: 503 })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
