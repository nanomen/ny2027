export type Axis = 'x' | 'z'
export type Tier = { x: number; z: number; width: number; depth: number }
export const foundation: Tier = { x: 29, z: 29, width: 42, depth: 42 }
export const floorGoal = 8
export const axisFor = (floor: number): Axis =>
  floor < 3 || floor % 2 === 0 ? 'x' : 'z'

// Drift is fixed for the entire delivery. Both the flag and the landing shadow use this value.
export function windFor(floor: number) {
  if (floor < 5) return 0
  return (floor % 4 < 2 ? 1 : -1) * Math.min(8, 3 + (floor - 5) * 0.8)
}

export function dropTier(
  top: Tier,
  axis: Axis,
  landing: number,
  streak: number,
) {
  const size = axis === 'x' ? 'width' : 'depth'
  const start = Math.max(landing, top[axis])
  const end = Math.min(landing + top[size], top[axis] + top[size])
  if (end <= start) return null
  const perfect = Math.abs(landing - top[axis]) <= Math.min(2.5, top[size] / 4)
  const nextStreak = perfect ? streak + 1 : 0
  const tier = perfect
    ? { ...top }
    : { ...top, [axis]: start, [size]: end - start }
  let recovered = false
  if (nextStreak === 2) {
    const weakest = tier.width <= tier.depth ? 'width' : 'depth'
    const origin = weakest === 'width' ? 'x' : 'z'
    const extra = Math.min(6, foundation[weakest] - tier[weakest])
    tier[weakest] += extra
    tier[origin] = Math.max(
      foundation[origin],
      Math.min(
        tier[origin] - extra / 2,
        foundation[origin] + foundation[weakest] - tier[weakest],
      ),
    )
    recovered = extra > 0
  }
  return { tier, perfect, recovered, streak: nextStreak % 2 }
}
