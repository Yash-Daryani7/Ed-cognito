import { useState } from 'react'

const initialValues = {
  name: '',
  email: '',
  password: '',
}

function FieldIcon({ type }) {
  if (type === 'name') {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24">
        <path
          d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.314 0-6 2.015-6 4.5a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1c0-2.485-2.686-4.5-6-4.5Z"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    )
  }

  if (type === 'email') {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24">
        <path
          d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5Zm0 0 8 5 8-5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    )
  }

  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M8 10V8a4 4 0 1 1 8 0v2m-8 0h8m-8 0A1.5 1.5 0 0 0 6.5 11.5v6A1.5 1.5 0 0 0 8 19h8a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 16 10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24">
      <path
        d="M21.6 12.23c0-.72-.06-1.25-.2-1.8H12v3.43h5.52c-.11.85-.72 2.13-2.08 2.99l-.02.11 3.01 2.29.21.02c1.94-1.75 2.96-4.33 2.96-7.04Z"
        fill="#4285F4"
      />
      <path
        d="M12 22c2.7 0 4.97-.87 6.63-2.36l-3.2-2.42c-.86.59-2.01 1-3.43 1-2.64 0-4.88-1.72-5.68-4.09l-.1.01-3.13 2.37-.03.09A9.99 9.99 0 0 0 12 22Z"
        fill="#34A853"
      />
      <path
        d="M6.32 14.13A5.95 5.95 0 0 1 6 12c0-.74.13-1.46.31-2.13l-.01-.14-3.17-2.4-.1.05A9.87 9.87 0 0 0 2 12c0 1.6.38 3.1 1.06 4.42l3.26-2.29Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.78c1.8 0 3.01.76 3.71 1.4l2.7-2.57C16.96 3.31 14.7 2 12 2 8.09 2 4.72 4.2 3.06 7.58l3.28 2.49C7.14 7.5 9.36 5.78 12 5.78Z"
        fill="#EA4335"
      />
    </svg>
  )
}

export default function AuthForm({
  mode: controlledMode,
  onModeChange,
  onSubmit,
  pending,
}) {
  const [internalMode, setInternalMode] = useState('signup')
  const [values, setValues] = useState(initialValues)
  const mode = controlledMode ?? internalMode

  const setMode = (nextMode) => {
    if (onModeChange) {
      onModeChange(nextMode)
      return
    }

    setInternalMode(nextMode)
  }

  const updateField = (event) => {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    await onSubmit(mode, values)
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <div className="hidden">
        <button
          className="rounded-full px-4 py-2 text-sm transition"
          type="button"
          onClick={() => setMode('signup')}
        >
          Create account
        </button>
        <button
          className="rounded-full px-4 py-2 text-sm transition"
          type="button"
          onClick={() => setMode('login')}
        >
          Sign in
        </button>
      </div>

      {mode === 'signup' ? (
        <label className="block space-y-2 text-sm text-slate-800">
          <span className="font-medium">Name</span>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-400 transition duration-200 focus-within:border-violet-500 focus-within:outline focus-within:outline-2 focus-within:outline-violet-500/25 hover:border-violet-300">
            <FieldIcon type="name" />
            <input
              className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
              name="name"
              placeholder="Your full name"
              value={values.name}
              onChange={updateField}
            />
          </div>
        </label>
      ) : null}

      <label className="block space-y-2 text-sm text-slate-800">
        <span className="font-medium">Email</span>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-400 transition duration-200 focus-within:border-violet-500 focus-within:outline focus-within:outline-2 focus-within:outline-violet-500/25 hover:border-violet-300">
          <FieldIcon type="email" />
          <input
            className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
            name="email"
            placeholder="you@example.com"
            type="email"
            value={values.email}
            onChange={updateField}
            required
          />
        </div>
      </label>

      <label className="block space-y-2 text-sm text-slate-800">
        <span className="font-medium">Password</span>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-400 transition duration-200 focus-within:border-violet-500 focus-within:outline focus-within:outline-2 focus-within:outline-violet-500/25 hover:border-violet-300">
          <FieldIcon type="password" />
          <input
            className="w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400"
            name="password"
            placeholder="••••••••"
            type="password"
            value={values.password}
            onChange={updateField}
            required
          />
        </div>
      </label>

      <button
        className="w-full rounded-2xl bg-gradient-to-r from-fuchsia-600 via-violet-500 to-indigo-500 px-4 py-3.5 font-semibold text-white shadow-[0_20px_40px_rgba(124,58,237,0.28)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_28px_50px_rgba(124,58,237,0.38)] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70"
        disabled={pending}
        type="submit"
      >
        {pending
          ? 'Securing your workspace...'
          : mode === 'signup'
            ? 'Create Account'
            : 'Sign In'}
      </button>

      <div className="flex items-center gap-4 text-sm text-slate-400">
        <div className="h-px flex-1 bg-slate-200" />
        <span>or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <button
        className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-300 bg-white px-4 py-3.5 font-medium text-slate-800 transition hover:border-violet-300 hover:bg-violet-50"
        type="button"
      >
        <GoogleIcon />
        Login with Google
      </button>

      <p className="text-center text-sm text-slate-600">
        {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button
          className="font-semibold text-violet-600 hover:text-violet-700"
          type="button"
          onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')}
        >
          {mode === 'signup' ? 'Sign In' : 'Create Account'}
        </button>
      </p>
    </form>
  )
}
