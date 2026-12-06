export const court = {
  width: 320,
  height: 258,
  ceiling: 28,
  paddleY: 235,
  radius: 4.5,
  brickWidth: 40,
  brickHeight: 15,
}
const layouts = [
  ['..#@#..', '###+###'],
  ['#+...+#', '.##@##.', '#@###+#'],
  ['+.@+@.+', '.+###+.', '#@+#+@#', '.#.#.#.'],
] as const
export const gateNames = [
  'Внешняя стена',
  'Сторожевые башни',
  'Царские ворота',
] as const
export type Brick = {
  id: number
  x: number
  y: number
  hp: number
  kind: string
}
type Point = { x: number; y: number }
type Ball = Point & { vx: number; vy: number }
export type Arcade = {
  phase: 'serve' | 'rally' | 'clear' | 'over'
  gate: number
  lives: number
  score: number
  chain: number
  broken: number
  paddle: number
  ball: Ball
  bricks: Brick[]
  drops: Point[]
  charge: number
  cooldown: number
  wideTime: number
  hits: number
  impact: (Point & { life: number; burst: boolean }) | null
}
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n))
const serveY = court.paddleY - court.radius - 1
export function paddleWidth(s: Arcade) {
  return 68 - s.gate * 7 + (s.wideTime > 0 ? 34 : 0)
}
function makeBricks(gate: number): Brick[] {
  return layouts[gate].flatMap((line, row) =>
    Array.from(line, (kind, col) => ({
      id: row * 7 + col,
      x: 8 + 44 * col,
      y: 40 + 20 * row,
      hp: kind === '+' ? 2 : 1,
      kind,
    })).filter((b) => b.kind !== '.'),
  )
}
export function newArcade(): Arcade {
  return {
    phase: 'serve',
    gate: 0,
    lives: 3,
    score: 0,
    chain: 0,
    broken: 0,
    paddle: 160,
    ball: { x: 160, y: serveY, vx: 0, vy: 0 },
    bricks: makeBricks(0),
    drops: [],
    charge: 0,
    cooldown: 0,
    wideTime: 0,
    hits: 0,
    impact: null,
  }
}
function speed(s: Arcade) {
  return Math.min(312, 168 + 29 * s.gate + s.hits * 3)
}
export function serve(s: Arcade): Arcade {
  if (s.phase !== 'serve') return s
  const direction = s.paddle <= court.width / 2 ? 1 : -1
  return {
    ...s,
    phase: 'rally',
    ball: {
      x: s.paddle,
      y: serveY,
      vx: direction * speed(s) * 0.38,
      vy: -speed(s) * Math.sqrt(1 - 0.38 ** 2),
    },
  }
}
function dock(s: Arcade) {
  s.phase = 'serve'
  s.chain = 0
  s.drops = []
  s.wideTime = 0
  s.impact = null
  s.ball = { x: s.paddle, y: serveY, vx: 0, vy: 0 }
}
function strike(s: Arcade, brick: Brick) {
  const burst = s.charge >= 1
  s.impact = { x: brick.x + 20, y: brick.y + 7.5, life: 1, burst }
  if (burst) {
    s.charge = 0
    s.cooldown = 1.75
  }
  s.hits++
  // The charged note reaches one neighbouring course in each direction.
  for (const target of s.bricks) {
    if (!target.hp) continue
    if (
      target !== brick &&
      !(
        burst &&
        Math.abs(target.x - brick.x) <= 44 &&
        Math.abs(target.y - brick.y) <= 20
      )
    )
      continue
    target.hp = Math.max(0, target.hp - (burst && target === brick ? 2 : 1))
    if (target.hp) continue
    s.broken++
    s.chain++
    s.score += 100 * Math.min(s.chain, 5)
    if (target.kind === '@') s.drops.push({ x: target.x + 20, y: target.y + 8 })
  }
}
function moveBall(s: Arcade, dt: number) {
  const b = s.ball,
    r = court.radius,
    oldX = b.x,
    oldY = b.y
  b.x += b.vx * dt
  b.y += b.vy * dt
  if (b.x < r || b.x > court.width - r) {
    b.x = clamp(b.x, r, court.width - r)
    b.vx = b.x === r ? Math.abs(b.vx) : -Math.abs(b.vx)
  }
  if (b.y < court.ceiling + r) {
    b.y = court.ceiling + r
    b.vy = Math.abs(b.vy)
  }
  const half = paddleWidth(s) / 2
  if (
    b.vy > 0 &&
    oldY + r <= court.paddleY &&
    b.y + r >= court.paddleY &&
    Math.abs(b.x - s.paddle) <= half + r
  ) {
    const offset = clamp((b.x - s.paddle) / half, -1, 1)
    const angle = offset * 1.12
    b.vx = speed(s) * Math.sin(angle)
    b.vy = -speed(s) * Math.cos(angle)
    b.y = serveY
    s.chain = 0
  }
  if (b.y - r >= court.height) {
    s.lives--
    dock(s)
    if (s.lives === 0) s.phase = 'over'
    return
  }
  for (const brick of s.bricks) {
    if (!brick.hp) continue
    const left = brick.x - r,
      right = brick.x + court.brickWidth + r,
      top = brick.y - r,
      bottom = brick.y + court.brickHeight + r
    if (b.x <= left || b.x >= right || b.y <= top || b.y >= bottom) continue
    if (oldY <= top && b.vy > 0) {
      b.y = top
      b.vy = -b.vy
    } else if (oldY >= bottom && b.vy < 0) {
      b.y = bottom
      b.vy = -b.vy
    } else if (oldX <= left && b.vx > 0) {
      b.x = left
      b.vx = -b.vx
    } else if (oldX >= right && b.vx < 0) {
      b.x = right
      b.vx = -b.vx
    } else continue
    strike(s, brick)
    const factor = speed(s) / Math.hypot(b.vx, b.vy)
    b.vx *= factor
    b.vy *= factor
    if (s.bricks.every((tile) => !tile.hp)) {
      if (s.gate + 1 === layouts.length) s.phase = 'clear'
      else {
        s.gate++
        s.bricks = makeBricks(s.gate)
        s.hits = 0
        dock(s)
      }
    }
    break
  }
}
export function advance(
  s: Arcade,
  seconds: number,
  target: number,
  horn: number,
): Arcade {
  if (s.phase === 'over' || s.phase === 'clear') return s
  if (s.phase === 'serve') {
    const half = paddleWidth(s) / 2
    const paddle = clamp(target, half, court.width - half)
    return s.paddle === paddle
      ? s
      : { ...s, paddle, ball: { ...s.ball, x: paddle } }
  }
  const next: Arcade = {
    ...s,
    ball: { ...s.ball },
    bricks: s.bricks.map((b) => ({ ...b })),
    drops: s.drops.map((d) => ({ ...d })),
    impact: s.impact && { ...s.impact },
  }
  // Small simulation steps keep even a fast ball from slipping through a narrow brick.
  const steps = Math.max(1, Math.ceil(seconds * 180)),
    dt = seconds / steps
  for (let i = 0; i < steps; i++) {
    const half = paddleWidth(next) / 2
    next.paddle = clamp(target, half, court.width - half)
    next.cooldown = Math.max(0, next.cooldown - dt)
    if (!next.cooldown)
      next.charge = Math.min(1, next.charge + (dt * clamp(horn, 0, 1)) / 0.85)
    next.wideTime = Math.max(0, next.wideTime - dt)
    if (next.impact) {
      next.impact.life -= dt * 3
      if (next.impact.life <= 0) next.impact = null
    }
    next.drops = next.drops.filter((d) => {
      d.y += dt * 84
      if (
        d.y >= court.paddleY - 4 &&
        d.y <= court.paddleY + 6 &&
        Math.abs(d.x - next.paddle) <= half + 5
      ) {
        next.wideTime = 8
        return false
      }
      return d.y < court.height
    })
    moveBall(next, dt)
    if (next.phase !== 'rally') break
  }
  return next
}
