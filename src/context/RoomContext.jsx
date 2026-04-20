import {
  createContext,
  useRef,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import useCrypto from '../hooks/useCrypto.js'
import useAuth from './useAuth.js'
import {
  clearPresence,
  ensureRoom,
  removeCallSignal,
  sendCallSignal,
  sendEncryptedMessage,
  subscribeToIncomingSignals,
  subscribeToMessages,
  subscribeToPresence,
  subscribeToRoom,
  updatePresence,
} from '../services/roomService.js'

const RoomContext = createContext(null)

function formatRoomName(roomId) {
  return roomId
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function readStoredInviteLink(roomId) {
  if (typeof window === 'undefined' || !roomId) {
    return ''
  }

  return window.localStorage.getItem(`edcognito:invite:${roomId}`) || ''
}

function readStoredRoomSecret(roomId) {
  if (typeof window === 'undefined' || !roomId) {
    return ''
  }

  return window.localStorage.getItem(`edcognito:room-secret:${roomId}`) || ''
}

function isPresenceFresh(entry, maxAgeMs = 90000) {
  if (!entry?.updatedAt) {
    return true
  }

  const timestamp = Date.parse(entry.updatedAt)
  if (Number.isNaN(timestamp)) {
    return true
  }

  return Date.now() - timestamp <= maxAgeMs
}

export function RoomProvider({ roomId, children }) {
  const { user } = useAuth()
  const [roomSecret, setRoomSecret] = useState(() => readStoredRoomSecret(roomId))
  const [room, setRoom] = useState(null)
  const [roomLoaded, setRoomLoaded] = useState(false)
  const [rawMessages, setRawMessages] = useState([])
  const [presenceEntries, setPresenceEntries] = useState([])
  const [actionError, setActionError] = useState('')
  const [inviteLink, setInviteLink] = useState(() => readStoredInviteLink(roomId))
  const [cameraStream, setCameraStream] = useState(null)
  const [microphoneStream, setMicrophoneStream] = useState(null)
  const [screenStream, setScreenStream] = useState(null)
  const [remoteStreams, setRemoteStreams] = useState([])
  const cameraStreamRef = useRef(null)
  const microphoneStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const peerConnectionsRef = useRef(new Map())
  const lastOfferAtRef = useRef(new Map())
  const negotiationStateRef = useRef(new Map())
  const processedSignalsRef = useRef(new Set())
  const pendingIceCandidatesRef = useRef(new Map())
  const { encrypt, decrypt, ready: canDecrypt } = useCrypto(roomSecret, roomId)

  const upsertRemoteStream = useCallback((userId, stream, fallbackTrack = null) => {
    setRemoteStreams((currentStreams) => {
      const nextStreams = currentStreams.filter((entry) => entry.userId !== userId)
      const existingEntry = currentStreams.find((entry) => entry.userId === userId)
      const mergedStream = new MediaStream(existingEntry?.stream?.getTracks?.() || [])
      const incomingTracks = stream?.getTracks?.() || (fallbackTrack ? [fallbackTrack] : [])

      incomingTracks.forEach((track) => {
        if (!track) {
          return
        }

        const duplicateTrack = mergedStream.getTracks().find((existingTrack) => existingTrack.id === track.id)
        if (duplicateTrack) {
          return
        }

        const existingKindTrack = mergedStream.getTracks().find((existingTrack) => existingTrack.kind === track.kind)
        if (existingKindTrack) {
          mergedStream.removeTrack(existingKindTrack)
        }

        mergedStream.addTrack(track)
      })

      nextStreams.push({ userId, stream: mergedStream })
      return nextStreams
    })
  }, [])

  const removeRemoteStream = useCallback((userId) => {
    setRemoteStreams((currentStreams) =>
      currentStreams.filter((entry) => entry.userId !== userId),
    )
  }, [])

  const syncPresenceState = useCallback(
    (status = 'active') => {
      return updatePresence(roomId, user, status, {
        isCameraOn: Boolean(cameraStreamRef.current),
        isMicrophoneOn: Boolean(microphoneStreamRef.current),
        isScreenSharing: Boolean(screenStreamRef.current),
      })
    },
    [roomId, user],
  )

  const syncPeerConnectionTracks = useCallback((peerConnection) => {
    if (!peerConnection) {
      return
    }

    if (!peerConnection._edcognitoSenders) {
      peerConnection._edcognitoSenders = {
        audio: null,
        video: null,
      }
    }

    const outgoingVideoTrack =
      screenStreamRef.current?.getVideoTracks?.()[0] || cameraStreamRef.current?.getVideoTracks?.()[0] || null
    const outgoingAudioTrack =
      microphoneStreamRef.current?.getAudioTracks?.()[0] || screenStreamRef.current?.getAudioTracks?.()[0] || null

    const videoSender =
      peerConnection._edcognitoSenders.video ||
      peerConnection.getSenders().find((sender) => sender.track?.kind === 'video') ||
      null
    const audioSender =
      peerConnection._edcognitoSenders.audio ||
      peerConnection.getSenders().find((sender) => sender.track?.kind === 'audio') ||
      null

    if (videoSender) {
      if (videoSender.track?.id !== outgoingVideoTrack?.id) {
        videoSender.replaceTrack(outgoingVideoTrack || null).catch((error) => {
          console.error('video replaceTrack error:', error)
        })
      }
    }

    if (audioSender) {
      if (audioSender.track?.id !== outgoingAudioTrack?.id) {
        audioSender.replaceTrack(outgoingAudioTrack || null).catch((error) => {
          console.error('audio replaceTrack error:', error)
        })
      }
    }
  }, [])

  const flushPendingIceCandidates = useCallback(async (remoteUserId, peerConnection) => {
    const pendingCandidates = pendingIceCandidatesRef.current.get(remoteUserId) || []

    if (!pendingCandidates.length) {
      return
    }

    pendingIceCandidatesRef.current.delete(remoteUserId)

    for (const candidate of pendingCandidates) {
      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
      } catch (error) {
        console.error('flushPendingIceCandidates error:', error)
      }
    }
  }, [])

  const createAndSendOffer = useCallback(
    async (remoteUserId, peerConnection, options = {}) => {
      if (!roomId || !user?.uid || !remoteUserId || !peerConnection) {
        return
      }

      if (peerConnection.signalingState !== 'stable') {
        return
      }

      const now = Date.now()
      const throttleMs = options.force ? 0 : 2000
      const lastOfferAt = lastOfferAtRef.current.get(remoteUserId) || 0
      if (now - lastOfferAt < throttleMs) {
        return
      }

      lastOfferAtRef.current.set(remoteUserId, now)

      try {
        const negotiationState = negotiationStateRef.current.get(remoteUserId)
        if (negotiationState) {
          negotiationState.makingOffer = true
        }

        const offer = await peerConnection.createOffer({
          iceRestart: Boolean(options.iceRestart),
        })
        await peerConnection.setLocalDescription(offer)
        await sendCallSignal(roomId, user.uid, remoteUserId, 'offer', offer)
      } catch (error) {
        console.error('createAndSendOffer error:', error)
      } finally {
        const negotiationState = negotiationStateRef.current.get(remoteUserId)
        if (negotiationState) {
          negotiationState.makingOffer = false
        }
      }
    },
    [roomId, user?.uid],
  )

  const createPeerConnection = useCallback(
    (remoteUserId) => {
      const existingConnection = peerConnectionsRef.current.get(remoteUserId)
      if (existingConnection) {
        return existingConnection
      }

      const peerConnection = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          {
            urls: 'turn:openrelay.metered.ca:80',
            username: 'openrelayproject',
            credential: 'openrelayproject',
          },
          {
            urls: 'turn:openrelay.metered.ca:443',
            username: 'openrelayproject',
            credential: 'openrelayproject',
          },
          {
            urls: 'turn:openrelay.metered.ca:443?transport=tcp',
            username: 'openrelayproject',
            credential: 'openrelayproject',
          },
        ],
      })

      negotiationStateRef.current.set(remoteUserId, {
        makingOffer: false,
        ignoreOffer: false,
        // "polite" peer accepts collisions; pick a stable ordering by uid string
        isPolite: Boolean(user?.uid && user.uid < remoteUserId),
      })

      peerConnection.onicecandidate = (event) => {
        if (!event.candidate || !user?.uid) {
          return
        }

        sendCallSignal(roomId, user.uid, remoteUserId, 'ice-candidate', event.candidate.toJSON()).catch(
          (error) => {
            console.error('sendCallSignal ice-candidate error:', error)
          },
        )
      }

      peerConnection.ontrack = (event) => {
        const [firstStream] = event.streams
        if (firstStream) {
          upsertRemoteStream(remoteUserId, firstStream, event.track)
          return
        }

        upsertRemoteStream(remoteUserId, null, event.track)
      }

      peerConnection.onconnectionstatechange = () => {
        if (
          peerConnection.connectionState === 'failed' ||
          peerConnection.connectionState === 'closed'
        ) {
          peerConnectionsRef.current.delete(remoteUserId)
          removeRemoteStream(remoteUserId)
        }
      }

      peerConnection.oniceconnectionstatechange = () => {
        if (
          peerConnection.iceConnectionState === 'failed' ||
          peerConnection.iceConnectionState === 'disconnected'
        ) {
          createAndSendOffer(remoteUserId, peerConnection, { force: true, iceRestart: true })
        }
      }

      peerConnection.onnegotiationneeded = () => {
        createAndSendOffer(remoteUserId, peerConnection).catch(() => {})
      }

      const videoTransceiver = peerConnection.addTransceiver('video', { direction: 'sendrecv' })
      const audioTransceiver = peerConnection.addTransceiver('audio', { direction: 'sendrecv' })
      peerConnection._edcognitoSenders.video = videoTransceiver.sender
      peerConnection._edcognitoSenders.audio = audioTransceiver.sender

      peerConnectionsRef.current.set(remoteUserId, peerConnection)
      syncPeerConnectionTracks(peerConnection)
      return peerConnection
    },
    [createAndSendOffer, removeRemoteStream, roomId, syncPeerConnectionTracks, upsertRemoteStream, user?.uid],
  )

  useEffect(() => {
    if (!roomId) {
      return undefined
    }

    startTransition(() => {
      setActionError('')
    })

    setRoomLoaded(false)

    const unsubscribeRoom = subscribeToRoom(roomId, (nextRoom) => {
      setRoom(nextRoom)
      setRoomLoaded(true)
    })
    const unsubscribeMessages = subscribeToMessages(roomId, setRawMessages)
    const unsubscribePresence = subscribeToPresence(roomId, setPresenceEntries)

    syncPresenceState('active').catch((error) => {
      setActionError(error.message)
    })

    const heartbeat = window.setInterval(() => {
      syncPresenceState('active').catch((error) => {
        setActionError(error.message)
      })
    }, 30000)

    return () => {
      window.clearInterval(heartbeat)
      clearPresence(roomId, user?.uid).catch(() => {})
      unsubscribeRoom()
      unsubscribeMessages()
      unsubscribePresence()
    }
  }, [roomId, roomSecret, syncPresenceState, user?.uid])

  useEffect(() => {
    if (!roomId || !roomLoaded || room) {
      return
    }

    ensureRoom(roomId, {
      accessType: roomSecret ? 'encrypted' : 'open',
      createdBy: user?.uid || 'anonymous',
      roomName: formatRoomName(roomId),
    }).catch((error) => {
      setActionError(error.message)
    })
  }, [room, roomId, roomLoaded, roomSecret, user?.uid])


  useEffect(() => {
    if (typeof window === 'undefined' || !roomId) {
      return
    }

    window.localStorage.setItem(`edcognito:room-secret:${roomId}`, roomSecret)
  }, [roomId, roomSecret])

  useEffect(() => {
    cameraStreamRef.current = cameraStream
  }, [cameraStream])

  useEffect(() => {
    microphoneStreamRef.current = microphoneStream
  }, [microphoneStream])

  useEffect(() => {
    screenStreamRef.current = screenStream
  }, [screenStream])

  useEffect(() => {
    syncPresenceState('active').catch((error) => {
      setActionError(error.message)
    })
  }, [cameraStream, microphoneStream, screenStream, syncPresenceState])

  useEffect(() => {
    return () => {
      peerConnectionsRef.current.forEach((peerConnection) => {
        peerConnection.close()
      })
      peerConnectionsRef.current.clear()
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
      microphoneStreamRef.current?.getTracks().forEach((track) => track.stop())
      screenStreamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !roomId || !user?.uid) {
      return undefined
    }

    const handleExit = () => {
      const mediaState = {
        isCameraOn: Boolean(cameraStreamRef.current),
        isMicrophoneOn: Boolean(microphoneStreamRef.current),
        isScreenSharing: Boolean(screenStreamRef.current),
      }

      updatePresence(roomId, user, 'inactive', mediaState).catch(() => {})
      clearPresence(roomId, user.uid).catch(() => {})
    }

    window.addEventListener('pagehide', handleExit)
    window.addEventListener('beforeunload', handleExit)

    return () => {
      window.removeEventListener('pagehide', handleExit)
      window.removeEventListener('beforeunload', handleExit)
    }
  }, [roomId, user])

  useEffect(() => {
    peerConnectionsRef.current.forEach((peerConnection) => {
      syncPeerConnectionTracks(peerConnection)
    })
  }, [cameraStream, microphoneStream, screenStream, syncPeerConnectionTracks])

  const presence = useMemo(() => {
    return presenceEntries.filter((entry) => entry.status === 'active' && isPresenceFresh(entry))
  }, [presenceEntries])

  useEffect(() => {
    if (!roomId || !user?.uid) {
      return undefined
    }

    const unsubscribe = subscribeToIncomingSignals(roomId, user.uid, (signals) => {
      signals.forEach(async (signal) => {
        if (processedSignalsRef.current.has(signal.id)) {
          return
        }

        processedSignalsRef.current.add(signal.id)

        try {
          const peerConnection = createPeerConnection(signal.fromId)
          const negotiationState = negotiationStateRef.current.get(signal.fromId)

          if (signal.type === 'offer') {
            const offerDescription = new RTCSessionDescription(signal.payload)
            const offerCollision =
              (negotiationState?.makingOffer && offerDescription.type === 'offer') ||
              peerConnection.signalingState !== 'stable'

            if (negotiationState) {
              negotiationState.ignoreOffer = !negotiationState.isPolite && offerCollision
            }

            if (negotiationState?.ignoreOffer) {
              return
            }

            await peerConnection.setRemoteDescription(offerDescription)
            syncPeerConnectionTracks(peerConnection)
            const answer = await peerConnection.createAnswer()
            await peerConnection.setLocalDescription(answer)
            await sendCallSignal(roomId, user.uid, signal.fromId, 'answer', answer)
            await flushPendingIceCandidates(signal.fromId, peerConnection)
          }

          if (signal.type === 'answer') {
            await peerConnection.setRemoteDescription(new RTCSessionDescription(signal.payload))
            await flushPendingIceCandidates(signal.fromId, peerConnection)
          }

          if (signal.type === 'ice-candidate') {
            if (peerConnection.remoteDescription) {
              await peerConnection.addIceCandidate(new RTCIceCandidate(signal.payload))
            } else {
              const pendingCandidates =
                pendingIceCandidatesRef.current.get(signal.fromId) || []
              pendingCandidates.push(signal.payload)
              pendingIceCandidatesRef.current.set(signal.fromId, pendingCandidates)
            }
          }
        } catch (error) {
          console.error('incoming signal processing error:', error)
        } finally {
          removeCallSignal(signal.id).catch((error) => {
            console.error('removeCallSignal error:', error)
          })
        }
      })
    })

    return unsubscribe
  }, [createPeerConnection, flushPendingIceCandidates, roomId, syncPeerConnectionTracks, user?.uid])

  useEffect(() => {
    if (!user?.uid) {
      return
    }

    const remoteMembers = presence.filter((member) => member.userId && member.userId !== user.uid)

    remoteMembers.forEach(async (member) => {
      if (user.uid > member.userId) {
        return
      }

      const peerConnection = createPeerConnection(member.userId)

      if (peerConnection.signalingState !== 'stable') {
        return
      }

      try {
        syncPeerConnectionTracks(peerConnection)
        await createAndSendOffer(member.userId, peerConnection, { force: true })
      } catch (error) {
        console.error('offer creation error:', error)
      }
    })

    const activeRemoteUserIds = new Set(remoteMembers.map((member) => member.userId))
    peerConnectionsRef.current.forEach((peerConnection, remoteUserId) => {
      if (activeRemoteUserIds.has(remoteUserId)) {
        return
      }

      peerConnection.close()
      peerConnectionsRef.current.delete(remoteUserId)
      removeRemoteStream(remoteUserId)
    })
  }, [createAndSendOffer, createPeerConnection, presence, removeRemoteStream, roomId, syncPeerConnectionTracks, user?.uid])

  const messages = useMemo(() => {
    return rawMessages.map((message) => {
      if (!message.isEncrypted) {
        return {
          ...message,
          plaintext: message.body || message.preview || '',
          locked: false,
        }
      }

      const decryptedText = canDecrypt ? decrypt(message.ciphertext) : ''

      return {
        ...message,
        plaintext: decryptedText || '',
        locked: Boolean(message.ciphertext) && !decryptedText,
      }
    })
  }, [canDecrypt, decrypt, rawMessages])

  const sendMessage = useCallback(
    async (text, recipient = { type: 'everyone', id: null, name: 'Everyone' }) => {
      const trimmed = text.trim()

      if (!trimmed || !user) {
        return
      }

      let ciphertext = ''
      let body = trimmed
      let isEncrypted = false

      if (roomSecret) {
        ciphertext = encrypt(trimmed)
        if (!ciphertext) {
          throw new Error('Encryption failed. Please verify the chat encryption key.')
        }

        body = ''
        isEncrypted = true
      }

      await sendEncryptedMessage(roomId, {
        authorId: user.uid,
        authorName: user.displayName || user.email || 'Anonymous',
        ciphertext,
        body,
        isEncrypted,
        preview: trimmed.slice(0, 48),
        recipientId: recipient.type === 'direct' ? recipient.id : null,
        recipientName: recipient.type === 'direct' ? recipient.name : null,
        recipientType: recipient.type,
      })
    },
    [encrypt, roomId, roomSecret, user],
  )

  const generateInviteLink = useCallback(async () => {
    if (typeof window === 'undefined') {
      return ''
    }

    const storageKey = `edcognito:invite:${roomId}`
    let nextLink = window.localStorage.getItem(storageKey)

    if (!nextLink) {
      const bytes = new Uint8Array(6)
      window.crypto.getRandomValues(bytes)
      const token = Array.from(bytes, (value) =>
        value.toString(36).padStart(2, '0'),
      )
        .join('')
        .slice(0, 10)

      nextLink = `${window.location.origin}/home/${roomId}?invite=${token}`
      window.localStorage.setItem(storageKey, nextLink)
    }

    setInviteLink(nextLink)

    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(nextLink)
    }

    return nextLink
  }, [roomId])

  const startWebcam = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Webcam is not supported in this browser.')
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: true,
    })

    setCameraStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop())
      return stream
    })

    await updatePresence(roomId, user, 'active', { isCameraOn: true })
  }, [roomId, user])

  const stopWebcam = useCallback(() => {
    setCameraStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop())
      return null
    })

    updatePresence(roomId, user, 'active', { isCameraOn: false }).catch((error) => {
      setActionError(error.message)
    })
  }, [roomId, user])

  const startMicrophone = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone is not supported in this browser.')
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    })

    setMicrophoneStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop())
      return stream
    })
  }, [])

  const stopMicrophone = useCallback(() => {
    setMicrophoneStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop())
      return null
    })
  }, [])

  const startScreenShare = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      throw new Error('Screen sharing is not supported in this browser.')
    }

    const stream = await navigator.mediaDevices.getDisplayMedia({
      audio: true,
      video: true,
    })

    stream.getVideoTracks()[0]?.addEventListener('ended', () => {
      setScreenStream((currentStream) => {
        currentStream?.getTracks().forEach((track) => track.stop())
        return null
      })
    })

    setScreenStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop())
      return stream
    })
  }, [])

  const stopScreenShare = useCallback(() => {
    setScreenStream((currentStream) => {
      currentStream?.getTracks().forEach((track) => track.stop())
      return null
    })
  }, [])

  const value = useMemo(
    () => ({
      actionError,
      assets: [],
      cameraStream,
      canDecrypt,
      focusMetrics: {
        activityStatus: 'active',
        focusScore: 100,
        inactiveMs: 0,
        streakBreaks: 0,
        streakMinutes: 0,
      },
      formatDuration(milliseconds) {
        const totalSeconds = Math.ceil(milliseconds / 1000)
        const minutes = Math.floor(totalSeconds / 60)
        const seconds = totalSeconds % 60
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      },
      generateInviteLink,
      insights: {
        activeParticipants: presence.length,
        assetsCount: 0,
        encryptedMessages: messages.filter((message) => !message.locked).length,
        focusScore: 0,
        liveCameras: presence.filter((member) => member.isCameraOn).length,
        sharingParticipants: 0,
      },
      inviteLink,
      isMicrophoneOn: Boolean(microphoneStream),
      isScreenSharing: Boolean(screenStream),
      messages,
      openPiP: async () => {},
      presence,
      remoteStreams,
      removeAsset: async () => {},
      resetPomodoroState: async () => {},
      room,
      roomId,
      roomSecret,
      screenStream,
      sendMessage,
      setRoomSecret,
      shareFiles: async () => {},
      startMicrophone,
      startPomodoro: async () => {},
      startScreenShare,
      startWebcam,
      stopMicrophone,
      stopScreenShare,
      stopWebcam,
      timer: {
        correctedTargetTimestamp: null,
        progress: 0,
        remainingMs: 0,
      },
    }),
    [actionError, cameraStream, canDecrypt, generateInviteLink, inviteLink, messages, microphoneStream, presence, remoteStreams, room, roomId, roomSecret, screenStream, sendMessage, startMicrophone, startScreenShare, startWebcam, stopMicrophone, stopScreenShare, stopWebcam],
  )

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>
}

export { RoomContext }
