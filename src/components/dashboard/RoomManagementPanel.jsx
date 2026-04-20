import { useState } from 'react'
import BentoCard from '../ui/BentoCard.jsx'
import useAuth from '../../context/useAuth.js'
import useRoom from '../../context/useRoom.js'

export default function RoomManagementPanel() {
  const { signOutUser, user } = useAuth()
  const { actionError, generateInviteLink, inviteLink, room, roomSecret, setRoomSecret } =
    useRoom()
  const [copied, setCopied] = useState(false)

  const handleInvite = async () => {
    await generateInviteLink()
    setCopied(true)
    window.setTimeout(() => {
      setCopied(false)
    }, 1800)
  }

  return (
    <BentoCard
      className="col-span-12 xl:col-span-4"
      eyebrow="Simplified Room Management"
      title="Room identity and secure access"
      description="Keep the room readable, encrypted, and easy to invite others into without crowding the main workspace."
    >
      <div className="space-y-4 rounded-[32px] border border-violet-300/20 bg-slate-950/65 p-6">
        <div className="rounded-[26px] border border-white/10 bg-white/[0.04] p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Room Name</p>
          <p className="mt-2 text-2xl font-semibold text-white">
            {room?.roomName || 'Focus Lab'}
          </p>
        </div>

        <div className="rounded-[26px] border border-white/10 bg-white/[0.04] p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Encryption</p>
          <p className="mt-2 text-xl font-semibold text-white">
            {roomSecret ? '🔒 E2EE Active' : '🔒 Add room key'}
          </p>
        </div>

        <label className="block space-y-2 text-sm text-slate-300">
          <span className="text-xs uppercase tracking-[0.22em] text-slate-400">
            Room Passphrase
          </span>
          <input
            className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-white outline-none focus:border-violet-300/40"
            placeholder="Off-database shared key"
            type="password"
            value={roomSecret}
            onChange={(event) => setRoomSecret(event.target.value)}
          />
        </label>

        <button
          className="w-full rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-3 font-semibold text-white transition hover:brightness-110"
          type="button"
          onClick={handleInvite}
        >
          Generate invite link
        </button>

        <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Persistent Invite</p>
          <p className="mt-2 break-all text-sm leading-6 text-slate-200">
            {inviteLink || 'Generate once and this room keeps the same invite link on this device.'}
          </p>
          {copied ? <p className="mt-2 text-sm text-emerald-200">Copied to clipboard.</p> : null}
        </div>

        <div className="flex items-center justify-between rounded-[24px] border border-white/10 bg-white/[0.04] px-4 py-3">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Profile</p>
            <p className="mt-1 font-medium text-white">{user?.displayName || user?.email}</p>
          </div>
          <button
            className="rounded-full border border-rose-300/20 bg-rose-300/10 px-4 py-2 text-sm text-rose-100"
            type="button"
            onClick={signOutUser}
          >
            Sign out
          </button>
        </div>

        {actionError ? <p className="text-sm text-rose-300">{actionError}</p> : null}
      </div>
    </BentoCard>
  )
}
