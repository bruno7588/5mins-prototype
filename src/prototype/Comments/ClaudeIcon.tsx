/* Claude starburst mark for the dev-only "Send to Claude Code" button (prototype chrome). */
const RAYS: [number, number][] = [
  [0, 10.5], [28, 9], [58, 10], [90, 9.5], [118, 10.5], [150, 9],
  [180, 10.5], [208, 9.5], [240, 10], [270, 9], [300, 10.5], [332, 9.5],
]

function ClaudeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g stroke="#D97757" strokeWidth={2.2} strokeLinecap="round">
        {RAYS.map(([deg, len]) => {
          const r = (deg * Math.PI) / 180
          return (
            <line
              key={deg}
              x1={12 + Math.cos(r) * 2}
              y1={12 + Math.sin(r) * 2}
              x2={12 + Math.cos(r) * len}
              y2={12 + Math.sin(r) * len}
            />
          )
        })}
      </g>
    </svg>
  )
}

export default ClaudeIcon
