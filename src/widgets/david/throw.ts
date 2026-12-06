// All coordinates belong to the illustrated game board.
export const valley = {
  width: 400,
  height: 225,
  ground: 207,
  hand: { x: 79, y: 127 },
  forehead: { x: 194, y: 49, radius: 10 },
}
export const settings = {
  power: { min: 0, max: 100, initial: 80 },
  angle: { min: 18, max: 57, initial: 45 },
} as const
export const recommendedPower = { min: 75, max: 90 }
export type Step = keyof typeof settings
type Outcome = 'hit' | 'short' | 'high' | 'low'
export type Shot = { span: number; rise: number; end: number; outcome: Outcome }
export function pointAt(shot: Pick<Shot, 'span' | 'rise'>, t: number) {
  const { hand, ground } = valley
  return {
    x: hand.x + shot.span * t,
    y: hand.y + (ground - hand.y) * t * t - shot.rise * t * (1 - t),
  }
}
function curve(power: number, angle: number) {
  const span = 362 * (power / 100) ** 0.62
  // Map the arc dial to a height on the illustrated board.
  const tilt =
    (angle - settings.angle.min) / (settings.angle.max - settings.angle.min)
  return { span, rise: span * (0.7 + 0.8 * tilt) }
}
export function planShot(power: number, angle: number): Shot {
  const arc = curve(power, angle)
  const { hand, forehead, width } = valley
  if (arc.span === 0) return { ...arc, end: 1, outcome: 'short' }
  const end = Math.min(1, (width - hand.x) / arc.span)
  for (let i = 0; i <= 240; i++) {
    const t = (end * i) / 240
    const point = pointAt(arc, t)
    if (
      Math.hypot(point.x - forehead.x, point.y - forehead.y) <= forehead.radius
    )
      return { ...arc, end: t, outcome: 'hit' }
  }
  const atTarget = (forehead.x - hand.x) / arc.span
  const outcome =
    atTarget > 1
      ? 'short'
      : pointAt(arc, atTarget).y < forehead.y
        ? 'high'
        : 'low'
  return { ...arc, end, outcome }
}
export function arcPath(arc: Pick<Shot, 'span' | 'rise'>, end: number) {
  const { hand } = valley,
    tip = pointAt(arc, end)
  return `M ${hand.x} ${hand.y} Q ${hand.x + (arc.span * end) / 2} ${hand.y - (arc.rise * end) / 2} ${tip.x} ${tip.y}`
}
export function winningAngles(power: number) {
  let band: { min: number; max: number } | null = null
  for (
    let angle: number = settings.angle.min;
    angle <= settings.angle.max;
    angle++
  ) {
    if (planShot(power, angle).outcome !== 'hit') continue
    if (band) band.max = angle
    else band = { min: angle, max: angle }
  }
  return band
}

export type Round = {
  phase: Step | 'flight' | 'won' | 'lost'
  power: number
  angle: number
  stones: number
  manual: boolean
  shot: Shot | null
}
export const initialRound: Round = {
  phase: 'power',
  power: settings.power.initial,
  angle: settings.angle.initial,
  stones: 5,
  manual: false,
  shot: null,
}
type Action =
  | { type: 'move'; step: Step; value: number; manual?: boolean }
  | { type: 'choose'; step: Step; value: number }
  | { type: 'land' }
  | { type: 'retry' }
  | { type: 'reselectPower' }
export function play(state: Round, action: Action): Round {
  if (action.type === 'retry') return initialRound
  if (action.type === 'reselectPower') {
    return state.phase === 'angle'
      ? { ...state, phase: 'power', manual: false }
      : state
  }
  if (action.type === 'land') {
    if (state.phase !== 'flight') return state
    const phase =
      state.shot?.outcome === 'hit'
        ? 'won'
        : state.stones === 0
          ? 'lost'
          : 'power'
    return { ...state, phase, manual: false }
  }
  if (action.step !== state.phase) return state
  const { min, max } = settings[action.step]
  const value = Math.max(min, Math.min(max, Math.round(action.value)))
  if (action.type === 'move') {
    if (state.manual && !action.manual) return state
    if (value === state[action.step] && state.manual === !!action.manual)
      return state
    return { ...state, [action.step]: value, manual: !!action.manual }
  }
  if (action.step === 'power')
    return { ...state, power: value, phase: 'angle', manual: false }
  return {
    ...state,
    angle: value,
    phase: 'flight',
    stones: state.stones - 1,
    shot: planShot(state.power, value),
  }
}
