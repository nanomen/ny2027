export const lanes = [
  'upper-left',
  'upper-right',
  'lower-left',
  'lower-right',
] as const
export type Lane = (typeof lanes)[number]
export const catchGoal = 8
export const missLimit = 3
export type Fall = { lane: Lane; start: number; land: number }
export type CatchRound = {
  falls: Fall[]
  next: number
  caught: number
  missed: number
  result: 'won' | 'lost' | null
  lastCaught: boolean
}

export function catchTempo(completedFalls: number) {
  return 1 + completedFalls * 0.22
}

export function newRound(random = Math.random): CatchRound {
  const falls: Fall[] = []
  let choices: Lane[] = []
  // These times are on the game clock, which speeds up at each landing.
  let land = 1850
  for (let i = 0; i < catchGoal + missLimit - 1; i++) {
    if (!choices.length) choices = [...lanes]
    const eligible = choices.filter((lane) => lane !== falls.at(-1)?.lane)
    const lane = eligible[Math.floor(random() * eligible.length)]
    choices.splice(choices.indexOf(lane), 1)
    falls.push({ lane, start: land - 1650, land })
    land += 1380
  }
  return {
    falls,
    next: 0,
    caught: 0,
    missed: 0,
    result: null,
    lastCaught: false,
  }
}

export function settle(
  round: CatchRound,
  time: number,
  lane: Lane,
): CatchRound {
  let state = round
  while (!state.result && time >= state.falls[state.next].land) {
    const lastCaught = state.falls[state.next].lane === lane
    const caught = state.caught + Number(lastCaught)
    const missed = state.missed + Number(!lastCaught)
    const result =
      caught >= catchGoal ? 'won' : missed >= missLimit ? 'lost' : null
    state = {
      ...state,
      next: state.next + 1,
      caught,
      missed,
      lastCaught,
      result,
    }
  }
  return state
}
