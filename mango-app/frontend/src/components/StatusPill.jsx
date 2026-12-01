const LABELS = {
  online: 'API online',
  loading: 'Model loading…',
  offline: 'API offline',
  checking: 'Connecting…',
}

export default function StatusPill({ status }) {
  return (
    <div className={`status-pill status-${status}`} role="status" aria-live="polite">
      <span className="status-dot" />
      {LABELS[status] ?? LABELS.checking}
    </div>
  )
}
