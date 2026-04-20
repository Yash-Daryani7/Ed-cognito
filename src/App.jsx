import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useParams, useSearchParams } from 'react-router-dom'
import useAuth from './context/useAuth.js'
import ProtectedRoute from './components/ProtectedRoute.jsx'

const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const RoomPage = lazy(() => import('./pages/RoomPage.jsx'))
const RoomDetailPage = lazy(() => import('./pages/RoomDetailPage.jsx'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'))

function InitialRedirect() {
  const { user, authLoading } = useAuth()

  if (authLoading) {
    return <FullScreenLoader />
  }

  return <Navigate to={user ? '/home' : '/auth'} replace />
}

function LegacyRoomRedirect() {
  const { roomId } = useParams()
  const [searchParams] = useSearchParams()
  const query = searchParams.toString()

  return <Navigate to={`/home/${roomId}${query ? `?${query}` : ''}`} replace />
}

import GlobalErrorBoundary from './GlobalErrorBoundary.jsx'

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
      <div className="space-y-3 text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-300" />
        <p className="text-sm uppercase tracking-[0.32em] text-slate-400">
          Loading Edcognito
        </p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <GlobalErrorBoundary>
      <Suspense fallback={<FullScreenLoader />}>
      <Routes>
        <Route path="/" element={<InitialRedirect />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <RoomPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/home/:roomId"
          element={
            <ProtectedRoute>
              <RoomDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="/room/:roomId" element={<LegacyRoomRedirect />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
    </GlobalErrorBoundary>
  )
}
