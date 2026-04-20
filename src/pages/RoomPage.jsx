import { useEffect, useMemo, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth.js'
import { ensureRoom, subscribeToAvailableRooms } from '../services/roomService.js'

function SidebarIcon({ type }) {
  if (type === 'home') {
    return (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24">
        <path
          d="m4 10 8-6 8 6M6.5 8.5V20h11V8.5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    )
  }

  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5Zm0 0h16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function RoomAccessIcon({ protectedRoom }) {
  if (protectedRoom) {
    return (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24">
        <path
          d="M8 10V7a4 4 0 1 1 8 0v3"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <rect
          x="5"
          y="10"
          width="14"
          height="10"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>
    )
  }

  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M15 10V7a4 4 0 1 0-8 0"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M5 10h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M17 13h2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function EnterRoomIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 4.5A1.5 1.5 0 0 1 5.5 3h8A1.5 1.5 0 0 1 15 4.5v15A1.5 1.5 0 0 1 13.5 21h-8A1.5 1.5 0 0 1 4 19.5z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M10 12h10"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="m17 9 3 3-3 3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function initials(value) {
  if (!value) {
    return 'EC'
  }

  return value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function createInviteToken() {
  const bytes = new Uint8Array(6)
  window.crypto.getRandomValues(bytes)

  return Array.from(bytes, (value) => value.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 10)
}

function createRoomId() {
  const bytes = new Uint8Array(8)
  window.crypto.getRandomValues(bytes)

  return `room-${Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('')}`
}

async function hashValue(value) {
  const encoded = new TextEncoder().encode(value)
  const digest = await window.crypto.subtle.digest('SHA-256', encoded)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function profileStorageKey(userId) {
  return `edcognito:profile:${userId || 'guest'}`
}

function readStoredProfile(user) {
  if (typeof window === 'undefined') {
    return {
      avatar: '',
      email: user?.email || '',
      username: user?.displayName || 'Edcognito User',
    }
  }

  const fallback = {
    avatar: '',
    email: user?.email || '',
    username: user?.displayName || 'Edcognito User',
  }

  try {
    const raw = window.localStorage.getItem(profileStorageKey(user?.uid))
    if (!raw) {
      return fallback
    }

    return {
      ...fallback,
      ...JSON.parse(raw),
    }
  } catch {
    return fallback
  }
}

export default function RoomPage() {
  const [activeView, setActiveView] = useState('home')
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const avatarInputRef = useRef(null)
  const [createRoomOpen, setCreateRoomOpen] = useState(false)
  const [availableRooms, setAvailableRooms] = useState([])
  const [roomForm, setRoomForm] = useState({
    description: '',
    encryptionKey: '',
    name: '',
    password: '',
  })
  const [roomFormError, setRoomFormError] = useState('')
  const [creatingRoom, setCreatingRoom] = useState(false)
  const [joinRoomState, setJoinRoomState] = useState({
    encryptionKey: '',
    error: '',
    open: false,
    password: '',
    room: null,
  })
  const navigate = useNavigate()
  const { user, signOutUser } = useAuth()
  const [profileDraft, setProfileDraft] = useState(() => readStoredProfile(user))

  useEffect(() => {
    if (typeof window === 'undefined' || !user) {
      return
    }

    window.localStorage.setItem(profileStorageKey(user.uid), JSON.stringify(profileDraft))
  }, [profileDraft, user])

  useEffect(() => {
    const unsubscribe = subscribeToAvailableRooms(setAvailableRooms)
    return unsubscribe
  }, [])

  const navItems = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'rooms', label: 'Rooms Available', icon: 'rooms' },
  ]

  const visibleRooms = useMemo(() => {
    return availableRooms.map((availableRoom) => ({
      ...availableRoom,
      title: availableRoom.roomName || availableRoom.id,
      protectedRoom: availableRoom.hasPassword || availableRoom.accessType === 'encrypted',
    }))
  }, [availableRooms])

  const openCreateRoom = () => {
    setRoomFormError('')
    setCreateRoomOpen(true)
  }

  const closeCreateRoom = () => {
    setCreateRoomOpen(false)
    setRoomFormError('')
  }

  const closeJoinRoom = () => {
    setJoinRoomState({
      encryptionKey: '',
      error: '',
      open: false,
      password: '',
      room: null,
    })
  }

  const handleCreateRoom = async (event) => {
    event.preventDefault()
    setRoomFormError('')

    const roomName = roomForm.name.trim()
    if (!roomName) {
      setRoomFormError('Please enter a valid room name.')
      return
    }

    try {
      setCreatingRoom(true)
      const roomId = createRoomId()
      const inviteToken = createInviteToken()
      const shareableLink = `${window.location.origin}/home/${roomId}?invite=${inviteToken}`
      const trimmedPassword = roomForm.password.trim()

      await ensureRoom(roomId, {
        accessType: roomForm.encryptionKey.trim() ? 'encrypted' : 'open',
        createdAt: new Date().toISOString(),
        createdBy: user?.uid || 'anonymous',
        description: roomForm.description.trim(),
        hasPassword: Boolean(trimmedPassword),
        inviteToken,
        roomName,
        passwordHash: trimmedPassword ? await hashValue(trimmedPassword) : null,
        shareableLink,
      })

      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`edcognito:invite:${roomId}`, shareableLink)
        window.localStorage.setItem(`edcognito:room-secret:${roomId}`, roomForm.encryptionKey.trim())
        window.localStorage.setItem(`edcognito:room-password-display:${roomId}`, trimmedPassword)
        window.sessionStorage.setItem(`edcognito:room-access:${roomId}`, 'granted')

        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareableLink)
        }
      }

      setCreateRoomOpen(false)
      setRoomForm({
        description: '',
        encryptionKey: '',
        name: '',
        password: '',
      })

      navigate(`/home/${roomId}?invite=${inviteToken}`)
    } catch (error) {
      setRoomFormError(error.message || 'Unable to create room right now.')
    } finally {
      setCreatingRoom(false)
    }
  }

  const handleOpenRoom = (availableRoom) => {
    if (!availableRoom.hasPassword && availableRoom.accessType !== 'encrypted') {
      navigate(`/home/${availableRoom.id}`)
      return
    }

    setJoinRoomState({
      encryptionKey: '',
      error: '',
      open: true,
      password: '',
      room: availableRoom,
    })
  }

  const handleJoinProtectedRoom = async (event) => {
    event.preventDefault()

    const targetRoom = joinRoomState.room
    if (!targetRoom) {
      return
    }

    let nextError = ''

    if (targetRoom.hasPassword) {
      const enteredPassword = joinRoomState.password.trim()
      const hashedPassword = enteredPassword ? await hashValue(enteredPassword) : ''

      if (!enteredPassword || hashedPassword !== targetRoom.passwordHash) {
        nextError = 'Incorrect room password.'
      }
    }

    if (!nextError && targetRoom.accessType === 'encrypted' && !joinRoomState.encryptionKey.trim()) {
      nextError = 'Enter the room encryption key to continue.'
    }

    if (nextError) {
      setJoinRoomState((current) => ({
        ...current,
        error: nextError,
      }))
      return
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        `edcognito:room-password-display:${targetRoom.id}`,
        joinRoomState.password.trim(),
      )

      if (targetRoom.accessType === 'encrypted') {
        window.localStorage.setItem(
          `edcognito:room-secret:${targetRoom.id}`,
          joinRoomState.encryptionKey.trim(),
        )
      }

      window.sessionStorage.setItem(`edcognito:room-access:${targetRoom.id}`, 'granted')
    }

    closeJoinRoom()
    navigate(`/home/${targetRoom.id}`)
  }

  return (
    <div className="min-h-screen bg-[#f6f4ef] p-4 text-slate-900 md:p-5">
      <div className="grid min-h-[calc(100vh-2rem)] grid-cols-1 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.08)] lg:grid-cols-[280px_1fr]">
        <aside className="border-r border-slate-200 bg-[#faf9f5] p-5">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-lg font-bold text-white">
              E
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Workspace</p>
              <p className="text-3xl font-bold tracking-tight text-slate-900">Edcognito</p>
            </div>
          </div>

          <div className="relative">
            <button
              className="w-full rounded-[22px] border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              type="button"
              onClick={() => setProfileMenuOpen((current) => !current)}
            >
              <div className="flex items-center gap-3">
                {profileDraft.avatar ? (
                  <img
                    alt={profileDraft.username}
                    className="h-12 w-12 rounded-full object-cover"
                    src={profileDraft.avatar}
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
                    {initials(profileDraft.username || profileDraft.email || 'EC')}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{profileDraft.username}</p>
                  <p className="truncate text-sm text-slate-500">{profileDraft.email}</p>
                </div>
                <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24">
                  <path
                    d="m6 9 6 6 6-6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
              </div>
            </button>

            {profileMenuOpen ? (
              <div className="absolute left-0 right-0 top-[calc(100%+10px)] z-20 rounded-[20px] border border-slate-200 bg-white p-2 shadow-[0_18px_40px_rgba(15,23,42,0.12)]">
                <button
                  className="flex w-full items-center rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    setProfileModalOpen(true)
                  }}
                >
                  Profile
                </button>
              </div>
            ) : null}
          </div>

          <div className="mt-8">
            <p className="px-2 text-xs uppercase tracking-[0.22em] text-slate-400">Menu</p>
            <nav className="mt-3 space-y-1">
              {navItems.map((item) => {
                const active = activeView === item.id

                return (
                  <button
                    key={item.id}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition ${active
                        ? 'bg-slate-900 text-white shadow-[0_10px_24px_rgba(15,23,42,0.18)]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    type="button"
                    onClick={() => setActiveView(item.id)}
                  >
                    <SidebarIcon type={item.icon} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          <button
            className="mt-8 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            type="button"
            onClick={signOutUser}
          >
            Sign out
          </button>
        </aside>

        <main className="relative bg-[#fcfbf8] p-6 md:p-8">
          <div className="mb-8 flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">
                {activeView === 'home' ? 'Welcome back to your workspace' : 'Browse and open your rooms'}
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-900">
                {activeView === 'home' ? 'Home' : 'Rooms Available'}
              </h1>
            </div>
          </div>

          {activeView === 'home' ? (
            <section className="xl:max-w-sm">
              <button
                className="flex flex-col justify-between rounded-[24px] border border-slate-200 bg-slate-900 p-5 text-left text-white shadow-sm transition hover:bg-slate-800"
                type="button"
                onClick={openCreateRoom}
              >
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-300">Create Room</p>
                  <h2 className="mt-2 text-2xl font-semibold">New Room</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Name it, add description and password, then enter the room.
                  </p>
                </div>
                <span className="mt-6 inline-flex w-fit rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-900">
                  Open
                </span>
              </button>
            </section>
          ) : null}

          {activeView === 'rooms' ? (
            <section className="grid gap-4 xl:max-w-4xl">
              {visibleRooms.map((availableRoom) => (
                <article
                  key={availableRoom.id}
                  className="flex items-center justify-between rounded-[24px] border border-slate-200 bg-white px-5 py-4 shadow-sm"
                >
                  <div>
                    <p className="text-lg font-semibold text-slate-900">{availableRoom.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{availableRoom.description || availableRoom.id}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${availableRoom.protectedRoom
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                        }`}
                    >
                      <RoomAccessIcon protectedRoom={availableRoom.protectedRoom} />
                      <span>{availableRoom.protectedRoom ? 'Protected' : 'Open'}</span>
                    </span>
                    <button
                      className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                      type="button"
                      onClick={() => handleOpenRoom(availableRoom)}
                    >
                      <EnterRoomIcon />
                      <span>Enter</span>
                    </button>
                  </div>
                </article>
              ))}
              {visibleRooms.length === 0 ? (
                <div className="rounded-[24px] border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-500 shadow-sm">
                  No rooms have been created yet.
                </div>
              ) : null}
            </section>
          ) : null}
        </main>
      </div>

      {createRoomOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4">
          <div className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.18)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Create Room</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-900">Room details</h2>
              </div>
              <button
                className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-100"
                type="button"
                onClick={closeCreateRoom}
              >
                Close
              </button>
            </div>

            <form className="mt-6 space-y-5" onSubmit={handleCreateRoom}>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Room Name</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                  value={roomForm.name}
                  onChange={(event) =>
                    setRoomForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                  value={roomForm.description}
                  onChange={(event) =>
                    setRoomForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Password</label>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                    type="password"
                    value={roomForm.password}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        password: event.target.value,
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Encryption Key</label>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                    type="password"
                    value={roomForm.encryptionKey}
                    onChange={(event) =>
                      setRoomForm((current) => ({
                        ...current,
                        encryptionKey: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              {roomFormError ? <p className="text-sm text-rose-500">{roomFormError}</p> : null}

              <div className="flex justify-end gap-3">
                <button
                  className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  type="button"
                  onClick={closeCreateRoom}
                >
                  Cancel
                </button>
                <button
                  className="rounded-2xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-70"
                  disabled={creatingRoom}
                  type="submit"
                >
                  {creatingRoom ? 'Creating...' : 'Create Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {joinRoomState.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4">
          <div className="w-full max-w-lg rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.18)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Join Room</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-900">
                  {joinRoomState.room?.roomName || 'Protected Room'}
                </h2>
              </div>
              <button
                className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-100"
                type="button"
                onClick={closeJoinRoom}
              >
                Close
              </button>
            </div>

            <form className="mt-6 space-y-5" onSubmit={handleJoinProtectedRoom}>
              {joinRoomState.room?.hasPassword ? (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Room Password</label>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                    type="password"
                    value={joinRoomState.password}
                    onChange={(event) =>
                      setJoinRoomState((current) => ({
                        ...current,
                        error: '',
                        password: event.target.value,
                      }))
                    }
                  />
                </div>
              ) : null}

              {joinRoomState.room?.accessType === 'encrypted' ? (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Encryption Key</label>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                    type="password"
                    value={joinRoomState.encryptionKey}
                    onChange={(event) =>
                      setJoinRoomState((current) => ({
                        ...current,
                        encryptionKey: event.target.value,
                        error: '',
                      }))
                    }
                  />
                </div>
              ) : null}

              {joinRoomState.error ? (
                <p className="text-sm text-rose-500">{joinRoomState.error}</p>
              ) : null}

              <div className="flex justify-end gap-3">
                <button
                  className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  type="button"
                  onClick={closeJoinRoom}
                >
                  Cancel
                </button>
                <button
                  className="rounded-2xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                  type="submit"
                >
                  Join Room
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {profileModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.18)]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Settings</p>
                <h2 className="mt-1 text-2xl font-semibold text-slate-900">Your Profile</h2>
              </div>
              <button
                className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                type="button"
                onClick={() => setProfileModalOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-6 flex flex-col items-center">
              <div className="relative mb-6">
                <button
                  className="group relative flex h-24 w-24 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 transition hover:border-violet-400"
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                >
                  {profileDraft.avatar ? (
                    <img alt="Avatar" className="h-full w-full object-cover" src={profileDraft.avatar} />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-900 text-2xl font-semibold text-white">
                      {initials(profileDraft.username || profileDraft.email || 'EC')}
                    </div>
                  )}

                  {/* Pencil overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                    <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                      <path
                        d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                </button>

                <input
                  ref={avatarInputRef}
                  accept="image/*"
                  className="hidden"
                  type="file"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (!file) return

                    const reader = new FileReader()
                    reader.onload = (e) => {
                      setProfileDraft((current) => ({
                        ...current,
                        avatar: e.target.result,
                      }))
                    }
                    reader.readAsDataURL(file)
                  }}
                />
              </div>

              <div className="w-full space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Display Name</label>
                  <input
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white"
                    placeholder="What should we call you?"
                    value={profileDraft.username}
                    onChange={(event) =>
                      setProfileDraft((current) => ({
                        ...current,
                        username: event.target.value,
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">Email Address</label>
                  <input
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-violet-400 focus:bg-white"
                    placeholder="you@example.com"
                    type="email"
                    value={profileDraft.email}
                    onChange={(event) =>
                      setProfileDraft((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="pt-2 text-center text-xs text-slate-400">
                  Profile changes are saved automatically to this device.
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                className="w-full rounded-2xl bg-slate-900 px-4 py-3.5 font-semibold text-white shadow-[0_10px_24px_rgba(15,23,42,0.18)] transition hover:-translate-y-0.5 hover:bg-slate-800"
                type="button"
                onClick={() => setProfileModalOpen(false)}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
