import { useEffect, useRef, useState } from 'react'
import BentoCard from '../ui/BentoCard.jsx'
import useRoom from '../../context/useRoom.js'

function formatBytes(size) {
  if (!size) {
    return '0 B'
  }

  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1)
  const value = size / 1024 ** exponent
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[exponent]}`
}

export default function SharePanel() {
  const {
    assets,
    removeAsset,
    screenStream,
    shareFiles,
    startScreenShare,
    stopScreenShare,
    timer,
  } = useRoom()
  const [error, setError] = useState('')
  const videoRef = useRef(null)

  useEffect(() => {
    if (!videoRef.current) {
      return
    }

    videoRef.current.srcObject = screenStream || null
  }, [screenStream])

  const handleFiles = async (event) => {
    const files = event.target.files
    if (!files?.length) {
      return
    }

    setError('')
    try {
      await shareFiles(files)
    } catch (uploadError) {
      setError(uploadError.message)
    }
  }

  const handleShare = async () => {
    setError('')

    try {
      await startScreenShare()
    } catch (shareError) {
      setError(shareError.message)
    }
  }

  return (
    <BentoCard
      className="col-span-12 lg:col-span-7"
      eyebrow="Ephemeral Sharing"
      title="Files and screen sharing tied to the focus cycle"
      description="Assets are uploaded to Firebase Storage and automatically cleared when the synchronized Pomodoro ends."
    >
      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-4 rounded-[26px] border border-white/10 bg-white/5 p-4">
          <label className="block rounded-3xl border border-dashed border-cyan-300/30 bg-slate-950/55 px-4 py-8 text-center">
            <span className="text-sm font-medium text-white">
              Upload session files
            </span>
            <span className="mt-2 block text-sm text-slate-400">
              Shared notes, PDFs, screenshots, and whiteboard exports
            </span>
            <input className="hidden" type="file" multiple onChange={handleFiles} />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-950 transition hover:brightness-105"
              type="button"
              onClick={handleShare}
            >
              Start screen share
            </button>
            <button
              className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              type="button"
              onClick={stopScreenShare}
            >
              Stop screen share
            </button>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/55 p-3">
            <video
              ref={videoRef}
              autoPlay
              className="aspect-video w-full rounded-2xl bg-slate-900 object-cover"
              muted
              playsInline
            />
            <p className="mt-3 text-sm text-slate-400">
              Local preview {screenStream ? 'is active' : 'will appear here after permission is granted'}.
            </p>
          </div>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <p className="text-sm text-slate-400">
            Current deletion window: {timer.remainingMs ? 'when this timer hits 00:00' : 'the next active focus cycle'}.
          </p>
        </div>

        <div className="space-y-3 rounded-[26px] border border-white/10 bg-slate-950/45 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Shared assets</h3>
            <span className="rounded-full bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-400">
              {assets.length} items
            </span>
          </div>

          <div className="soft-scrollbar max-h-[360px] space-y-3 overflow-y-auto pr-2">
            {assets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/10 px-4 py-8 text-sm text-slate-400">
                No files uploaded yet. Everything here is designed to disappear with the timer.
              </div>
            ) : null}

            {assets.map((asset) => (
              <div
                key={asset.id}
                className="rounded-3xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-medium text-white">{asset.name}</p>
                    <p className="mt-1 text-sm text-slate-400">
                      {formatBytes(asset.size)} · {asset.ownerName}
                    </p>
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
                  className="mt-3 inline-flex text-sm text-cyan-200 hover:text-cyan-100"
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
    </BentoCard>
  )
}
