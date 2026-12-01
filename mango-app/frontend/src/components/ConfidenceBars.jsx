import { infoFor } from '../diseaseInfo'

export default function ConfidenceBars({ predictions, topLabel }) {
  const sorted = [...predictions].sort((a, b) => b.confidence - a.confidence)

  return (
    <ul className="bars">
      {sorted.map((p, i) => {
        const info = infoFor(p.label)
        const pct = p.confidence * 100
        const isTop = p.label === topLabel
        return (
          <li key={p.label} className={`bar-row ${isTop ? 'is-top' : ''}`}>
            <div className="bar-head">
              <span className="bar-name">
                <span className="bar-swatch" style={{ background: info.color }} />
                {info.title}
                {isTop && <span className="bar-tag">Top match</span>}
              </span>
              <span className="bar-value">{pct < 0.01 ? '<0.01' : pct.toFixed(2)}%</span>
            </div>
            <div className="bar-track" role="progressbar" aria-valuenow={Math.round(pct)}
              aria-valuemin={0} aria-valuemax={100} aria-label={`${info.title} confidence`}>
              <div
                className="bar-fill"
                style={{
                  '--w': `${Math.max(pct, 0.4)}%`,
                  '--c': info.color,
                  animationDelay: `${i * 90}ms`,
                }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
