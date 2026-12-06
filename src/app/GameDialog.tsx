import { useEffect, useRef } from 'react'
import {
  DavidGame,
  NoahGame,
  RoofGame,
  BabelGame,
  EutychusGame,
  type GameResult,
} from '../widgets'
import { games, type GameId } from '../content/journey'
const widgets = {
  david: DavidGame,
  noah: NoahGame,
  roof: RoofGame,
  babel: BabelGame,
  eutychus: EutychusGame,
}
export function GameDialog({
  game,
  onClose,
  onResult,
}: {
  game: GameId
  onClose: () => void
  onResult: (result: GameResult) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    const trigger =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    node.showModal()
    return () => {
      node.close()
      document.body.style.overflow = previous
      trigger?.focus({ preventScroll: true })
    }
  }, [])
  const Widget = widgets[game]
  return (
    <dialog
      ref={dialog}
      className="game-dialog"
      aria-label={games[game].title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <div className="dialog-inner">
        <Widget onClose={onClose} onResult={onResult} />
      </div>
    </dialog>
  )
}
