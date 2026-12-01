import { useRef, useState } from 'react'
import { ACCEPTED_TYPES, MAX_UPLOAD_MB } from '../config'

function UploadIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16V4" />
      <path d="m7 9 5-5 5 5" />
      <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  )
}

export default function Dropzone({ onFile, disabled }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const pick = (fileList) => {
    const file = fileList && fileList[0]
    if (file) onFile(file)
  }

  return (
    <div
      className={`dropzone ${dragging ? 'is-dragging' : ''} ${disabled ? 'is-disabled' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Upload an image"
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault()
          inputRef.current?.click()
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        if (!disabled) pick(e.dataTransfer.files)
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        hidden
        onChange={(e) => {
          pick(e.target.files)
          e.target.value = '' // allow re-selecting the same file
        }}
      />
      <div className="dropzone-icon">
        <UploadIcon />
      </div>
      <p className="dropzone-title">
        {dragging ? 'Drop it here' : 'Drag & drop a flower image'}
      </p>
      <p className="dropzone-sub">
        or <span className="link">browse your computer</span> · you can also paste with Ctrl+V
      </p>
      <p className="dropzone-hint">JPG, PNG, WEBP or BMP · up to {MAX_UPLOAD_MB} MB</p>
    </div>
  )
}
