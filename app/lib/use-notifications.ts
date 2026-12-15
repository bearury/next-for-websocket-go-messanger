import {useCallback, useEffect, useRef, useState} from 'react'
import {PayloadWsNotify, User, WsMessage, WSNotifyType, WSNotifyTypeKey, WSTypeKey} from './types'
import {useWs} from "@/app/components/ws-provider";

export function useNotifications(onNotify?: (payload: unknown) => void) {
  const { client } = useWs()
  const [offlineNotification, setOfflineNotification] = useState<PayloadWsNotify | null>()
  const [onLineNotification, setOnlineNotification] = useState<PayloadWsNotify | null>()

  // Храним актуальную ссылку на колбэк без пересоздания подписки
  const onNotifyRef = useRef(onNotify)
  useEffect(() => {
    onNotifyRef.current = onNotify
  }, [onNotify])

  useEffect(() => {
    if (!client) return

    return client.onMessage((message: WsMessage) => {
      if (message.type === WSTypeKey.NOTIFY) {
        console.log('Новое оповещение:', message.payload)
        onNotifyRef.current?.(message.payload)

        if (message.payload.type === WSNotifyTypeKey.NOTIFY_ONLINE) {
          setOnlineNotification(message.payload)
          setOfflineNotification(null)
        }

        if (message.payload.type === WSNotifyTypeKey.NOTIFY_OFFLINE) {
          setOnlineNotification(null)
          setOfflineNotification(message.payload)
        }
      }
    })
  }, [client]) // Переподписка только при смене client

  const sendNotify = useCallback(
    (user: User, chatId: string, type: WSNotifyType) => {
      if (!client || !chatId) return false

      return client.sendNotify(WSTypeKey.NOTIFY, {
        type,
        from: user.id,
        timestamp: Date.parse(new Date().toISOString()),
        to: { id: chatId, type: 'chat' },
      })
    },
    [client],
  )

  return { sendNotify, onLineNotification, offlineNotification }
}
