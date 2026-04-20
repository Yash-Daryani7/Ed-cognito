import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AuthForm from '../components/forms/AuthForm.jsx'
import useAuth from '../context/useAuth.js'
import getAuthErrorMessage from '../services/authErrors.js'

const heroImg =
  'https://images.unsplash.com/photo-1621570168205-c93ccd501004?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1920'

export default function AuthPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('signup')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (mode, values) => {
    setPending(true)
    setError('')

    try {
      if (mode === 'signup') {
        await signUp(values)
      } else {
        await signIn(values)
      }

      navigate(location.state?.from || '/room/focus-lab', { replace: true })
    } catch (authError) {
      setError(getAuthErrorMessage(authError))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="grid min-h-screen overflow-hidden bg-white lg:grid-cols-[1.02fr_0.98fr]">
        <section className="relative hidden min-h-[720px] lg:block">
          <img
            alt="Students studying together"
            className="h-full w-full object-cover"
            src={heroImg}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,15,40,0.16),rgba(12,10,24,0.42))]" />
          <div className="absolute inset-x-0 bottom-0 p-12 text-white">
            <h1 className="max-w-xl text-7xl font-semibold leading-[0.95] tracking-tight">
              Synchronize Your Focus
            </h1>
            <p className="mt-5 text-2xl font-light text-white/88">
              The Timer Is Waiting
            </p>
            <div className="mt-10 h-1 w-28 rounded-full bg-white/75" />
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
          <div className="w-full max-w-[520px]">
            <div className="mb-10 flex items-center justify-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-600 via-violet-500 to-indigo-500 text-xl font-bold text-white shadow-[0_16px_30px_rgba(124,58,237,0.3)]">
                E
              </div>
              <span className="text-4xl font-bold tracking-tight text-violet-600">
                Edcognito
              </span>
            </div>

            <div className="text-center">
              <h2 className="text-4xl font-bold tracking-tight text-slate-900">
                {mode === 'signup' ? 'Create Account' : 'Sign In'}
              </h2>
              <p className="mt-3 text-lg text-slate-500">
                {mode === 'signup'
                  ? 'Start your focused study journey'
                  : 'Welcome back to your focused study room'}
              </p>
            </div>

            <div className="mt-10">
              <AuthForm
                mode={mode}
                onModeChange={setMode}
                onSubmit={handleSubmit}
                pending={pending}
              />
              {error ? (
                <p className="mt-4 text-sm text-rose-500">{error}</p>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
