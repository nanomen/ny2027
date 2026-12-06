export const rows = 4
export const tileGoal = rows * 3
export const capacity = 3
export const shiftSeconds = 24
export const laneNames = ['Слева', 'В центре', 'Справа'] as const
type Phase = 'ready' | 'working' | 'paused' | 'lowering' | 'won' | 'lost'
type Shift = {
  phase: Phase
  remaining: number[]
  chutes: number[]
  deadline: number
  hint: string
  lastLift: { lane: number; row: number; chute: number } | null
  lastLane: number | null
}
export const initialShift: Shift = {
  phase: 'ready',
  remaining: [rows, rows, rows],
  chutes: [0, 0, 0],
  deadline: shiftSeconds,
  hint: 'Свайпом можно перекинуть плитку в другой лоток.',
  lastLane: null,
  lastLift: null,
}
export type ShiftAction =
  | { type: 'start' | 'pause' | 'landed' | 'retry' }
  | { type: 'timeout'; elapsed: number }
  | { type: 'lift'; lane: number; row: number; chute: number }
  | { type: 'send'; lane: number; elapsed: number }

export const sum = (counts: number[]) => counts.reduce((a, b) => a + b, 0)
export const delivered = (shift: Shift) =>
  tileGoal - sum(shift.remaining) - sum(shift.chutes)
// Lane centers are 0, 1, 2. This same position drives drawing and delivery.
export const cartPosition = (seconds: number) =>
  1 - Math.cos((seconds * Math.PI) / 2.35)
export const cartInLane = (lane: number, time: number) =>
  Math.abs(cartPosition(time) - lane) <= 0.36

function addAt(counts: number[], index: number, delta: number) {
  return counts.map((count, i) => (i === index ? count + delta : count))
}
export function updateShift(s: Shift, a: ShiftAction): Shift {
  switch (a.type) {
    case 'retry':
      return initialShift
    case 'start':
      return s.phase === 'ready' || s.phase === 'paused'
        ? { ...s, phase: 'working', hint: 'Снимай плитки со стрелкой.' }
        : s
    case 'pause':
      return s.phase === 'working' ? { ...s, phase: 'paused' } : s
    case 'timeout':
      return s.phase === 'working' && a.elapsed >= s.deadline
        ? { ...s, phase: 'lost' }
        : s
    case 'landed':
      return s.phase === 'lowering' ? { ...s, phase: 'won' } : s
    case 'lift': {
      if (
        s.phase !== 'working' ||
        a.row < 0 ||
        a.row !== s.remaining[a.lane] - 1 ||
        laneNames[a.chute] === undefined
      )
        return s
      if (sum(s.chutes) >= capacity)
        return { ...s, hint: 'Руки заняты! Передай стопку в тачку.' }
      return {
        ...s,
        remaining: addAt(s.remaining, a.lane, -1),
        lastLift: { lane: a.lane, row: a.row, chute: a.chute },
        chutes: addAt(s.chutes, a.chute, 1),
        hint: `${laneNames[a.chute]} в лотке: ${s.chutes[a.chute] + 1}. Лови тачку!`,
      }
    }
    case 'send': {
      if (s.phase !== 'working' || !s.chutes[a.lane]) return s
      if (a.elapsed >= s.deadline) return { ...s, phase: 'lost' }
      if (!cartInLane(a.lane, a.elapsed)) {
        const deadline = s.deadline - 3
        return {
          ...s,
          deadline,
          phase: a.elapsed >= deadline ? 'lost' : 'working',
          hint: 'Мимо тачки: −3 с. Стопка осталась в лотке.',
        }
      }
      const count = s.chutes[a.lane]
      const chutes = addAt(s.chutes, a.lane, -count)
      const complete = sum(s.remaining) + sum(chutes) === 0
      return {
        ...s,
        chutes,
        deadline: s.deadline + count - 1,
        lastLane: a.lane,
        phase: complete ? 'lowering' : 'working',
        hint: complete
          ? 'Проём готов. Осторожно опускаем носилки…'
          : count > 1
            ? `Сразу ${count}! +${count - 1} с.`
            : 'Принято! Следующая плитка.',
      }
    }
  }
}
