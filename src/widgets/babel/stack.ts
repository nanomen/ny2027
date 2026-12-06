export type Tier = { left: number; width: number }
export const foundation: Tier = { left: 28, width: 44 }
export const floorGoal = 6

// Positions are percentages of the playfield, so rotation preserves the stack.
export function placeTier(top: Tier, left: number): Tier | null {
  const start = Math.max(left, top.left)
  const end = Math.min(left + top.width, top.left + top.width)
  if (end <= start) return null
  if (Math.abs(left - top.left) <= Math.min(1.5, top.width / 4)) return { ...top }
  return { left: start, width: end - start }
}
