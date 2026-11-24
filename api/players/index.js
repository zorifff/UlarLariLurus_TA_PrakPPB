// GET  /api/players?username={name} — cek username sudah dipakai atau belum.
// POST /api/players  body { id, username } — daftarkan pemain baru (dibatasi 1 perangkat = 1 akun).
import { getSql } from '../_lib/db.js'
import { handle, json, readJson, HttpError } from '../_lib/http.js'
import { requireUuid, requireUsername } from '../_lib/validate.js'
import { resolveDevice } from '../_lib/device.js'

function jsonWithDeviceCookie(data, status, cookieHeader) {
  return Response.json(data, {
    status,
    headers: {
      'cache-control': 'no-cache',
      'set-cookie': cookieHeader,
    },
  })
}

export const GET = handle(async (request) => {
  const username = requireUsername(new URL(request.url).searchParams.get('username') ?? '')
  const sql = getSql()
  const rows = await sql`select id from players where lower(username) = lower(${username}) limit 1`
  return json({ username, available: rows.length === 0 })
})

export const POST = handle(async (request) => {
  const body = await readJson(request)
  const id = requireUuid(body?.id, 'id')
  const username = requireUsername(body?.username)
  const device = resolveDevice(request)

  if (!device.hasValidDeviceSignal) {
    throw new HttpError(400, 'DEVICE_REQUIRED', 'Identitas perangkat tidak valid.')
  }

  const sql = getSql()

  // 1. Cek apakah perangkat ini sudah punya akun aktif di database (1 device = 1 akun)
  const [byDevice] = await sql`
    select * from players where device_hash = ${device.deviceHash} or id = ${id} limit 1
  `
  if (byDevice) {
    // Kalau user memasukkan username miliknya sendiri di perangkat yang sama, pulihkan akunnya
    if (byDevice.id === id || byDevice.username.toLowerCase() === username.toLowerCase()) {
      return jsonWithDeviceCookie(byDevice, 200, device.cookieHeader)
    }
    throw new HttpError(
      403,
      'DEVICE_LIMIT',
      `Perangkat ini sudah terdaftar dengan username "${byDevice.username}". Satu perangkat hanya bisa memiliki 1 akun.`,
    )
  }

  // 2. Cegah bot/script yang memalsukan X-Device-Id dari IP yang sama
  const [ipStats] = await sql`
    select count(*) filter (where created_at >= now() - interval '60 seconds')::int as recent_count,
           count(*)::int as total_ip_count
      from players
     where ip_hash = ${device.ipHash}
  `
  if (ipStats.recent_count >= 1 || ipStats.total_ip_count >= 1) {
    const [byIp] = await sql`select * from players where ip_hash = ${device.ipHash} order by created_at desc limit 1`
    if (byIp && byIp.username.toLowerCase() === username.toLowerCase()) {
      return jsonWithDeviceCookie(byIp, 200, device.cookieHeader)
    }
    throw new HttpError(
      403,
      'DEVICE_LIMIT',
      byIp
        ? `Perangkat ini sudah terdaftar dengan username "${byIp.username}". Satu perangkat hanya bisa memiliki 1 akun.`
        : 'Satu perangkat hanya bisa memiliki 1 akun.',
    )
  }

  try {
    const [created] = await sql`
      insert into players (id, username, device_hash, ip_hash)
      values (${id}, ${username}, ${device.deviceHash}, ${device.ipHash})
      returning *
    `
    return jsonWithDeviceCookie(created, 201, device.cookieHeader)
  } catch (err) {
    if (err?.code === '23505') {
      if (String(err?.constraint).includes('device')) {
        throw new HttpError(403, 'DEVICE_LIMIT', 'Satu perangkat hanya bisa memiliki 1 akun.')
      }
      throw new HttpError(409, 'USERNAME_TAKEN', 'Username sudah dipakai pemain lain.')
    }
    throw err
  }
})
