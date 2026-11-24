const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

function encodeUuid(id) {
  const hex = id.replace(/-/g, '')
  let binary = ''
  for (let i = 0; i < 32; i += 2) {
    binary += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeUuid(encoded) {
  if (typeof encoded !== 'string' || encoded.length !== 22) return null
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + '=='
    const binary = atob(base64)
    if (binary.length !== 16) return null
    let hex = ''
    for (let i = 0; i < 16; i++) {
      hex += binary.charCodeAt(i).toString(16).padStart(2, '0')
    }
    const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
    return UUID_RE.test(uuid) ? uuid : null
  } catch {
    return null
  }
}

function randomToken(length = 8) {
  const bytes = new Uint8Array(length)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  let out = ''
  for (let i = 0; i < length; i++) out += ALPHABET[bytes[i] % ALPHABET.length]
  return out
}

/**
 * Buat link share unik untuk pemain. Setiap pemanggilan selalu menghasilkan kode & URL baru yang berbeda.
 */
export function createShareUrl(playerId) {
  const code = `${encodeUuid(playerId)}-${randomToken(8)}`
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return { code, url: `${origin}/share/${code}` }
}

/** Ekstrak UUID pemain dari parameter `:shareCode` pada route `/share/:shareCode`. */
export function parseShareCode(shareCode) {
  if (typeof shareCode !== 'string') return null
  const [encodedId, nonce] = shareCode.split('-')
  if (!encodedId || !nonce) return null
  const playerId = decodeUuid(encodedId)
  return playerId ? { playerId, nonce } : null
}
