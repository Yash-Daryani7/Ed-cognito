import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { RoomProvider } from '../context/RoomContext.jsx'
import useAuth from '../context/useAuth.js'
import useRoom from '../context/useRoom.js'
import MeetControlPanel from '../components/MeetControlPanel.jsx'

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

function formatTimestamp(value) {
  if (!value) {
    return 'Just now'
  }

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return 'Just now'
  }

  return parsed.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

async function hashValue(value) {
  const encoded = new TextEncoder().encode(value)
  const digest = await window.crypto.subtle.digest('SHA-256', encoded)
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function formatRoomTitle(room, roomId) {
  return room?.roomName?.trim() || 'Room'
}

function buildShareMessage(roomTitle, link, password) {
  const passwordLine = password ? `\nPassword: ${password}` : ''
  return `Join my room "${roomTitle}"\n${link}${passwordLine}`
}

function ParticipantCard({
  cameraStream,
  currentUserId,
  isMicrophoneOn,
  isScreenSharing,
  mediaStream,
  member,
  onToggleMicrophone,
  onToggleScreenShare,
  onToggleVideo,
}) {
  const videoRef = useRef(null)
  const isCurrentUser = member.userId === currentUserId

  useEffect(() => {
    if (!videoRef.current) {
      return
    }

    videoRef.current.srcObject = mediaStream || null
    videoRef.current.play?.().catch(() => {})
  }, [mediaStream])

  return (
    <article className="group relative overflow-hidden rounded-[24px] border border-slate-200 bg-slate-950 shadow-sm">
      <div className="relative aspect-[4/3]">
        {mediaStream ? (
          <video
            ref={videoRef}
            autoPlay
            className="h-full w-full bg-slate-950 object-cover"
            muted={isCurrentUser}
            playsInline
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(148,163,184,0.28),_transparent_34%),linear-gradient(180deg,_#0f172a_0%,_#1e293b_100%)]">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-white/10 text-2xl font-semibold text-white backdrop-blur">
              {initials(member.displayName || member.email || 'EC')}
            </div>
          </div>
        )}

        <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span>{member.status}</span>
        </div>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-4 pb-4 pt-10 text-white">
          <div className="flex items-end gap-3">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{member.displayName}</p>
              <p className="truncate text-sm text-white/75">{member.email || 'Room member'}</p>
            </div>
          </div>
        </div>

        {isCurrentUser ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <MeetControlPanel
              compact
              containerClassName="pointer-events-auto rounded-full border border-white/35 bg-black/55 px-2 py-1.5 shadow-lg backdrop-blur-sm"
              isMicOn={isMicrophoneOn}
              isScreenSharing={isScreenSharing}
              isVideoOn={Boolean(cameraStream)}
              onToggleMic={onToggleMicrophone}
              onToggleScreenShare={onToggleScreenShare}
              onToggleVideo={onToggleVideo}
              showTooltips={false}
              wrapperClassName="pointer-events-none"
            />
          </div>
        ) : null}
      </div>

    </article>
  )
}

function RoomDetailShell() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const {
    actionError,
    cameraStream,
    generateInviteLink,
    isMicrophoneOn,
    isScreenSharing,
    inviteLink,
    messages,
    presence,
    remoteStreams,
    room,
    roomId,
    sendMessage,
    startMicrophone,
    startScreenShare,
    startWebcam,
    stopMicrophone,
    stopScreenShare,
    stopWebcam,
  } = useRoom()
  const [activePanel, setActivePanel] = useState('')
  const [chatAudience, setChatAudience] = useState('everyone')
  const [chatDraft, setChatDraft] = useState('')
  const [chatError, setChatError] = useState('')
  const [copied, setCopied] = useState(false)
  const chatBottomRef = useRef(null)
  const chatFileInputRef = useRef(null)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [roomPasswordDisplay, setRoomPasswordDisplay] = useState('')
  const [accessState, setAccessState] = useState({
    checked: false,
    error: '',
    password: '',
  })

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    setRoomPasswordDisplay(
      window.localStorage.getItem(`edcognito:room-password-display:${roomId}`) || '',
    )
  }, [roomId])

  useEffect(() => {
    let cancelled = false

    async function validateAccess() {
      if (!room) {
        return
      }

      if (!room.hasPassword) {
        if (!cancelled) {
          setAccessState((current) => ({
            ...current,
            checked: true,
            error: '',
          }))
        }
        return
      }

      const hasGrantedAccess =
        typeof window !== 'undefined' &&
        window.sessionStorage.getItem(`edcognito:room-access:${roomId}`) === 'granted'

      if (!hasGrantedAccess || !room.passwordHash) {
        if (!cancelled) {
          setAccessState({
            checked: false,
            error: '',
            password: '',
          })
        }
        return
      }

      if (!cancelled) {
        setAccessState({
          checked: true,
          error: '',
          password: '',
        })
      }
    }

    validateAccess()

    return () => {
      cancelled = true
    }
  }, [room, roomId])

  const participants = useMemo(() => {
    return presence
  }, [presence])

  const remoteStreamMap = useMemo(() => {
    return new Map(remoteStreams.map((entry) => [entry.userId, entry.stream]))
  }, [remoteStreams])

  const audienceOptions = useMemo(() => {
    return [
      { value: 'everyone', label: 'Everyone', target: { type: 'everyone', id: null, name: 'Everyone' } },
      ...participants
        .filter((member) => member.userId !== user?.uid)
        .map((member) => ({
          value: member.userId,
          label: member.displayName,
          target: { type: 'direct', id: member.userId, name: member.displayName },
        })),
    ]
  }, [participants, user?.uid])

  const visibleMessages = useMemo(() => {
    return messages.filter((message) => {
      if (message.recipientType === 'everyone') {
        return true
      }

      return message.authorId === user?.uid || message.recipientId === user?.uid
    })
  }, [messages, user?.uid])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [visibleMessages])

  const handleInvite = async () => {
    try {
      await generateInviteLink()
      setInviteModalOpen(true)
    } catch (error) {
      setChatError(error.message || 'Unable to create invite link.')
    }
  }

  const handleCopyLink = async () => {
    try {
      const nextLink = inviteLink || (await generateInviteLink())

      if (navigator.clipboard?.writeText && nextLink) {
        await navigator.clipboard.writeText(nextLink)
      }

      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch (error) {
      setChatError(error.message || 'Unable to copy invite link.')
    }
  }

  const handleSendMessage = async (event) => {
    event.preventDefault()
    setChatError('')

    const selectedTarget =
      audienceOptions.find((option) => option.value === chatAudience)?.target ||
      audienceOptions[0]?.target

    try {
      await sendMessage(chatDraft, selectedTarget)
      setChatDraft('')
    } catch (error) {
      setChatError(error.message || 'Unable to send message.')
    }
  }

  const shareMessage = useMemo(() => {
    const roomTitle = formatRoomTitle(room, roomId)
    return buildShareMessage(roomTitle, inviteLink, roomPasswordDisplay)
  }, [inviteLink, room, roomId, roomPasswordDisplay])

  const handleNativeShare = async () => {
    if (!navigator.share || !inviteLink) {
      return
    }

    try {
      await navigator.share({
        text: shareMessage,
        title: formatRoomTitle(room, roomId),
        url: inviteLink,
      })
    } catch {
      return
    }
  }

  const handleUnlockRoom = async (event) => {
    event.preventDefault()

    if (!room?.hasPassword) {
      setAccessState((current) => ({ ...current, checked: true, error: '' }))
      return
    }

    const trimmedPassword = accessState.password.trim()
    const hashedPassword = trimmedPassword ? await hashValue(trimmedPassword) : ''

    if (!trimmedPassword || hashedPassword !== room.passwordHash) {
      setAccessState((current) => ({
        ...current,
        checked: false,
        error: 'Incorrect room password.',
      }))
      return
    }

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`edcognito:room-password-display:${roomId}`, trimmedPassword)
      window.sessionStorage.setItem(`edcognito:room-access:${roomId}`, 'granted')
    }

    setAccessState({
      checked: true,
      error: '',
      password: '',
    })
  }

  const handleToggleVideo = async () => {
    try {
      if (cameraStream) {
        stopWebcam()
        return
      }

      await startWebcam()
    } catch (error) {
      setChatError(error.message || 'Unable to access webcam.')
    }
  }

  const handleToggleMicrophone = async () => {
    try {
      if (isMicrophoneOn) {
        stopMicrophone()
        return
      }

      await startMicrophone()
    } catch (error) {
      setChatError(error.message || 'Unable to access microphone.')
    }
  }

  const handleToggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        stopScreenShare()
        return
      }

      await startScreenShare()
    } catch (error) {
      setChatError(error.message || 'Unable to start screen share.')
    }
  }

  if (room?.hasPassword && !accessState.checked) {
    return (
      <div className="min-h-screen bg-[#f6f4ef] p-4 text-slate-900 md:p-5">
        <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[720px] items-center justify-center">
          <div className="w-full rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
            <button
              className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
              type="button"
              onClick={() => navigate('/home')}
            >
              Back to Home
            </button>
            <p className="mt-4 text-xs uppercase tracking-[0.22em] text-slate-400">Protected Room</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">
              {formatRoomTitle(room, roomId)}
            </h1>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Enter the password created by the room owner to open this room.
            </p>

            <form className="mt-6 space-y-4" onSubmit={handleUnlockRoom}>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Room Password</label>
                <input
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-violet-400"
                  type="password"
                  value={accessState.password}
                  onChange={(event) =>
                    setAccessState((current) => ({
                      ...current,
                      error: '',
                      password: event.target.value,
                    }))
                  }
                />
              </div>

              {accessState.error ? <p className="text-sm text-rose-600">{accessState.error}</p> : null}

              <button
                className="w-full rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                type="submit"
              >
                Enter Room
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f6f4ef] p-4 text-slate-900 md:p-5">
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-[1480px] gap-4">
        <div className="min-w-0 flex-1 rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-200 px-6 py-5 md:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <button
                  className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
                  type="button"
                  onClick={() => navigate('/home')}
                >
                  Back to Home
                </button>
                <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">
                  {formatRoomTitle(room, roomId)}
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                  {room?.description || 'Study together, invite others, and chat from the right side panel.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  type="button"
                  onClick={handleCopyLink}
                >
                  Copy Link
                </button>
                <button
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  type="button"
                  onClick={handleInvite}
                >
                  Invite Others
                </button>
                <button
                  className={`rounded-2xl border px-4 py-3 text-sm font-medium transition ${
                    activePanel === 'members'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  type="button"
                  onClick={() => setActivePanel((current) => (current === 'members' ? '' : 'members'))}
                >
                  See Members
                </button>
                <button
                  className={`rounded-2xl border px-4 py-3 text-sm font-medium transition ${
                    activePanel === 'chat'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                  type="button"
                  onClick={() => setActivePanel((current) => (current === 'chat' ? '' : 'chat'))}
                >
                  Chat
                </button>
              </div>
            </div>

            {copied ? (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                Invite link copied.
              </div>
            ) : null}
          </div>

          <div className="px-6 py-6 md:px-8">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {participants.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
                  Nobody has joined the room yet.
                </div>
              ) : null}

              {participants.map((member) => (
                <ParticipantCard
                  key={member.id}
                  cameraStream={cameraStream}
                  currentUserId={user?.uid}
                  isMicrophoneOn={isMicrophoneOn}
                  isScreenSharing={isScreenSharing}
                  mediaStream={member.userId === user?.uid ? cameraStream : remoteStreamMap.get(member.userId) || null}
                  member={member}
                  onToggleMicrophone={handleToggleMicrophone}
                  onToggleScreenShare={handleToggleScreenShare}
                  onToggleVideo={handleToggleVideo}
                />
              ))}
            </div>
          </div>
        </div>

        {activePanel === 'members' ? (
          <aside className="w-[360px] shrink-0 rounded-[28px] border border-slate-200 bg-white p-5 shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Members</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">Who joined</h2>

            <div className="mt-5 space-y-3">
              {participants.map((member) => (
                <div
                  key={member.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4"
                >
                  <p className="font-medium text-slate-900">{member.displayName}</p>
                  <p className="mt-1 text-sm text-slate-500">{member.email || 'Room member'}</p>
                </div>
              ))}
            </div>
          </aside>
        ) : null}

        {activePanel === 'chat' ? (
          <aside className="flex w-[380px] shrink-0 flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.08)]">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Chat</p>
                <h2 className="mt-0.5 text-lg font-semibold text-slate-900">Room messages</h2>
              </div>
              {audienceOptions.length > 1 ? (
                <select
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 outline-none"
                  value={chatAudience}
                  onChange={(event) => setChatAudience(event.target.value)}
                >
                  {audienceOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              ) : null}
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4" style={{ maxHeight: '520px' }}>
              {visibleMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                    <svg className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24">
                      <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 0 1-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
                    </svg>
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-500">No messages yet</p>
                  <p className="mt-1 text-xs text-slate-400">Be the first to say something!</p>
                </div>
              ) : null}

              {visibleMessages.map((message) => {
                const isMine = message.authorId === user?.uid
                const avatarLetter = initials(message.authorName)
                const isDirect = message.recipientType !== 'everyone'

                return (
                  <div key={message.id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                    {/* Avatar */}
                    {!isMine ? (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 text-xs font-semibold text-white shadow-sm">
                        {avatarLetter}
                      </div>
                    ) : null}

                    <div className={`flex max-w-[72%] flex-col gap-1 ${isMine ? 'items-end' : 'items-start'}`}>
                      {/* Name + time */}
                      {!isMine ? (
                        <div className="flex items-baseline gap-2">
                          <span className="text-xs font-semibold text-slate-700">{message.authorName}</span>
                          <span className="text-[10px] text-slate-400">{formatTimestamp(message.createdAt)}</span>
                          {isDirect ? <span className="text-[10px] text-violet-500">Private</span> : null}
                        </div>
                      ) : null}

                      {/* Bubble */}
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-sm leading-6 shadow-sm ${
                          isMine
                            ? 'rounded-br-sm bg-violet-600 text-white'
                            : 'rounded-bl-sm bg-slate-100 text-slate-800'
                        }`}
                      >
                        {message.locked
                          ? <span className="italic opacity-70">🔒 Encrypted — use the room key to read</span>
                          : message.plaintext}
                      </div>

                      {/* Time for own messages */}
                      {isMine ? (
                        <div className="flex items-baseline gap-2">
                          {isDirect ? <span className="text-[10px] text-violet-500">Private</span> : null}
                          <span className="text-[10px] text-slate-400">{formatTimestamp(message.createdAt)}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
              <div ref={chatBottomRef} />
            </div>

            {/* Error */}
            {(chatError || actionError) ? (
              <div className="mx-4 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">
                {chatError || actionError}
              </div>
            ) : null}

            {/* Input bar */}
            <form
              className="flex items-end gap-2 border-t border-slate-100 px-4 py-3"
              onSubmit={handleSendMessage}
            >
              {/* Attach button */}
              <button
                aria-label="Attach file"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-violet-100 hover:text-violet-600"
                type="button"
                onClick={() => chatFileInputRef.current?.click()}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </button>
              <input
                ref={chatFileInputRef}
                className="hidden"
                multiple
                type="file"
                onChange={(event) => {
                  const files = Array.from(event.target.files || [])
                  if (files.length > 0) {
                    setChatDraft((prev) => prev + (prev ? ' ' : '') + files.map((f) => `[${f.name}]`).join(' '))
                  }
                  event.target.value = ''
                }}
              />

              {/* Text input */}
              <textarea
                className="flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white"
                placeholder={chatAudience === 'everyone' ? 'Message everyone...' : 'Send a private message...'}
                rows={1}
                value={chatDraft}
                onChange={(event) => {
                  setChatDraft(event.target.value)
                  event.target.style.height = 'auto'
                  event.target.style.height = Math.min(event.target.scrollHeight, 120) + 'px'
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    handleSendMessage(event)
                  }
                }}
              />

              {/* Send button */}
              <button
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-sm transition hover:bg-violet-700 disabled:opacity-50"
                disabled={!chatDraft.trim()}
                type="submit"
              >
                <svg className="h-4 w-4 translate-x-px" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3.478 2.405a.75.75 0 0 0-.926.94l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.405Z" />
                </svg>
              </button>
            </form>
          </aside>
        ) : null}
      </div>

      {inviteModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4">
          <div className="w-full max-w-2xl rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.18)]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Invite Others</p>
                <h2 className="mt-2 text-3xl font-semibold text-slate-900">
                  Share this room
                </h2>
              </div>
              <button
                className="rounded-2xl border border-slate-200 px-4 py-2 text-sm text-slate-600 transition hover:bg-slate-100"
                type="button"
                onClick={() => setInviteModalOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Room Link</p>
                <p className="mt-2 break-all text-sm leading-7 text-slate-700">
                  {inviteLink || 'Generating invite link...'}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Room Password</p>
                <p className="mt-2 text-sm leading-7 text-slate-700">
                  {roomPasswordDisplay || 'No room password saved on this device.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                  type="button"
                  onClick={handleCopyLink}
                >
                  Copy Link
                </button>
                {navigator.share ? (
                  <button
                    className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                    type="button"
                    onClick={handleNativeShare}
                  >
                    Share
                  </button>
                ) : null}
              </div>

              {copied ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                  Invite link copied.
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

    </div>
  )
}

export default function RoomDetailPage() {
  const { roomId } = useParams()

  return (
    <RoomProvider key={roomId} roomId={roomId}>
      <RoomDetailShell />
    </RoomProvider>
  )
}
