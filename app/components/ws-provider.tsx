'use client'

import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react'
import { WsClient } from '../lib/ws-client'
import { useToken } from '../lib/use-token'
import { useMeQuery } from '@/app/lib/use-me'
import {
  PayloadWsNotify,
  User,
  WsConnectionStatus,
  WsMessage,
  WSNotifyType,
  WSNotifyTypeKey,
  WSTypeKey
} from '../lib/types'
import {useReadMessage} from "@/app/lib/use-read-message";
import {useDeliveredMessage} from "@/app/lib/use-delivered-message";

interface WsContextValue {
	client: WsClient | null
	status: WsConnectionStatus
	error: Event | null
	reconnect: () => void
  sendNotify: (user: User, chatId: string, type: WSNotifyType) => boolean
  onLineNotification: PayloadWsNotify | null
  offlineNotification: PayloadWsNotify | null
  subscribeToNotify: (callback: (payload: PayloadWsNotify) => void) => () => void
  onTypingUserId: Map<string, string[]>
}

const WsContext = createContext<WsContextValue | null>(null)

export function WsProvider({ children }: { children: React.ReactNode }) {
  const token = useToken()
  const meQuery = useMeQuery()
  const readMessage = useReadMessage()
  const deliveredMessage = useDeliveredMessage()

  const [client, setClient] = useState<WsClient | null>(null)
  const [status, setStatus] = useState<WsConnectionStatus>('idle')
  const [error, setError] = useState<Event | null>(null)
  const [offlineNotification, setOfflineNotification] = useState<PayloadWsNotify | null>(null)
  const [onLineNotification, setOnlineNotification] = useState<PayloadWsNotify | null>(null)
  const [onTypingUserId, setOnTypingUserId] = useState<Map<string, string[]>>(new Map)

  // Рядом со стейтом:
  // Ключ — составной, например `${chatId}:${userId}`
  const typingTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  // Не забудьте очистить все таймеры при размонтировании компонента:
  useEffect(() => {
    const timers = typingTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const userRef = useRef(meQuery.data)
  useEffect(() => {
    userRef.current = meQuery.data
  }, [meQuery.data])

  const handlersRef = useRef({ readMessage, deliveredMessage })
  useEffect(() => {
    handlersRef.current = { readMessage, deliveredMessage }
  }, [readMessage, deliveredMessage])

  const listenersRef = useRef(new Set<(payload: PayloadWsNotify) => void>())

  const subscribeToNotify = useCallback((callback: (payload: PayloadWsNotify) => void) => {
    listenersRef.current.add(callback)
    return () => {
      listenersRef.current.delete(callback)
    }
  }, [])

  useEffect(() => {
    if (!token) return

    const ws = new WsClient(token)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClient(ws)

    const unsubscribeStatus = ws.onStatusChange((newStatus, err) => {
      setStatus(newStatus)
      if (err) setError(err)
    })

    // Подписываемся на уведомления сразу при создании ws
    const unsubscribeMessage = ws.onMessage((message: WsMessage) => {
      if (message.type !== WSTypeKey.NOTIFY) return

      const payload = message.payload
      console.log('🔔 Новое оповещение: ', payload)

      listenersRef.current.forEach((listener) => listener(payload))

      if (payload.type === WSNotifyTypeKey.NOTIFY_ONLINE) {
        setOnlineNotification(payload)
        setOfflineNotification(null)
      }

      if (payload.type === WSNotifyTypeKey.NOTIFY_OFFLINE) {
        setOnlineNotification(null)
        setOfflineNotification(payload)
      }

      if (payload.type === WSNotifyTypeKey.NOTIFY_READ && payload.to?.id) {
        handlersRef.current.readMessage(payload.to.id)
      }

      if (payload.type === WSNotifyTypeKey.NOTIFY_DELIVERY && payload.to?.id && payload.clientId) {
        handlersRef.current.deliveredMessage(payload.to.id, payload.clientId)
      }

      if (payload.type === WSNotifyTypeKey.NOTIFY_TYPING && payload.to?.id) {
        handleTyping(payload.to.id, payload.from)
      }
    })

    function handleTyping(chatId: string, userId: string) {
      const timerKey = `${chatId}:${userId}`;

      // 1. Добавляем пользователя в стейт (если его там ещё нет)
      setOnTypingUserId((prev) => {
        const currentUsers = prev.get(chatId) ?? [];
        if (currentUsers.includes(userId)) return prev;

        const next = new Map(prev);
        next.set(chatId, [...currentUsers, userId]);
        return next;
      });

      // 2. Сбрасываем предыдущий таймер, если пользователь продолжает печатать
      const existingTimer = typingTimersRef.current.get(timerKey);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // 3. Ставим новый таймер на удаление через 3 секунды
      const timer = setTimeout(() => {
        setOnTypingUserId((prev) => {
          const currentUsers = prev.get(chatId);
          if (!currentUsers) return prev;

          const filtered = currentUsers.filter((id) => id !== userId);
          const next = new Map(prev);

          if (filtered.length > 0) {
            next.set(chatId, filtered);
          } else {
            next.delete(chatId); // удаляем ключ чата, если никого не осталось
          }

          return next;
        });

        typingTimersRef.current.delete(timerKey);
      }, 4000);

      typingTimersRef.current.set(timerKey, timer);
    }

    ws.connect()

    return () => {
      unsubscribeStatus()
      unsubscribeMessage()
      ws.dispose()
      setClient(null)
    }
  }, [token])

  const reconnect = useCallback(() => client?.connect(), [client])

  const sendNotify = useCallback(
    (user: User, chatId: string, type: WSNotifyType) => {
      if (!client || !chatId) return false

      return client.sendNotify(WSTypeKey.NOTIFY, {
        type,
        from: user.id,
        timestamp: Date.now(),
        to: { id: chatId, type: 'chat' },
      })
    },
    [client],
  )

  const value = useMemo(
    () => ({
      client,
      status,
      error,
      reconnect,
      sendNotify,
      onLineNotification,
      offlineNotification,
      onTypingUserId,
      subscribeToNotify,
    }),
    [
      client,
      status,
      error,
      reconnect,
      sendNotify,
      onLineNotification,
      offlineNotification,
      onTypingUserId,
      subscribeToNotify,
    ],
  )

  return <WsContext.Provider value={value}>{children}</WsContext.Provider>
}



export function useWs() {
	const ctx = useContext(WsContext)
	if (!ctx) throw new Error('useWs должен использоваться внутри WsProvider')
	return ctx
}

