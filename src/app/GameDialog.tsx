import { useEffect, useRef, useState } from 'react'
import {
  DavidGame,
  NoahGame,
  RoofGame,
  BabelGame,
  EutychusGame,
  JerichoGame,
  type GameResult,
  type GameWidgetProps,
} from '../widgets'
import { games, type GameId } from '../content/journey'
import { towerBestKey } from './useJourney'
function readBest() {
  try {
    const value = Number(localStorage.getItem(towerBestKey))
    return Number.isSafeInteger(value) && value > 0 ? value : 0
  } catch {
    return 0
  }
}
function PortalBabel(props: GameWidgetProps) {
  const [initialBest] = useState(readBest)
  return (
    <BabelGame
      {...props}
      initialBest={initialBest}
      onBestChange={(height) => {
        try {
          localStorage.setItem(
            towerBestKey,
            String(Math.max(height, readBest())),
          )
        } catch {
          /* optional storage */
        }
      }}
    />
  )
}
const widgets = {
  david: DavidGame,
  noah: NoahGame,
  roof: RoofGame,
  babel: PortalBabel,
  eutychus: EutychusGame,
  jericho: JerichoGame,
}
export function GameDialog({
  game,
  onClose,
  onResult,
  onOpenLetter,
}: {
  onOpenLetter: () => void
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
        <Widget
          onClose={onClose}
          onResult={onResult}
          {...(game === 'jericho' ? { onOpenLetter } : {})}
        />
      </div>
    </dialog>
  )
}
