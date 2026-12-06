export const wakeGoal = 3
export const mistakeLimit = 2

export type Watch = {
  phase: 'ready' | 'awake' | 'asleep'
  wakes: number
  mistakes: number
  hint: string
}
export const initialWatch: Watch = {
  phase: 'ready',
  wakes: 0,
  mistakes: 0,
  hint: 'В Троаде уже полночь. Павел всё ещё говорит.',
}
export type WatchAction =
  'start' | 'doze' | 'call' | 'timeout' | 'pause' | 'retry'

export function outcome(watch: Watch) {
  if (watch.wakes >= wakeGoal) return 'won'
  if (watch.mistakes >= mistakeLimit) return 'lost'
  return null
}

export function updateWatch(state: Watch, action: WatchAction): Watch {
  if (action === 'retry') return initialWatch
  if (outcome(state)) return state
  switch (action) {
    case 'start':
      return state.phase === 'ready'
        ? { ...state, phase: 'awake', hint: 'Евтих слушает. Подожди…' }
        : state
    case 'doze':
      return state.phase === 'awake'
        ? { ...state, phase: 'asleep', hint: 'Глаза закрылись. Пора будить!' }
        : state
    case 'pause':
      return {
        ...state,
        phase: 'ready',
        hint: 'Продолжим, когда будешь готов.',
      }
    case 'call':
      if (state.phase === 'ready') return state
      return state.phase === 'asleep'
        ? {
            ...state,
            phase: 'ready',
            wakes: state.wakes + 1,
            hint: '«Спасибо, я уже проснулся!»',
          }
        : {
            ...state,
            phase: 'ready',
            mistakes: state.mistakes + 1,
            hint: 'Рано! «Я вообще-то слушал!»',
          }
    case 'timeout':
      return state.phase === 'asleep'
        ? {
            ...state,
            phase: 'ready',
            mistakes: state.mistakes + 1,
            hint: 'Евтих успел заснуть. Попробуй позвать его чуть раньше.',
          }
        : state
  }
}
