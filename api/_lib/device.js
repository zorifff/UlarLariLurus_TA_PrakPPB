// Identifikasi perangkat & IP untuk membatasi 1 perangkat = 1 akun dan mencegah spam bot.
import { createHmac, randomUUID } from 'node:crypto'

const COOKIE_NAME = 'ull_did'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function getSecret() {
  return `ull-device:${process.env.ADMIN_PASSWORD || process.env.DATABASE_URL || 'ularlarilurus'}`
}

const hash = (value) => createHmac('sha256', getSecret()).update(String(value)).digest('hex').slice(0, 32)

function signDeviceId(id) {
  return `${id}.${hash(`cookie:${id}`).slice(0, 16)}`
}

function verifySignedDeviceId(raw) {
  if (typeof raw !== 'string') return null
  const [id, sig] = raw.split('.')
  if (!id || !sig || !UUID_RE.test(id)) return null
  return sig === hash(`cookie:${id}`).slice(0, 16) ? id.toLowerCase() : null
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') ?? ''
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

export function getClientIp(request) {
  const xff = request.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  return request.headers.get('x-real-ip')?.trim() || '127.0.0.1'
}

/**
 * Ambil identitas perangkat dari HttpOnly cookie (prioritas utama, tidak bisa diubah lewat localStorage)
 * atau dari header `x-device-id` yang dikirim aplikasi.
 */
export function resolveDevice(request) {
  const fromCookie = verifySignedDeviceId(readCookie(request, COOKIE_NAME))
  const headerId = request.headers.get('x-device-id')?.trim()
  const fromHeader = headerId && UUID_RE.test(headerId) ? headerId.toLowerCase() : null
  const deviceId = fromCookie || fromHeader || randomUUID()

  const ip = getClientIp(request)
  const ua = (request.headers.get('user-agent') ?? '').slice(0, 160)

  return {
    deviceId,
    hasValidDeviceSignal: Boolean(fromCookie || fromHeader),
    deviceHash: hash(`dev:${deviceId}`),
    ipHash: hash(`ip:${ip}`),
    ipUaHash: hash(`ipua:${ip}|${ua}`),
    cookieHeader: `${COOKIE_NAME}=${encodeURIComponent(signDeviceId(deviceId))}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`,
  }
}
