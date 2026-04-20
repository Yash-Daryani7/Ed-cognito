function MicIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24">
      <path
        d="M12 4a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0v-5A2.5 2.5 0 0 1 12 4Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M7.5 10.5v1a4.5 4.5 0 0 0 9 0v-1M12 16v4M9 20h6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function MicOffIcon({ className = 'h-6 w-6' }) {
  return (
    <div className={`relative ${className}`}>
      <MicIcon className={className} />
      <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rotate-[-30deg] rounded-full bg-current" />
    </div>
  )
}

function VideoIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24">
      <path
        d="M4 8.5A2.5 2.5 0 0 1 6.5 6h7A2.5 2.5 0 0 1 16 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 4 15.5z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="m16 10 4-2v8l-4-2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function VideoOffIcon({ className = 'h-6 w-6' }) {
  return (
    <div className={`relative ${className}`}>
      <VideoIcon className={className} />
      <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rotate-[-30deg] rounded-full bg-current" />
    </div>
  )
}

function ShareScreenIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24">
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 13.5z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="m12 20 3-3M12 20l-3-3M12 11v9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function ShareScreenOffIcon({ className = 'h-6 w-6' }) {
  return (
    <div className={`relative ${className}`}>
      <ShareScreenIcon className={className} />
      <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rotate-[-30deg] rounded-full bg-current" />
    </div>
  )
}

function PanelButton({
  active,
  activeClassName,
  inactiveClassName,
  label,
  icon,
  onClick,
  compact = false,
  tooltipClassName = '',
  showTooltip = true,
}) {
  return (
    <button
      aria-label={label}
      className={`group relative rounded-full transition-all duration-300 ${
        compact ? 'p-2.5' : 'p-4'
      } ${
        active ? activeClassName : inactiveClassName
      }`}
      type="button"
      onClick={onClick}
    >
      {icon}
      {showTooltip ? (
        <div
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-lg bg-gray-900 whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 ${
            compact ? '-top-9 px-2 py-1 text-[10px]' : '-top-12 px-3 py-1.5 text-sm'
          } ${tooltipClassName}`}
        >
          {label}
        </div>
      ) : null}
    </button>
  )
}

export default function MeetControlPanel({
  isMicOn,
  isVideoOn,
  isScreenSharing,
  onToggleMic,
  onToggleVideo,
  onToggleScreenShare,
  compact = false,
  wrapperClassName = '',
  containerClassName = '',
  tooltipClassName = '',
  showTooltips = true,
}) {
  const iconClassName = compact ? 'h-4 w-4' : 'h-6 w-6'

  return (
    <div
      className={
        wrapperClassName ||
        'pointer-events-none fixed inset-x-0 bottom-8 z-50 flex justify-center px-4'
      }
    >
      <div
        className={
          containerClassName ||
          `pointer-events-auto rounded-full border border-gray-200/50 bg-white/95 shadow-2xl backdrop-blur-xl ${
            compact ? 'px-2 py-1.5' : 'px-4 py-3'
          }`
        }
      >
        <div className="flex items-center gap-2">
          <PanelButton
            active={isMicOn}
            activeClassName="bg-gray-100 hover:bg-gray-200 text-gray-700"
            compact={compact}
            icon={isMicOn ? <MicIcon className={iconClassName} /> : <MicOffIcon className={iconClassName} />}
            inactiveClassName="bg-red-500 hover:bg-red-600 text-white"
            label={isMicOn ? 'Turn off mic' : 'Turn on mic'}
            onClick={onToggleMic}
            showTooltip={showTooltips}
            tooltipClassName={tooltipClassName}
          />
          <PanelButton
            active={isVideoOn}
            activeClassName="bg-gray-100 hover:bg-gray-200 text-gray-700"
            compact={compact}
            icon={
              isVideoOn ? (
                <VideoIcon className={iconClassName} />
              ) : (
                <VideoOffIcon className={iconClassName} />
              )
            }
            inactiveClassName="bg-red-500 hover:bg-red-600 text-white"
            label={isVideoOn ? 'Turn off camera' : 'Turn on camera'}
            onClick={onToggleVideo}
            showTooltip={showTooltips}
            tooltipClassName={tooltipClassName}
          />
          <div className={`mx-1 w-px bg-gray-300 ${compact ? 'h-6' : 'h-8'}`} />
          <PanelButton
            active={isScreenSharing}
            activeClassName="bg-blue-500 hover:bg-blue-600 text-white"
            compact={compact}
            icon={
              isScreenSharing ? (
                <ShareScreenOffIcon className={iconClassName} />
              ) : (
                <ShareScreenIcon className={iconClassName} />
              )
            }
            inactiveClassName="bg-gray-100 hover:bg-gray-200 text-gray-700"
            label={isScreenSharing ? 'Stop sharing' : 'Share screen'}
            onClick={onToggleScreenShare}
            showTooltip={showTooltips}
            tooltipClassName={tooltipClassName}
          />
        </div>
      </div>
    </div>
  )
}
