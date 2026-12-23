import {useEffect, useRef} from 'react'
import {useWs} from "@/app/components/ws-provider";


export function useNotifications(onNotify?: (payload: unknown) => void) {
  const { subscribeToNotify, sendNotify, onLineNotification, offlineNotification, onTypingUserId } = useWs()

  const onNotifyRef = useRef(onNotify)
  useEffect(() => {
    onNotifyRef.current = onNotify
  }, [onNotify])

  useEffect(() => {
    if (!onNotify) return

    return subscribeToNotify((payload) => {
      onNotifyRef.current?.(payload)
    })
  }, [onNotify, subscribeToNotify])

  return { sendNotify, onLineNotification, offlineNotification, onTypingUserId }
}
