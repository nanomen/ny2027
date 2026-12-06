import { useId, type PointerEvent, type RefObject } from 'react'
import { court, paddleWidth, type Arcade } from './arcade'
import landscape from '../../assets/jericho-courtyard.webp'

type Props = {
  state: Arcade
  field: RefObject<SVGSVGElement | null>
  move: (x: number) => void
  active: boolean
}
export function ArcadeCourt({ state: s, field, move, active }: Props) {
  const id = useId()
  function steer(event: PointerEvent<SVGSVGElement>) {
    if (!active) return
    const node = event.currentTarget,
      matrix = node.getScreenCTM()
    if (matrix)
      move(
        new DOMPoint(event.clientX, event.clientY).matrixTransform(
          matrix.inverse(),
        ).x,
      )
  }
  const { ball, impact } = s,
    width = paddleWidth(s),
    charged = s.charge === 1
  return (
    <svg
      className="jericho-court"
      ref={field}
      viewBox={`0 0 ${court.width} ${court.height}`}
      role={active ? 'slider' : 'img'}
      aria-label={
        active
          ? 'Платформа. Стрелки влево и вправо для движения'
          : 'Арканоид на фоне древнего Иерихона'
      }
      aria-valuemin={active ? 0 : undefined}
      aria-valuemax={active ? 100 : undefined}
      aria-valuenow={
        active
          ? Math.round(((s.paddle - width / 2) / (court.width - width)) * 100)
          : undefined
      }
      tabIndex={active ? 0 : undefined}
      onPointerDown={(e) => {
        if (active && e.button === 0) {
          e.currentTarget.setPointerCapture(e.pointerId)
          steer(e)
        }
      }}
      onPointerMove={(e) => {
        if (
          e.pointerType === 'mouse' ||
          e.currentTarget.hasPointerCapture(e.pointerId)
        )
          steer(e)
      }}
    >
      <defs>
        <linearGradient
          id={id + 'shade'}
          x2="0"
          y2="1"
          gradientUnits="objectBoundingBox"
        >
          <stop stopColor="var(--ny-palette-night)" stopOpacity=".48" />
          <stop
            offset="1"
            stopColor="var(--ny-palette-night)"
            stopOpacity=".80"
          />
        </linearGradient>
        <clipPath id={id + 'frame'}>
          <rect width="320" height="258" rx="11" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}frame)`}>
        <image
          href={landscape}
          width="320"
          height="258"
          preserveAspectRatio="xMidYMid slice"
        />
        <rect width="320" height="258" fill={`url(#${id}shade)`} />
        <path d="M0 0H320V27H0Z" fill="var(--ny-palette-night)" />
        <path
          d="M0 27h320M0 252h320"
          stroke="var(--ny-palette-gold)"
          opacity=".65"
        />
        <text x="12" y="18" fontSize="10" className="jericho-board-label">
          ОЧКИ <tspan dx="3">{s.score.toLocaleString('ru-RU')}</tspan>
        </text>
        <text
          x="201"
          y="18"
          textAnchor="end"
          fontSize="10"
          className="jericho-board-label"
        >
          {s.chain > 1 ? `СЕРИЯ ×${Math.min(s.chain, 5)}` : ''}
        </text>
        <text
          x="237"
          y="18"
          textAnchor="end"
          fontSize="10"
          className="jericho-board-label"
        >
          ШАРЫ
        </text>
        {[0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={249 + i * 21}
            cy="13"
            r="5"
            className={i < s.lives ? 'arcade-life' : 'arcade-spent'}
          />
        ))}
        {s.bricks
          .filter((b) => b.hp > 0)
          .map((b) => (
            <g
              key={b.id}
              transform={`translate(${b.x} ${b.y})`}
              data-brick={b.id}
              className={
                'arcade-brick ' +
                (b.kind === '@'
                  ? 'arcade-bonus'
                  : b.kind === '+'
                    ? 'arcade-hard'
                    : '')
              }
            >
              <rect
                width={court.brickWidth}
                height={court.brickHeight}
                rx="2"
              />
              <path className="arcade-bevel" d="M2 12V2h36" />
              <path className="arcade-joints" d="M1 8h38M11 2v6m16 0v6" />
              {b.kind === '+' &&
                (b.hp === 2 ? (
                  <path className="arcade-mark" d="m17 7 3-3 3 3-3 3z" />
                ) : (
                  <path className="arcade-crack" d="m21 0-4 6 5 3-4 6" />
                ))}
              {b.kind === '@' && (
                <path className="arcade-mark" d="m19 4-4 3 4 3m3-6 4 3-4 3" />
              )}
            </g>
          ))}
        {s.drops.map((d, i) => (
          <g key={i} transform={`translate(${d.x} ${d.y})`}>
            <rect
              x="-8"
              y="-5"
              width="16"
              height="10"
              rx="4"
              className="arcade-capsule"
            />
            <path d="m-2-2-3 2 3 2m4-4 3 2-3 2" className="arcade-mark" />
          </g>
        ))}
        {s.phase === 'serve' && (
          <path
            d={`M${ball.x} ${ball.y - 8}l${ball.x <= 160 ? 13 : -13} -32`}
            className="arcade-aim"
          />
        )}
        <rect
          x={s.paddle - width / 2}
          y={court.paddleY}
          width={width}
          height="8"
          rx="4"
          className={'arcade-paddle' + (s.wideTime ? ' wide' : '')}
        />
        <path
          d={`M${s.paddle - width / 2 + 8} ${court.paddleY + 3}h${width - 16}`}
          className="arcade-grip"
        />
        {s.phase === 'rally' && (
          <path
            d={`M${ball.x} ${ball.y} l${-ball.vx * 0.045} ${-ball.vy * 0.045}`}
            className={'arcade-trail' + (charged ? ' charged' : '')}
          />
        )}
        {charged && (
          <circle cx={ball.x} cy={ball.y} r="8.4" className="arcade-ring" />
        )}
        <circle
          data-ball=""
          cx={ball.x}
          cy={ball.y}
          r={court.radius}
          className="arcade-ball"
        />
        {impact && (
          <g
            transform={`translate(${impact.x} ${impact.y})`}
            opacity={impact.life}
            aria-hidden="true"
          >
            <circle
              r={(1 - impact.life) * (impact.burst ? 46 : 12) + 4}
              className="arcade-ring"
            />
            <g className="arcade-dust">
              {[25, 110, 205, 295].map((angle) => (
                <g
                  key={angle}
                  transform={`rotate(${angle}) translate(${(1 - impact.life) * (impact.burst ? 42 : 18) + 5} 0)`}
                >
                  <path d="m-2-1 4-1 1 3-4 1z" />
                </g>
              ))}
            </g>
          </g>
        )}
      </g>
    </svg>
  )
}
