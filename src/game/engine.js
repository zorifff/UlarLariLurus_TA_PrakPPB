// Logika game murni (tanpa DOM). Setiap fungsi menerima state lama dan mengembalikan state baru.
import {
  GRID_SIZE,
  INITIAL_LENGTH,
  SPEEDS,
  TICK_STEP,
  MIN_TICK,
  DIRECTIONS,
  OPPOSITE,
  MAX_QUEUED_TURNS,
  FALLBACK_FOODS,
} from './constants.js'

const samePos = (a, b) => a && b && a.x === b.x && a.y === b.y

/** Petak kosong acak (bukan badan ular / makanan lain), atau null kalau arena penuh. */
function randomFreeCell(gridSize, occupied, rng) {
  const taken = new Set(occupied.filter(Boolean).map((p) => p.y * gridSize + p.x))
  const free = []
  for (let i = 0; i < gridSize * gridSize; i++) if (!taken.has(i)) free.push(i)
  if (!free.length) return null
  const index = free[Math.floor(rng() * free.length)]
  return { x: index % gridSize, y: Math.floor(index / gridSize) }
}

/** Kocok satu makanan bonus berdasarkan spawn_chance (kumulatif). */
function rollBonus(bonusFoods, rng) {
  let r = rng()
  for (const food of bonusFoods) {
    if (r < food.spawn_chance) return food
    r -= food.spawn_chance
  }
  return null
}

/**
 * Buat game baru (status 'ready'; mulai dengan `start`).
 * @param {{ gridSize?: number, foods?: object[], speed?: 'santai'|'normal'|'cepat', rng?: () => number }} options
 */
export function createGame({ gridSize = GRID_SIZE, foods = FALLBACK_FOODS, speed = 'normal', rng = Math.random } = {}) {
  const mainFood = foods.find((f) => f.id === 'apple') ?? foods.find((f) => !f.is_bonus) ?? FALLBACK_FOODS[0]
  const bonusFoods = foods.filter((f) => f.is_bonus && f.spawn_chance > 0)

  // Kiri tengah, kepala di depan (indeks 0), menghadap kanan
  const row = Math.floor(gridSize / 2)
  const snake = Array.from({ length: INITIAL_LENGTH }, (_, i) => ({ x: INITIAL_LENGTH - i, y: row }))

  // Apel pertama tidak muncul di baris yang sama tepat di depan kepala (biar tidak terlalu gampang)
  let food = null
  for (let tries = 0; tries < 20; tries++) {
    food = randomFreeCell(gridSize, snake, rng)
    if (food && food.y !== row) break
  }

  return {
    gridSize,
    snake,
    prevSnake: snake,
    prevState: null,
    redirected: false,
    direction: 'right',
    queue: [],
    mainFood,
    bonusFoods,
    food: food && { ...food, foodId: mainFood.id },
    bonus: null, // { x, y, foodId, ticksLeft, lifetime }
    justAte: null, // { x, y, foodId } makanan yang baru dimakan di tick ini (untuk animasi makan mulus)
    shield: false, // buff perisai dari buah jeruk: 1x kesempatan hidup saat menabrak
    score: 0,
    foodEaten: 0,
    eaten: {}, // { [foodId]: quantity }
    tickMs: SPEEDS[speed] ?? SPEEDS.normal,
    tickCount: 0,
    status: 'ready', // ready | running | paused | over
    deathCause: null, // wall | self
    events: [], // event tick terakhir: 'eat' | 'bonus' | 'die'
  }
}

export const start = (state) => (state.status === 'ready' ? { ...state, status: 'running' } : state)
export const pause = (state) => (state.status === 'running' ? { ...state, status: 'paused' } : state)
export const resume = (state) => (state.status === 'paused' ? { ...state, status: 'running' } : state)

/**
 * Antrekan belokan. Belokan 180° atau arah yang sama diabaikan; maksimal 2 belokan per tick.
 */
export function turn(state, direction) {
  if (!DIRECTIONS[direction] || state.status === 'over') return state
  const last = state.queue.length ? state.queue[state.queue.length - 1] : state.direction
  if (direction === last || direction === OPPOSITE[last] || state.queue.length >= MAX_QUEUED_TURNS) {
    return state
  }
  return { ...state, queue: [...state.queue, direction] }
}

function eatFood(state, food) {
  return {
    score: state.score + food.points,
    foodEaten: state.foodEaten + 1,
    eaten: { ...state.eaten, [food.id]: (state.eaten[food.id] ?? 0) + 1 },
    tickMs: Math.max(MIN_TICK, state.tickMs - TICK_STEP),
  }
}

/**
 * Pilih arah belok darurat saat perisai menahan tabrakan tembok:
 * utamakan arah tegak lurus yang berada di dalam arena, tidak menabrak badan, dan punya ruang paling lega.
 */
function pickShieldWallDirection(gridSize, snake, currentDir) {
  const head = snake[0]
  const bodySet = new Set(snake.slice(0, -1).map((p) => `${p.x},${p.y}`))
  const candidates = Object.entries(DIRECTIONS).filter(
    ([dir]) => dir !== currentDir && dir !== OPPOSITE[currentDir],
  )

  let bestDir = null
  let bestScore = -1

  for (const [dir, d] of candidates) {
    const nx = head.x + d.x
    const ny = head.y + d.y
    if (nx < 0 || ny < 0 || nx >= gridSize || ny >= gridSize) continue
    // Hitung jarak bebas ke tembok di arah tersebut + bonus besar kalau tidak mengenai badan
    const distToWall =
      d.x === 1 ? gridSize - 1 - head.x : d.x === -1 ? head.x : d.y === 1 ? gridSize - 1 - head.y : head.y
    const freeOfBody = !bodySet.has(`${nx},${ny}`) ? 100 : 0
    const score = freeOfBody + distToWall
    if (score > bestScore) {
      bestScore = score
      bestDir = dir
    }
  }
  return bestDir
}

/** Maju satu langkah. */
export function tick(state, rng = Math.random) {
  if (state.status !== 'running') return state

  let { queue, direction } = state
  if (queue.length) {
    direction = queue[0]
    queue = queue.slice(1)
  }

  const { gridSize, snake } = state
  let delta = DIRECTIONS[direction]
  let head = { x: snake[0].x + delta.x, y: snake[0].y + delta.y }
  let shield = Boolean(state.shield)
  let shieldUsed = false
  const snapshot = { ...state, prevState: null }

  // Tembok: kalau punya shield, belokkan otomatis menyusuri tembok dan pecahkan shield
  if (head.x < 0 || head.y < 0 || head.x >= gridSize || head.y >= gridSize) {
    if (!shield) {
      return {
        ...state,
        prevSnake: snake,
        prevState: snapshot,
        redirected: false,
        direction,
        queue,
        justAte: null,
        tickCount: state.tickCount + 1,
        status: 'over',
        deathCause: 'wall',
        events: ['die'],
      }
    }
    const safeDir = pickShieldWallDirection(gridSize, snake, direction)
    if (safeDir) {
      direction = safeDir
      delta = DIRECTIONS[direction]
      head = { x: snake[0].x + delta.x, y: snake[0].y + delta.y }
    } else {
      head = { ...snake[0] }
    }
    queue = []
    shield = false
    shieldUsed = true
  }

  const eatsMain = samePos(head, state.food)
  const eatsBonus = samePos(head, state.bonus)
  const grows = eatsMain || eatsBonus

  // Badan sendiri (ekor ikut bergeser kalau tidak sedang tumbuh)
  const body = grows ? snake : snake.slice(0, -1)
  if (!shieldUsed && body.some((part) => samePos(part, head))) {
    if (!shield) {
      return {
        ...state,
        prevSnake: snake,
        prevState: snapshot,
        redirected: false,
        direction,
        queue,
        justAte: null,
        tickCount: state.tickCount + 1,
        status: 'over',
        deathCause: 'self',
        events: ['die'],
      }
    }
    // Punya shield: tembus badan sendiri dan pecahkan shield
    shield = false
    shieldUsed = true
  }

  const base = {
    ...state,
    prevSnake: snake,
    prevState: snapshot,
    redirected: false,
    direction,
    queue,
    shield,
    justAte: null,
    tickCount: state.tickCount + 1,
    events: shieldUsed ? ['shield'] : [],
  }

  let next = { ...base, snake: [head, ...body] }

  // Umur bonus berkurang; hilang kalau habis
  if (next.bonus && !eatsBonus) {
    const ticksLeft = next.bonus.ticksLeft - 1
    next.bonus = ticksLeft > 0 ? { ...next.bonus, ticksLeft } : null
  }

  if (eatsBonus) {
    const food = state.bonusFoods.find((f) => f.id === state.bonus.foodId)
    const grantsShield = state.bonus.foodId === 'orange'
    next = {
      ...next,
      ...eatFood(next, food),
      shield: next.shield || grantsShield,
      bonus: null,
      justAte: { x: head.x, y: head.y, foodId: state.bonus.foodId },
      events: [...next.events, 'bonus'],
    }
  }

  if (eatsMain) {
    next = {
      ...next,
      ...eatFood(next, state.mainFood),
      justAte: { x: head.x, y: head.y, foodId: state.mainFood.id },
      events: [...next.events, 'eat'],
    }
    const cell = randomFreeCell(gridSize, [...next.snake, next.bonus], rng)
    next.food = cell && { ...cell, foodId: state.mainFood.id }
  }

  // Setelah makan: kocok satu bonus kalau belum ada bonus di arena
  if (grows && !next.bonus && state.bonusFoods.length) {
    const bonusFood = rollBonus(state.bonusFoods, rng)
    if (bonusFood) {
      const cell = randomFreeCell(gridSize, [...next.snake, next.food], rng)
      if (cell) {
        const lifetime = bonusFood.lifetime_ticks ?? Infinity
        next.bonus = { ...cell, foodId: bonusFood.id, ticksLeft: lifetime, lifetime }
      }
    }
  }

  return next
}

/**
 * Belokkan ular secara instan berdasarkan posisi sub-tick saat ini (`progress` 0..1):
 * - Paruh awal langkah (`progress < 0.5`): alihkan langkah tick saat ini dari petak asal (`prevState`) ke arah baru.
 * - Paruh akhir langkah (`progress >= 0.5`): selesaikan langkah ke petak depan lalu langsung mulai belok.
 * - Input beruntun berikutnya (zig-zag cepat): masuk ke `queue` supaya tidak membatalkan belokan pertama.
 */
export function steerImmediate(state, direction, progress = 0, rng = Math.random) {
  if (!DIRECTIONS[direction] || state.status !== 'running') {
    return { state: turn(state, direction), mode: 'none' }
  }

  if (state.queue.length === 0 && direction !== state.direction && direction !== OPPOSITE[state.direction]) {
    if (progress < 0.5 && state.prevState && !state.redirected && !state.justAte) {
      const prevDir = state.prevState.direction
      if (direction !== prevDir && direction !== OPPOSITE[prevDir]) {
        const redirected = tick({ ...state.prevState, queue: [direction] }, rng)
        return { state: { ...redirected, redirected: true }, mode: 'redirect' }
      }
    }

    if (progress >= 0.5) {
      const stepped = tick({ ...state, queue: [direction] }, rng)
      return { state: { ...stepped, redirected: true }, mode: 'advance' }
    }
  }

  return { state: turn(state, direction), mode: 'queue' }
}
