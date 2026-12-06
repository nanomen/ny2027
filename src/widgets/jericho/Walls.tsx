import { sections, wallCount, wallMs } from './sound'
import landscape from '../../assets/jericho-courtyard.webp'

function Donkey() {
  return (
    <g
      transform="translate(138 122)"
      stroke="var(--ny-palette-soil)"
      strokeWidth="2"
      strokeLinejoin="round"
      fill="var(--ny-palette-dust)"
    >
      <path d="m8 24-7-5-3 1m5 2q6-8 21-3l6-13 8-2 6 6-2 5-8-1-5 14-2 9h-3v-8l-12 1-3 8H6l1-12z" />
      <path d="M31 7Q24-7 28-8l8 13M35 5q0-16 4-14l1 14" />
      <circle cx="38" cy="9" r="1.4" fill="var(--ny-palette-night)" />
    </g>
  )
}
export function Walls({ energy }: { energy: number }) {
  const count = wallCount(energy)
  return (
    <svg
      viewBox="0 0 350 184"
      className="jericho-scene"
      role="img"
      aria-label={`Иерихон. Обрушилось секций: ${count} из семи`}
    >
      <image
        href={landscape}
        width="350"
        height="184"
        preserveAspectRatio="xMidYMid slice"
      />
      {count === sections && <Donkey />}
      {Array.from({ length: sections }, (_, i) => {
        const x = 9 + i * 47,
          y = i === 3 ? 69 : i % 2 ? 83 : 78
        const fraction = energy / wallMs - i
        const base = 163 - y
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="jericho-section" data-fallen={i < count}>
              <path
                d={`M0 ${base}V6h3V0h10v6h6V0h10v6h6V0h10v${base}z`}
                fill={
                  i % 2
                    ? 'var(--ny-palette-tileLight)'
                    : 'var(--ny-palette-tile)'
                }
                stroke="var(--ny-palette-tileDark)"
                strokeWidth="2"
              />
              <path
                d="M2 14h41M2 31h41M2 47h41M2 64h41M12 15v16m17 0v16M9 47v17m16 0v17"
                fill="none"
                stroke="var(--ny-palette-clay)"
                strokeWidth="1.6"
              />
              <path
                d={`M38 3h6v${base - 4}h-6z`}
                fill="var(--ny-palette-tileDark)"
                opacity=".4"
              />
              <path d="M3 8h39v4H3z" fill="var(--ny-palette-gold)" />
              {i === 3 && (
                <path
                  d={`M12 ${base}V57q0-20 11-23 12 3 12 23v${base - 57}`}
                  fill="var(--ny-palette-tileDark)"
                />
              )}
              {i === 0 && (
                <g
                  transform="translate(22 -4)"
                  fill="var(--ny-palette-clay)"
                  stroke="var(--ny-palette-deep)"
                  strokeWidth="1.4"
                >
                  <path d="M-5-9h10l-2 4q6 7-3 9-8-1-3-9z" />
                </g>
              )}
              {i === 3 && (
                <path
                  d="M15-1q0-14 9-12t8 12l2 2H13z"
                  fill="var(--ny-palette-ochre)"
                  stroke="var(--ny-palette-tileDark)"
                />
              )}
              {fraction > 0.12 && (
                <path
                  d={
                    fraction > 0.55
                      ? 'm24 3-8 19 8 4-10 16 7 5-11 20m7-28 13 8 3 12'
                      : 'm24 3-8 19 8 4-6 10'
                  }
                  fill="none"
                  stroke="var(--ny-palette-deep)"
                  strokeWidth="2.6"
                />
              )}
            </g>
            {i < count && (
              <path
                d={`M0 ${167 - y}l4-5 7 3 9-6 8 8 6-3 9 7H0z`}
                fill="var(--ny-palette-tile)"
                stroke="var(--ny-palette-tileDark)"
                strokeWidth="1.1"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
