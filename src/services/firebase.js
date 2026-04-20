import { initializeApp } from 'firebase/app'
import { getAnalytics } from 'firebase/analytics'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

function readEnv(name) {
  if (import.meta.env[name]) {
    return import.meta.env[name]
  }

  // Handles env files saved with BOM where the first key is prefixed unexpectedly.
  const entry = Object.entries(import.meta.env).find(([key]) => key.replace(/^\uFEFF/, '') === name)
  return entry?.[1]
}

const firebaseConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readEnv('VITE_FIREBASE_APP_ID'),
  measurementId: readEnv('VITE_FIREBASE_MEASUREMENT_ID'),
}

const app = initializeApp(firebaseConfig)

let analytics = null

if (typeof window !== 'undefined') {
  try {
    analytics = getAnalytics(app)
  } catch (error) {
    console.warn('Analytics unavailable in this browser context.', error)
  }
}

const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

export { analytics, app, auth, db, firebaseConfig, storage }
