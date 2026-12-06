import { lanes, type Lane, type CatchRound } from './catch'

const ink = 'var(--ny-palette-night)',
  skin = 'var(--ny-palette-tileLight)',
  gold = 'var(--ny-palette-gold)',
  robe = 'var(--ny-palette-teal)'
export function coordinates(lane: Lane, progress: number) {
  const x = 33 + 92 * progress
  const low = lane.startsWith('lower')
  const y =
    (low ? 100 : 35) +
    (low ? 67 : 84) * (0.22 * progress + 0.78 * progress ** 2)
  return { x: lane.endsWith('left') ? x : 360 - x, y }
}
function Sleeper() {
  return (
    <g
      stroke={ink}
      strokeWidth="2.1"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path
        d="m-5 5-6 5-4-1m13-4-4 8-4 1"
        fill="none"
        stroke={skin}
        strokeWidth="4"
      />
      <path d="m-3-6 9 3-3 11-13-4z" fill={gold} />
      <path d="m1-2 7 3 4-3" fill="none" stroke={skin} strokeWidth="3.6" />
      <circle cx="7" cy="-7" r="5.5" fill={skin} />
      <path d="M2-7q-1-10 9-6l2 4-6-2-2 5z" fill={ink} />
      <path d="m8-6 2 0" />
    </g>
  )
}
function Catcher({ lane }: { lane: Lane }) {
  const high = lane.startsWith('upper')
  const y = high ? 124 : 172
  return (
    <g
      transform={
        lane.endsWith('right') ? 'translate(360 0) scale(-1 1)' : undefined
      }
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="170" cy="203" rx="24" ry="3" fill={ink} opacity=".45" />
      <path
        d="m162 177-5 22h-8m24-21 7 21h8"
        stroke={ink}
        fill="none"
        strokeWidth="6"
      />
      <path
        d="m158 147 13-3 5 18 7 21q-15 6-33 0l7-24z"
        fill={robe}
        stroke={ink}
        strokeWidth="2"
      />
      <path d="m154 166 20-2" stroke="var(--ny-palette-pine)" strokeWidth="4" />
      <path d="m164 148-2-8" stroke={skin} strokeWidth="7" />
      <path
        d="M158 133q0-8 8-8t9 10l-2 9-8 2-7-5-3-2z"
        fill={skin}
        stroke={ink}
        strokeWidth="1.6"
      />
      <path d="M157 133q0-12 11-10 10 1 8 15l-5 2-1-10-6 3z" fill={ink} />
      <circle cx="161" cy="136" r="1.2" fill={ink} />
      <path
        d={`M162 152 L151 ${y + 12} L141 ${y + 1} M167 154 L152 ${y + 18} L111 ${y + 1}`}
        fill="none"
        stroke={ink}
        strokeWidth="6"
      />
      <path
        d={`M162 152 L151 ${y + 12} L141 ${y + 1} M167 154 L152 ${y + 18} L111 ${y + 1}`}
        fill="none"
        stroke={skin}
        strokeWidth="3.8"
      />
      <path
        d={`M106 ${y - 2} Q126 ${y + 8} 145 ${y - 2} Q129 ${y + 23} 106 ${y - 2}Z`}
        fill="var(--ny-palette-blush)"
        stroke={ink}
        strokeWidth="2"
      />
    </g>
  )
}
function House() {
  return (
    <g>
      <path d="M0 14h47v6h8v167H0z" fill="var(--ny-palette-plum)" />
      <path d="M0 21h46v166H0z" fill="var(--ny-palette-violet)" />
      {[35, 100].map((y) => (
        <g key={y}>
          <path d={`M13 ${y + 8}v-9a12 12 0 0 1 24 0v9z`} fill={gold} />
          <path d={`M18 ${y + 8}v-10a8 8 0 0 1 16 0v10z`} fill={ink} />
          <path d={`M8 ${y + 9}h36l-3 4H11z`} fill="var(--ny-palette-dust)" />
        </g>
      ))}
      <path
        d="M0 60h12m13 0h18M0 136h14m12 0h18M9 148h18"
        stroke="var(--ny-palette-plum)"
        strokeWidth="2"
      />
    </g>
  )
}

export function Courtyard({
  round,
  time,
  lane,
}: {
  round: CatchRound | null
  time: number
  lane: Lane
}) {
  const last = round?.falls[(round?.next ?? 0) - 1]
  const flash = last && time - last.land < 440
  return (
    <svg
      className="catch-scene"
      viewBox="0 0 360 216"
      role="img"
      aria-label="Ночной двор в Троаде. На двух домах по два освещённых окна. Ловец с плащом стоит между домами."
    >
      <rect width="360" height="216" fill={ink} />
      <circle cx="188" cy="35" r="14" fill={gold} />
      <circle cx="194" cy="29" r="13" fill={ink} />
      <path
        d="m75 31 1 3 3 1-3 1-1 3-1-3-3-1 3-1zm174 17 1 3 3 1-3 1-1 3-1-3-3-1 3-1zm-31-31 1 2 2 1-2 1-1 2-1-2-2-1 2-1z"
        fill="var(--ny-palette-cream)"
      />
      <path
        d="M0 140l44-10 20 7v-22h29v18h17v-22l12-9 12 9v22h18v-19h32v24l24-6v-25l15-10 15 10v30l32-9v-10h26v13h54v61H0z"
        fill="var(--ny-palette-deep)"
      />
      <path d="M0 179q90-15 170 2t190-4v39H0z" fill="var(--ny-palette-mauve)" />
      <path
        d="M0 202q68-19 134-8 90 21 226-7v29H0z"
        fill="var(--ny-palette-violet)"
      />
      <House />
      <g transform="translate(360 0) scale(-1 1)">
        <House />
      </g>
      {lanes.map((l) => {
        const start = coordinates(l, 0.13),
          mid = coordinates(l, 0.55),
          end = coordinates(l, 1)
        const dx = end.x - start.x
        return (
          <path
            key={l}
            d={`M${start.x} ${start.y} Q${start.x + dx * 0.5} ${mid.y - 10} ${end.x} ${end.y}`}
            fill="none"
            stroke={l === lane ? gold : 'var(--ny-palette-mauve)'}
            strokeWidth={l === lane ? 2.5 : 1.5}
            strokeDasharray="2 6"
          />
        )
      })}
      <Catcher lane={lane} />
      {!round && (
        <g transform="translate(32 33) rotate(-22)">
          <Sleeper />
        </g>
      )}
      {round?.falls.slice(round.next).map((f) => {
        if (time < f.start || time >= f.land) return null
        const progress = (time - f.start) / (f.land - f.start),
          { x, y } = coordinates(f.lane, progress)
        return (
          <g
            key={f.land}
            data-falling={f.lane}
            transform={`translate(${x} ${y}) scale(${f.lane.endsWith('left') ? 1 : -1} 1) rotate(${-18 + progress * 45})`}
          >
            <Sleeper />
          </g>
        )
      })}
      {flash &&
        (() => {
          const { x, y } = coordinates(last.lane, 1)
          return (
            <g transform={`translate(${x} ${y})`}>
              {round.lastCaught && lane === last.lane && <Sleeper />}
              <text x="0" y="-18" fontSize="11" className="catch-feedback">
                {round.lastCaught ? 'Поймал!' : 'Мимо…'}
              </text>
            </g>
          )
        })()}
    </svg>
  )
}
