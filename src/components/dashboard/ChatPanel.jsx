import { useEffect, useRef, useState } from 'react'
import BentoCard from '../ui/BentoCard.jsx'
import useRoom from '../../context/useRoom.js'

export default function ChatPanel() {
  const { canDecrypt, messages, roomSecret, sendMessage } = useRoom()
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    try {
      await sendMessage(draft)
      setDraft('')
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  return (
    <BentoCard
      className="col-span-12 xl:col-span-7"
      eyebrow="E2EE Chat"
      title="Private room conversation"
      description="Messages are encrypted locally with AES-256-CBC derived from the room passphrase. The passphrase never touches Firebase."
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="rounded-[26px] border border-white/10 bg-slate-950/55 p-4">
          <div className="soft-scrollbar flex max-h-[420px] min-h-[420px] flex-col gap-3 overflow-y-auto pr-2">
            {messages.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/10 px-5 py-10 text-center text-slate-400">
                Start the first secure conversation for this room.
              </div>
            ) : null}

            {messages.map((message) => (
              <article
                key={message.id}
                className="rounded-3xl border border-white/10 bg-white/5 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-white">{message.authorName}</h3>
                  <span className="text-xs uppercase tracking-[0.24em] text-slate-500">
                    {message.locked ? 'Locked' : 'Readable'}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-200">
                  {message.locked
                    ? 'Encrypted payload detected. Use the correct room key to reveal this message.'
                    : message.plaintext}
                </p>
              </article>
            ))}
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="space-y-4 rounded-[26px] border border-white/10 bg-white/5 p-4">
          <div className="rounded-3xl border border-white/10 bg-slate-950/50 p-4">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">
              Encryption health
            </p>
            <p className="mt-3 text-2xl font-semibold text-white">
              {roomSecret ? (canDecrypt ? 'Room key active' : 'Awaiting valid key') : 'Key required'}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Use the same off-database room passphrase across devices to decrypt the chat history.
            </p>
          </div>

          <form className="space-y-3" onSubmit={handleSubmit}>
            <textarea
              className="min-h-36 w-full rounded-3xl border border-white/10 bg-slate-950/60 px-4 py-4 text-sm text-white outline-none transition focus:border-cyan-300/60"
              placeholder="Write something only your room members can read..."
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            {error ? <p className="text-sm text-rose-300">{error}</p> : null}
            <button
              className="w-full rounded-2xl bg-white px-4 py-3 font-semibold text-slate-950 transition hover:brightness-105"
              type="submit"
            >
              Send encrypted message
            </button>
          </form>
        </div>
      </div>
    </BentoCard>
  )
}
