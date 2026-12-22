import { randomBytes } from 'node:crypto'

export type VtpassEnvironment = 'sandbox' | 'live'
export type EpinVariationCode = 'utme-no-mock' | 'utme-mock'
export type EpinOrderStatus = 'initiated' | 'pending' | 'delivered' | 'failed' | 'reversed'
export type AirtimeNetwork = 'mtn' | 'airtel' | 'glo' | 'etisalat'

export type EpinVariation = {
  code: EpinVariationCode
  name: string
  amountKobo: number
}

export type VtpassResult = {
  status: EpinOrderStatus
  responseCode: string
  message: string
  transactionId: string | null
  simulated: boolean
  raw: Record<string, unknown>
}

const fallbackVariations: EpinVariation[] = [
  { code: 'utme-no-mock', name: 'UTME PIN (without mock)', amountKobo: 720000 },
  { code: 'utme-mock', name: 'UTME PIN (with mock)', amountKobo: 870000 },
]

export function getVtpassEnvironment(): VtpassEnvironment {
  return process.env.VTPASS_ENV === 'live' ? 'live' : 'sandbox'
}

function getBaseUrl() {
  return getVtpassEnvironment() === 'live' ? 'https://vtpass.com/api' : 'https://sandbox.vtpass.com/api'
}

function getKeys() {
  return {
    apiKey: process.env.VTPASS_API_KEY,
    publicKey: process.env.VTPASS_PUBLIC_KEY,
    secretKey: process.env.VTPASS_SECRET_KEY,
  }
}

export function isVtpassSimulation() {
  const keys = getKeys()
  return getVtpassEnvironment() === 'sandbox' && (process.env.VTPASS_SIMULATION === '1' || !keys.apiKey || !keys.publicKey || !keys.secretKey)
}

export function createVtpassRequestId() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date())
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${value.year}${value.month}${value.day}${value.hour}${value.minute}${randomBytes(6).toString('hex')}`
}

function sanitize(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') return {}
  const clone = JSON.parse(JSON.stringify(value)) as Record<string, unknown>
  const remove = (input: unknown) => {
    if (!input || typeof input !== 'object') return
    if (Array.isArray(input)) {
      input.forEach(remove)
      return
    }
    const record = input as Record<string, unknown>
    for (const key of Object.keys(record)) {
      if (/^(pin|purchased_code|profilecode|profile_code|billerscode)$/i.test(key)) delete record[key]
      else remove(record[key])
    }
  }
  remove(clone)
  return clone
}

async function vtpassRequest(path: string, init: RequestInit & { method: 'GET' | 'POST' }) {
  const keys = getKeys()
  if (!keys.apiKey || (init.method === 'GET' ? !keys.publicKey : !keys.secretKey)) {
    throw new Error('VTpass API keys are not configured.')
  }
  const headers: Record<string, string> = {
    'api-key': keys.apiKey,
    ...(init.method === 'GET' ? { 'public-key': keys.publicKey as string } : { 'secret-key': keys.secretKey as string }),
  }
  if (init.method === 'POST') headers['Content-Type'] = 'application/json'

  const response = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
    cache: 'no-store',
    signal: AbortSignal.timeout(30000),
  })
  const data = await response.json().catch(() => null) as Record<string, unknown> | null
  if (!data) throw new Error(`VTpass returned an unreadable response (${response.status}).`)
  return data
}

export async function getEpinVariations(): Promise<{ variations: EpinVariation[]; simulated: boolean }> {
  if (isVtpassSimulation()) return { variations: fallbackVariations, simulated: true }
  const data = await vtpassRequest('/service-variations?serviceID=jamb', { method: 'GET' })
  const content = data.content as { variations?: Array<Record<string, unknown>> } | undefined
  const variations = (content?.variations ?? [])
    .filter((item) => item.variation_code === 'utme-no-mock' || item.variation_code === 'utme-mock')
    .map((item) => ({
      code: item.variation_code as EpinVariationCode,
      name: String(item.name ?? item.variation_code),
      amountKobo: Math.round(Number(item.variation_amount) * 100),
    }))
    .filter((item) => Number.isFinite(item.amountKobo) && item.amountKobo > 0)
  if (!variations.length) throw new Error('VTpass returned no JAMB e-PIN options.')
  return { variations, simulated: false }
}

export async function verifyJambProfile(profileCode: string, variationCode: EpinVariationCode) {
  if (isVtpassSimulation()) {
    const valid = profileCode === '0123456789'
    return {
      valid,
      customerName: valid ? 'Sandbox Candidate' : null,
      message: valid ? 'Profile verified in sandbox simulation.' : 'Use sandbox profile code 0123456789.',
      simulated: true,
    }
  }
  const data = await vtpassRequest('/merchant-verify', {
    method: 'POST',
    body: JSON.stringify({ billersCode: profileCode, serviceID: 'jamb', type: variationCode }),
  })
  const content = data.content as Record<string, unknown> | undefined
  const customerName = typeof content?.Customer_Name === 'string' ? content.Customer_Name : null
  return {
    valid: String(data.code ?? '') === '000' && Boolean(customerName),
    customerName,
    message: String(data.response_description ?? data.message ?? 'Profile verification completed.'),
    simulated: false,
  }
}

function mapResult(data: Record<string, unknown>): VtpassResult {
  const code = String(data.code ?? '')
  const content = data.content as { transactions?: Record<string, unknown> } | undefined
  const transaction = content?.transactions
  const innerStatus = String(transaction?.status ?? '').toLowerCase()
  let status: EpinOrderStatus = 'failed'
  if (code === '040' || innerStatus === 'reversed') status = 'reversed'
  else if (code === '099' || code === '089' || innerStatus === 'pending' || innerStatus === 'initiated') status = 'pending'
  else if (code === '000' && innerStatus === 'delivered') status = 'delivered'
  else if (code === '000') status = 'pending'

  return {
    status,
    responseCode: code,
    message: String(data.response_description ?? data.message ?? 'VTpass transaction updated.'),
    transactionId: transaction?.transactionId ? String(transaction.transactionId) : null,
    simulated: false,
    raw: sanitize(data),
  }
}

export async function purchaseJambEpin(input: {
  requestId: string
  profileCode: string
  phone: string
  variationCode: EpinVariationCode
  amountKobo: number
}): Promise<VtpassResult> {
  if (isVtpassSimulation()) {
    const delivered = input.profileCode === '0123456789'
    return {
      status: delivered ? 'delivered' : 'failed',
      responseCode: delivered ? '000' : '016',
      message: delivered ? 'Sandbox e-PIN delivered.' : 'Sandbox purchase failed. Use profile code 0123456789.',
      transactionId: delivered ? `sandbox-${input.requestId}` : null,
      simulated: true,
      raw: { simulated: true, status: delivered ? 'delivered' : 'failed' },
    }
  }
  const data = await vtpassRequest('/pay', {
    method: 'POST',
    body: JSON.stringify({
      request_id: input.requestId,
      serviceID: 'jamb',
      variation_code: input.variationCode,
      billersCode: input.profileCode,
      amount: input.amountKobo / 100,
      phone: input.phone,
    }),
  })
  return mapResult(data)
}

export async function requeryJambEpin(requestId: string): Promise<VtpassResult> {
  if (isVtpassSimulation()) {
    return {
      status: 'delivered',
      responseCode: '000',
      message: 'Sandbox e-PIN delivered.',
      transactionId: `sandbox-${requestId}`,
      simulated: true,
      raw: { simulated: true, status: 'delivered' },
    }
  }
  const data = await vtpassRequest('/requery', {
    method: 'POST',
    body: JSON.stringify({ request_id: requestId }),
  })
  return mapResult(data)
}


export async function purchaseAirtime(input: {
  requestId: string
  network: AirtimeNetwork
  phone: string
  amountKobo: number
}): Promise<VtpassResult> {
  if (isVtpassSimulation()) {
    return {
      status: 'delivered',
      responseCode: '000',
      message: 'Sandbox airtime delivered.',
      transactionId: `sandbox-${input.requestId}`,
      simulated: true,
      raw: { simulated: true, status: 'delivered', network: input.network },
    }
  }
  const data = await vtpassRequest('/pay', {
    method: 'POST',
    body: JSON.stringify({
      request_id: input.requestId,
      serviceID: input.network,
      amount: input.amountKobo / 100,
      phone: input.phone,
    }),
  })
  return mapResult(data)
}

export async function requeryAirtime(requestId: string): Promise<VtpassResult> {
  if (isVtpassSimulation()) {
    return {
      status: 'delivered',
      responseCode: '000',
      message: 'Sandbox airtime delivered.',
      transactionId: `sandbox-${requestId}`,
      simulated: true,
      raw: { simulated: true, status: 'delivered' },
    }
  }
  const data = await vtpassRequest('/requery', {
    method: 'POST',
    body: JSON.stringify({ request_id: requestId }),
  })
  return mapResult(data)
}
