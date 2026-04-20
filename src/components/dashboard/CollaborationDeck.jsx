import { useEffect, useRef, useState } from 'react'
import BentoCard from '../ui/BentoCard.jsx'
import useRoom from '../../context/useRoom.js'

const tabs = [
  { id: 'chat', label: 'Encrypted Chat' },
  { id: 'media', label: 'Webcam & Screen Share' },
  { id: 'assets', label: 'Shared Assets' },
]

function formatBytes(size) {
  if (!size) {
    return '0 B'
  }

  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1)
  const value = size / 1024 ** exponent
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[exponent]}`
}

function fileGlyph(type) {
  if (type?.includes('pdf')) {
    return 'PDF'
  }

  if (type?.includes('image')) {
    return 'IMG'
  }

  return 'FILE'
}

export default function CollaborationDeck() {
  const {
    assets,
    cameraStream,
    canDecrypt,
    insights,
    messages,
    presence,
    removeAsset,
    roomSecret,
    screenStream,
    sendMessage,
    shareFiles,
    startScreenShare,
    startWebcam,
    stopScreenShare,
    stopWebcam,
  } = useRoom()
  const [activeTab, setActiveTab] = useState('chat')
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const chatBottomRef = useRef(null)
  const screenRef = useRef(null)
  const cameraRef = useRef(null)
  const attachmentInputRef = useRef(null)

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  useEffect(() => {
    if (screenRef.current) {
      screenRef.current.srcObject = screenStream || null
    }
  }, [screenStream])

  useEffect(() => {
    if (cameraRef.current) {
      cameraRef.current.srcObject = cameraStream || null
    }
  }, [cameraStream])

  const handleSend = async (event) => {
    event.preventDefault()
    setError('')

    try {
      await sendMessage(draft)
      setDraft('')
    } catch (sendError) {
      setError(sendError.message)
    }
  }

  const handleAttachment = async (event) => {
    const files = event.target.files
    if (!files?.length) {
      return
    }

    setError('')
    try {
      await shareFiles(files)
      setActiveTab('assets')
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      event.target.value = ''
    }
  }

  const handleScreenToggle = async () => {
    setError('')

    try {
      if (screenStream) {
        stopScreenShare()
      } else {
        await startScreenShare()
      }
    } catch (shareError) {
      setError(shareError.message)
    }
  }

  const handleWebcamToggle = async () => {
    setError('')

    try {
      if (cameraStream) {
        stopWebcam()
      } else {
        await startWebcam()
      }
    } catch (webcamError) {
      setError(webcamError.message)
    }
  }

  return (
    <BentoCard
      className="col-span-12 min-h-[720px] xl:col-span-8"
      eyebrow="Central Collaboration Deck"
      title="One room, one surface, every live collaboration tool"
      description="Encrypted messaging, hybrid webcam presence, screen sharing, and ephemeral assets now live together inside a single expansive command center."
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              activeTab === tab.id
                ? 'bg-violet-400 text-white violet-ring'
                : 'border border-white/10 bg-white/5 text-slate-300 hover:border-violet-300/40 hover:text-white'
            }`}
            type="button"
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'chat' ? (
        <div className="grid h-[560px] gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="flex min-h-0 flex-col rounded-[30px] border border-violet-300/15 bg-slate-950/60 p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
                  E2EE Chat
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-white">
                  Private room conversation
                </h3>
              </div>
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs uppercase tracking-[0.24em] text-emerald-100">
                {canDecrypt ? 'E2EE Lock Active' : 'Room key missing'}
              </span>
            </div>

            <div className="soft-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
              {messages.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-[26px] border border-dashed border-white/10 bg-white/[0.03] px-6 text-center text-sm leading-7 text-slate-400">
                  Your encrypted room is quiet right now. Drop the first message to start a private study thread.
                </div>
              ) : null}

              {messages.map((message) => (
                <article
                  key={message.id}
                  className="rounded-[26px] border border-white/10 bg-white/[0.04] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">{message.authorName}</p>
                      <p className="mt-1 text-xs uppercase tracking-[0.22em] text-violet-200/60">
                        E2EE🔒 {message.locked ? 'Encrypted only' : 'Decrypted locally'}
                      </p>
                    </div>
                    <span className="rounded-full bg-violet-400/10 px-3 py-1 text-xs text-violet-100">
                      Private
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-7 text-slate-200">
                    {message.locked
                      ? 'This message remains sealed until the correct room key is entered on this device.'
                      : message.plaintext}
                  </p>
                </article>
              ))}
              <div ref={chatBottomRef} />
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-[30px] border border-white/10 bg-white/[0.035] p-4">
            <div className="rounded-[26px] border border-violet-300/15 bg-slate-950/55 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
                Encryption Status
              </p>
              <p className="mt-3 text-2xl font-semibold text-white">
                {roomSecret ? 'E2EE key loaded' : 'Waiting for room key'}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Every message is encrypted before it leaves the browser. Attachments route to shared assets through the input bar below.
              </p>
            </div>

            <form className="mt-auto space-y-3" onSubmit={handleSend}>
              <div className="flex items-end gap-3 rounded-[26px] border border-white/10 bg-slate-950/60 p-3">
                <button
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-lg text-violet-100 transition hover:bg-violet-400/20"
                  type="button"
                  onClick={() => attachmentInputRef.current?.click()}
                >
                  +
                </button>
                <input
                  ref={attachmentInputRef}
                  className="hidden"
                  multiple
                  type="file"
                  onChange={handleAttachment}
                />
                <textarea
                  className="min-h-28 w-full resize-none rounded-[22px] border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-violet-300/50"
                  placeholder="Message your room privately..."
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
              </div>
              {error ? <p className="text-sm text-rose-300">{error}</p> : null}
              <button
                className="w-full rounded-2xl bg-gradient-to-r from-violet-500 via-violet-400 to-cyan-400 px-4 py-3 font-semibold text-white transition hover:brightness-110"
                type="submit"
              >
                Send secure message
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {activeTab === 'media' ? (
        <div className="grid h-[560px] gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="grid gap-5 lg:grid-rows-[1fr_auto]">
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-[30px] border border-violet-300/15 bg-slate-950/60 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
                      Hybrid Snapshot Webcam
                    </p>
                    <p className="mt-2 text-lg font-semibold text-white">Local camera</p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-slate-300">
                    Live: {insights.liveCameras} Cameras
                  </span>
                </div>
                <video
                  ref={cameraRef}
                  autoPlay
                  className="aspect-video w-full rounded-[24px] bg-slate-900 object-cover"
                  muted
                  playsInline
                />
                <button
                  className="mt-4 w-full rounded-2xl border border-violet-300/20 bg-violet-400/10 px-4 py-3 font-medium text-violet-100 transition hover:bg-violet-400/20"
                  type="button"
                  onClick={handleWebcamToggle}
                >
                  {cameraStream ? 'Turn webcam off' : 'Turn webcam on'}
                </button>
              </div>

              <div className="rounded-[30px] border border-white/10 bg-white/[0.035] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">
                      Screen Share
                    </p>
                    <p className="mt-2 text-lg font-semibold text-white">
                      {screenStream ? 'Broadcasting screen' : 'Screen share idle'}
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs text-emerald-100">
                    {screenStream ? 'Live' : 'Standby'}
                  </span>
                </div>
                <video
                  ref={screenRef}
                  autoPlay
                  className="aspect-video w-full rounded-[24px] bg-slate-900 object-cover"
                  muted
                  playsInline
                />
                <button
                  className="mt-4 w-full rounded-2xl bg-gradient-to-r from-violet-500 to-cyan-400 px-4 py-3 font-medium text-white transition hover:brightness-110"
                  type="button"
                  onClick={handleScreenToggle}
                >
                  {screenStream ? 'Stop Screen Share' : 'Screen Share'}
                </button>
              </div>
            </div>

            <div className="rounded-[30px] border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                    Participant Camera Matrix
                  </p>
                  <p className="mt-2 text-lg font-semibold text-white">
                    Presence-aware camera status
                  </p>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs text-slate-300">
                  Live: {insights.liveCameras} Cameras
                </span>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {presence.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-[24px] border border-white/10 bg-slate-950/55 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-white">{member.displayName}</p>
                      <span className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-300">
                        {member.isCameraOn ? 'Camera on' : 'Camera off'}
                      </span>
                    </div>
                    <div className="mt-4 flex aspect-video items-center justify-center rounded-[20px] border border-dashed border-white/10 bg-black/20 text-sm text-slate-400">
                      {member.isCameraOn
                        ? 'Peer feed active in hybrid mode'
                        : 'No live feed from this participant'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-[30px] border border-white/10 bg-slate-950/55 p-5">
            <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
              Media Status
            </p>
            <h3 className="mt-3 text-2xl font-semibold text-white">
              Live: {insights.liveCameras} Cameras
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              This dashboard tracks local camera and screen activity across the room, giving everyone a clean awareness layer without cluttering the rest of the workspace.
            </p>
            {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
          </div>
        </div>
      ) : null}

      {activeTab === 'assets' ? (
        <div className="grid h-[560px] gap-5 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[30px] border border-violet-300/15 bg-slate-950/60 p-5">
            <p className="text-xs uppercase tracking-[0.28em] text-violet-200/70">
              Shared Assets
            </p>
            <h3 className="mt-3 text-3xl font-semibold text-white">
              🔒 {assets.length} Items
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Everything here is ephemeral and tied to the study cycle. Uploads persist only for the active room session window.
            </p>
            <label className="mt-6 block rounded-[26px] border border-dashed border-violet-300/25 bg-violet-400/10 px-5 py-8 text-center">
              <span className="text-base font-medium text-white">Upload more room assets</span>
              <span className="mt-2 block text-sm text-slate-300">
                PDFs, screenshots, diagrams, and notes
              </span>
              <input className="hidden" multiple type="file" onChange={handleAttachment} />
            </label>
          </div>

          <div className="soft-scrollbar overflow-y-auto pr-1">
            <div className="grid gap-4 md:grid-cols-2">
              {assets.length === 0 ? (
                <div className="col-span-full flex min-h-64 items-center justify-center rounded-[30px] border border-dashed border-white/10 bg-white/[0.03] px-6 text-center text-sm leading-7 text-slate-400">
                  No shared assets yet. Upload from the chat composer or from this gallery to build your room’s temporary resource shelf.
                </div>
              ) : null}

              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-[28px] border border-white/10 bg-white/[0.04] p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-400/15 text-sm font-semibold text-violet-100">
                        {fileGlyph(asset.type)}
                      </div>
                      <div>
                        <p className="font-medium text-white">{asset.name}</p>
                        <p className="mt-1 text-sm text-slate-400">
                          {formatBytes(asset.size)} | {asset.ownerName}
                        </p>
                      </div>
                    </div>
                    <button
                      className="rounded-full bg-rose-300/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-rose-100"
                      type="button"
                      onClick={() => removeAsset(asset)}
                    >
                      Delete
                    </button>
                  </div>
                  <a
                    className="mt-5 inline-flex rounded-full border border-violet-300/20 bg-violet-400/10 px-4 py-2 text-sm text-violet-100 transition hover:bg-violet-400/20"
                    href={asset.downloadURL}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Open asset
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </BentoCard>
  )
}
