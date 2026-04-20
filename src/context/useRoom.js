import { useContext } from 'react'
import { RoomContext } from './RoomContext.jsx'

export default function useRoom() {
  const context = useContext(RoomContext)

  if (!context) {
    throw new Error('useRoom must be used within RoomProvider.')
  }

  return context
}
