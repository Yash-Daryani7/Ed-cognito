import {
  collection,
  doc,
  setDoc,
  addDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore'
import { db } from './firebase.js'

function mapRoom(id, data) {
  if (!data) return null
  return {
    id,
    roomName: data.roomName ?? data.room_name ?? '',
    description: data.description ?? '',
    accessType: data.accessType ?? data.access_type ?? 'open',
    hasPassword: data.hasPassword ?? data.has_password ?? false,
    passwordHash: data.passwordHash ?? data.password_hash ?? null,
    inviteToken: data.inviteToken ?? data.invite_token ?? null,
    shareableLink: data.shareableLink ?? data.shareable_link ?? null,
    createdBy: data.createdBy ?? data.created_by ?? null,
    createdAt: data.createdAt ?? data.created_at ?? null,
    updatedAt: data.updatedAt ?? data.updated_at ?? null,
  }
}

function mapMessage(id, data) {
  return {
    id: String(id),
    authorId: data.authorId ?? data.author_id ?? '',
    authorName: data.authorName ?? data.author_name ?? 'Anonymous',
    ciphertext: data.ciphertext ?? '',
    body: data.body ?? '',
    isEncrypted: data.isEncrypted ?? data.is_encrypted ?? false,
    preview: data.preview ?? '',
    recipientId: data.recipientId ?? data.recipient_id ?? null,
    recipientName: data.recipientName ?? data.recipient_name ?? null,
    recipientType: data.recipientType ?? data.recipient_type ?? 'everyone',
    createdAt: data.createdAt ?? data.created_at ?? null,
  }
}

function mapPresence(id, data) {
  return {
    id,
    userId: data.userId ?? data.user_id ?? id,
    displayName: data.displayName ?? data.display_name ?? 'Anonymous',
    email: data.email ?? '',
    isCameraOn: data.isCameraOn ?? data.is_camera_on ?? false,
    isMicrophoneOn: data.isMicrophoneOn ?? data.is_microphone_on ?? false,
    isScreenSharing: data.isScreenSharing ?? data.is_screen_sharing ?? false,
    status: data.status ?? 'active',
    updatedAt: data.updatedAt ?? data.updated_at ?? null,
  }
}

function mapCallSignal(id, data) {
  return {
    id,
    createdAt: data.createdAt ?? data.created_at ?? null,
    fromId: data.fromId ?? data.from_id ?? '',
    payload: data.payload ?? null,
    roomId: data.roomId ?? data.room_id ?? '',
    toId: data.toId ?? data.to_id ?? '',
    type: data.type ?? '',
  }
}

export function subscribeToRoom(roomId, callback) {
  const roomRef = doc(db, 'rooms', roomId)

  const unsubscribe = onSnapshot(
    roomRef,
    (docSnap) => {
      callback(docSnap.exists() ? mapRoom(docSnap.id, docSnap.data()) : null)
    },
    (error) => {
      console.error('subscribeToRoom error:', error)
      callback(null)
    },
  )

  return unsubscribe
}

export function subscribeToAvailableRooms(callback) {
  const q = query(collection(db, 'rooms'))

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs
          .map((d) => mapRoom(d.id, d.data()))
          .sort((left, right) => String(right.updatedAt || '').localeCompare(String(left.updatedAt || ''))),
      )
    },
    (error) => {
      console.error('subscribeToAvailableRooms error:', error)
      callback([])
    },
  )

  return unsubscribe
}

export async function ensureRoom(roomId, payload) {
  const roomRef = doc(db, 'rooms', roomId)
  const now = new Date().toISOString()

  const roomData = {
    room_name: payload.roomName ?? '',
    description: payload.description ?? null,
    access_type: payload.accessType ?? 'open',
    has_password: payload.hasPassword ?? false,
    password_hash: payload.passwordHash ?? null,
    invite_token: payload.inviteToken ?? null,
    shareable_link: payload.shareableLink ?? null,
    created_by: payload.createdBy ?? null,
    updated_at: now,
  }

  if (payload.createdAt) {
    roomData.created_at = payload.createdAt
  }

  await setDoc(roomRef, roomData, { merge: true })
  return mapRoom(roomId, roomData)
}

export function subscribeToMessages(roomId, callback) {
  const q = query(collection(db, 'messages'), where('room_id', '==', roomId))

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      callback(
        snapshot.docs
          .map((d) => mapMessage(d.id, d.data()))
          .sort((left, right) => String(left.createdAt || '').localeCompare(String(right.createdAt || ''))),
      )
    },
    (error) => {
      console.error('subscribeToMessages error:', error)
      callback([])
    },
  )

  return unsubscribe
}

export async function sendEncryptedMessage(roomId, message) {
  await addDoc(collection(db, 'messages'), {
    room_id: roomId,
    author_id: message.authorId,
    author_name: message.authorName,
    ciphertext: message.ciphertext ?? '',
    body: message.body ?? '',
    is_encrypted: message.isEncrypted ?? false,
    preview: message.preview,
    recipient_id: message.recipientId ?? null,
    recipient_name: message.recipientName ?? null,
    recipient_type: message.recipientType ?? 'everyone',
    created_at: new Date().toISOString(),
  })
}

export function subscribeToIncomingSignals(roomId, userId, callback) {
  const q = query(collection(db, 'call_signals'), where('room_id', '==', roomId))

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const incoming = snapshot.docs
        .map((d) => mapCallSignal(d.id, d.data()))
        .filter((signal) => signal.toId === userId)

      callback(incoming)
    },
    (error) => {
      console.error('subscribeToIncomingSignals error:', error)
      callback([])
    },
  )

  return unsubscribe
}

export async function sendCallSignal(roomId, fromId, toId, type, payload) {
  await addDoc(collection(db, 'call_signals'), {
    room_id: roomId,
    from_id: fromId,
    to_id: toId,
    type,
    payload,
    created_at: new Date().toISOString(),
  })
}

export async function removeCallSignal(signalId) {
  if (!signalId) {
    return
  }

  await deleteDoc(doc(db, 'call_signals', signalId))
}

export function subscribeToPresence(roomId, callback) {
  const q = query(collection(db, 'presence'), where('room_id', '==', roomId))

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      callback(snapshot.docs.map((d) => mapPresence(d.id, d.data())))
    },
    (error) => {
      console.error('subscribeToPresence error:', error)
      callback([])
    },
  )

  return unsubscribe
}

export function subscribeToAssets(_roomId, callback) {
  callback([])
  return () => {}
}

export async function updatePresence(roomId, user, status = 'active', options = {}) {
  if (!roomId || !user?.uid) {
    return
  }

  const presenceRef = doc(db, 'presence', `${roomId}_${user.uid}`)
  await setDoc(
    presenceRef,
    {
      room_id: roomId,
      user_id: user.uid,
      display_name: user.displayName || user.email || 'Anonymous',
      email: user.email || '',
      is_camera_on: options.isCameraOn ?? false,
      is_microphone_on: options.isMicrophoneOn ?? false,
      is_screen_sharing: options.isScreenSharing ?? false,
      status,
      updated_at: new Date().toISOString(),
    },
    { merge: true },
  )
}

export async function clearPresence(roomId, userId) {
  if (!roomId || !userId) {
    return
  }

  await deleteDoc(doc(db, 'presence', `${roomId}_${userId}`))
}

export async function startRoomTimer() {
  return Promise.resolve()
}

export async function resetRoomTimer() {
  return Promise.resolve()
}

export async function uploadEphemeralAsset() {
  return Promise.resolve()
}

export async function deleteAsset() {
  return Promise.resolve()
}

export async function clearRoomAssets() {
  return Promise.resolve()
}
