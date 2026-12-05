export type GameResult = 'won' | 'lost'
export interface GameWidgetProps {
  onResult: (result: GameResult) => void
  onClose?: () => void
}
