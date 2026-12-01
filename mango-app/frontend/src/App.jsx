import { useCallback, useEffect, useRef, useState } from 'react'
import Dropzone from './components/Dropzone'
import ResultPanel from './components/ResultPanel'
import StatusPill from './components/StatusPill'
import { checkHealth, predictImage } from './api'
import { ACCEPTED_TYPES, MAX_UPLOAD_MB } from './config'
import './App.css'

export default function App() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [apiStatus, setApiStatus] = useState('checking')
  const abortRef = useRef(null)

  // ---- API health polling (every 5s while not online, every 20s once online)
  useEffect(() => {
    let timer
    let cancelled = false
    const ctrl = new AbortController()
    const tick = async () => {
      const s = await checkHealth(ctrl.signal)
      if (cancelled) return
      setApiStatus(s)
      timer = setTimeout(tick, s === 'online' ? 20000 : 5000)
    }
    tick()
    return () => {
      cancelled = true
      ctrl.abort()
      clearTimeout(timer)
    }
  }, [])

  // ---- Free the preview object URL when it changes / on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const analyze = useCallback(async (f) => {
    abortRef.current?.abort()
    const ctrl = new AbortController()
    abortRef.current = ctrl
    setStatus('loading')
    setError('')
    try {
      const data = await predictImage(f, ctrl.signal)
      if (ctrl.signal.aborted) return
      setResult(data)
      setStatus('done')
    } catch (err) {
      if (err.name === 'AbortError') return
      setResult(null)
      setError(err.message || 'Unknown error')
      setStatus('error')
    }
  }, [])

  const handleFile = useCallback(
    (f) => {
      if (!ACCEPTED_TYPES.includes(f.type)) {
        setError('Unsupported file type. Please upload a JPG, PNG, WEBP or BMP image.')
        setStatus('error')
        return
      }
      if (f.size > MAX_UPLOAD_MB * 1024 * 1024) {
        setError(`Image is too large. Maximum size is ${MAX_UPLOAD_MB} MB.`)
        setStatus('error')
        return
      }
      setFile(f)
      setResult(null)
      setPreviewUrl(URL.createObjectURL(f))
      analyze(f)
    },
    [analyze],
  )

  // ---- Paste an image from clipboard (Ctrl+V)
  useEffect(() => {
    const onPaste = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'))
      const f = item?.getAsFile()
      if (f) handleFile(f)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [handleFile])

  const reset = () => {
    abortRef.current?.abort()
    setFile(null)
    setPreviewUrl(null)
    setResult(null)
    setError('')
    setStatus('idle')
  }

  const busy = status === 'loading'

  return (
    <div className="app">
      <div className="bg-glow bg-glow-a" />
      <div className="bg-glow bg-glow-b" />

      <header className="header">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="26" height="26">
              <path d="M36 12c8 2 14 9 13 20-1 11-9 20-19 20S14 44 16 33c2-10 10-23 20-21z" fill="#fff" fillOpacity=".95" />
              <path d="M36 12c1-5 6-7 11-6-1 5-5 8-11 6z" fill="#14532d" />
            </svg>
          </div>
          <div>
            <h1>Mango Flower Disease Detector</h1>
            <p>Deep-learning analysis powered by EfficientNetB0</p>
          </div>
        </div>
        <StatusPill status={apiStatus} />
      </header>

      <main className="grid">
        <section className="card card-upload">
          <div className="card-head">
            <h3>Image</h3>
            {file && (
              <button className="btn btn-ghost btn-sm" onClick={reset}>
                Clear
              </button>
            )}
          </div>

          {!previewUrl ? (
            <Dropzone onFile={handleFile} />
          ) : (
            <div className="preview">
              <div className="preview-frame">
                <img src={previewUrl} alt="Uploaded mango flower" />
                {busy && <div className="scan" aria-hidden="true" />}
              </div>
              <div className="preview-meta">
                <span className="file-name" title={file?.name}>{file?.name || 'pasted-image'}</span>
                <span className="file-size">{file ? (file.size / 1024).toFixed(0) : 0} KB</span>
              </div>
              <div className="preview-actions">
                <label className="btn btn-primary">
                  Choose another image
                  <input
                    type="file"
                    hidden
                    accept={ACCEPTED_TYPES.join(',')}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleFile(f)
                      e.target.value = ''
                    }}
                  />
                </label>
                <button
                  className="btn btn-ghost"
                  onClick={() => file && analyze(file)}
                  disabled={busy || !file}
                >
                  Re-analyze
                </button>
              </div>
            </div>
          )}

          <p className="tip">
            Tip: use a sharp, well-lit close-up of the mango flower cluster. The model only
            knows four classes, so it will always pick one of them, even for unrelated images.
          </p>
        </section>

        <section className="card card-result">
          <div className="card-head">
            <h3>Analysis</h3>
          </div>
          <ResultPanel
            status={status}
            result={result}
            error={error}
            onRetry={file ? () => analyze(file) : undefined}
          />
        </section>
      </main>

      <footer className="footer">
        Classes: Anthracnose · Powdery mildew · Healthy · Mango malformation
      </footer>
    </div>
  )
}
