import { createContext, useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { auth } from '../services/firebase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setAuthLoading(false)
    })

    return unsubscribe
  }, [])

  const value = useMemo(
    () => ({
      user,
      authLoading,
      async signUp({ name, email, password }) {
        const credential = await createUserWithEmailAndPassword(auth, email, password)
        if (name) {
          await updateProfile(credential.user, { displayName: name })
        }
        setUser({
          ...credential.user,
          displayName: name || credential.user.displayName,
        })
      },
      async signIn({ email, password }) {
        const credential = await signInWithEmailAndPassword(auth, email, password)
        setUser(credential.user)
      },
      signOutUser() {
        return signOut(auth)
      },
    }),
    [authLoading, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export { AuthContext }
