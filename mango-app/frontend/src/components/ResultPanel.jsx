import ConfidenceBars from './ConfidenceBars'
import { infoFor } from '../diseaseInfo'
import { LOW_CONFIDENCE_THRESHOLD } from '../config'

function Ring({ value, color }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <div className="ring" style={{ '--c': color }}>
      <svg viewBox="0 0 120 120" width="132" height="132" aria-hidden="true">
        <circle cx="60" cy="60" r={r} className="ring-bg" />
        <circle
          cx="60" cy="60" r={r}
          className="ring-fg"
          style={{ '--circ': c, '--offset': c * (1 - value) }}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="ring-text">
        <strong>{(value * 100).toFixed(1)}%</strong>
        <span>confidence</span>
      </div>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="result-skeleton" aria-busy="true" aria-label="Analyzing image">
      <div className="sk sk-title" />
      <div className="sk-row">
        <div className="sk sk-ring" />
        <div className="sk-col">
          <div className="sk sk-line" />
          <div className="sk sk-line short" />
        </div>
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="sk sk-bar" />
      ))}
      <p className="analyzing">
        <span className="spinner" /> Analyzing image…
      </p>
    </div>
  )
}

function Empty() {
  return (
    <div className="empty">
      <div className="empty-art" aria-hidden="true">
        <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="M7 15l3-4 3 3 5-7" />
        </svg>
      </div>
      <h3>Results will appear here</h3>
      <p>Upload a mango flower photo to see the predicted condition and the confidence for every class.</p>
    </div>
  )
}

export default function ResultPanel({ status, result, error, onRetry }) {
  if (status === 'loading') return <Skeleton />

  if (status === 'error') {
    return (
      <div className="error-box" role="alert">
        <div className="error-icon">!</div>
        <h3>Something went wrong</h3>
        <p>{error}</p>
        {onRetry && (
          <button className="btn btn-ghost" onClick={onRetry}>Try again</button>
        )}
      </div>
    )
  }

  if (status !== 'done' || !result) return <Empty />

  const info = infoFor(result.predicted_class)
  const low = result.confidence < LOW_CONFIDENCE_THRESHOLD

  return (
    <div className="result" key={result.filename + result.inference_ms}>
      <div className="result-top" style={{ '--c': info.color }}>
        <Ring value={result.confidence} color={info.color} />
        <div className="result-main">
          <span className="eyebrow">Predicted class</span>
          <h2 className="result-title" style={{ color: info.color }}>{info.title}</h2>
          <span className={`badge badge-${info.tone}`}>
            {info.tone === 'good' ? 'No disease detected' : 'Disease detected'}
          </span>
        </div>
      </div>

      {low && (
        <div className="warn">
          <strong>Low confidence.</strong> The model is unsure about this image. Try a clearer,
          well-lit, close-up photo of the flower cluster.
        </div>
      )}

      {info.summary && <p className="summary">{info.summary}</p>}

      <h4 className="section-label">Confidence by class</h4>
      <ConfidenceBars predictions={result.predictions} topLabel={result.predicted_class} />

      <p className="meta">
        Inference time {result.inference_ms} ms · This is an AI estimate, not a professional
        diagnosis. For treatment advice consult a local agricultural expert.
      </p>
    </div>
  )
}
