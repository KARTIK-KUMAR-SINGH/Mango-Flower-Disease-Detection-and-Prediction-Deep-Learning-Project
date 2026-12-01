// Central place for every value you might want to change.
// Values come from frontend/.env (see .env.example).

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

export const MAX_UPLOAD_MB = Number(import.meta.env.VITE_MAX_UPLOAD_MB || 10)

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp']

// Below this top-confidence the UI shows a "low confidence" warning.
export const LOW_CONFIDENCE_THRESHOLD = 0.6
