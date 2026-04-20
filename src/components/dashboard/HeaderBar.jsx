import { startTransition, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useAuth from '../../context/useAuth.js'
import useRoom from '../../context/useRoom.js'

function sanitizeRoom(value) {
  return value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
}

export default function HeaderBar() {
  const navigate = useNavigate()
  const { user, signOutUser } = useAuth()
  const { roomId, roomSecret, setRoomSecret } = useRoom()
  const [draftRoomId, setDraftRoomId] = useState(roomId)

  const handleJump = () => {
    const nextRoom = sanitizeRoom(draftRoomId)
    if (!nextRoom) {
      return
    }

    startTransition(() => {
      navigate(`/room/${nextRoom}`)
    })
  }

  return (
    <div className="mb-6 flex flex-col gap-4 rounded-[28px] border border-white/10 bg-slate-950/55 p-4 backdrop-blur md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.32em] text-cyan-200/70">
          Edcognito
        </p>
        <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
          <span className="text-gradient">Secure study rooms</span> for focused collaboration
        </h1>
      </div>

      <div className="grid gap-3 md:min-w-[460px] md:grid-cols-2">
        <label className="space-y-2 text-xs uppercase tracking-[0.2em] text-slate-400">
          Room slug
          <div className="flex gap-2">
            <input
              className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm tracking-normal text-white outline-none focus:border-cyan-300/60"
              value={draftRoomId}
              onChange={(event) => setDraftRoomId(event.target.value)}
            />
            <button
              className="rounded-2xl border border-white/10 px-4 py-3 text-sm text-white transition hover:border-cyan-300/50 hover:bg-white/5"
              type="button"
              onClick={handleJump}
            >
              Switch
            </button>
          </div>
        </label>

        <label className="space-y-2 text-xs uppercase tracking-[0.2em] text-slate-400">
          Off-database room key
          <input
            className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm tracking-normal text-white outline-none focus:border-cyan-300/60"
            placeholder="Required for E2EE chat"
            type="password"
            value={roomSecret}
            onChange={(event) => setRoomSecret(event.target.value)}
          />
        </label>
      </div>

      <div className="flex items-center gap-3 self-start md:self-center">
        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Signed in</p>
          <p className="text-sm font-medium text-white">
            {user?.displayName || user?.email}
          </p>
        </div>
        <button
          className="rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100 transition hover:bg-rose-300/15"
          type="button"
          onClick={signOutUser}
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
