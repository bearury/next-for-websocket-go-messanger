'use client'

import {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react'
import { WsClient } from '../lib/ws-client'
import { useToken } from '../lib/use-token'
import { useMeQuery } from '@/app/lib/use-me'
import {
  Chat,
  IncomingChatPayload, PayloadWsIncomingNotify,
  User,
  WsConnectionStatus,
  WsMessageIncoming,
  WSNotifyType,
  WSNotifyTypeKey,
  WSTypeKey
} from '../lib/types'
import {useReadMessage} from "@/app/lib/use-read-message";
import {useDeliveredMessage} from "@/app/lib/use-delivered-message";
import {useRemoveMessage} from "@/app/lib/use-remove-message";
import {useAppendMessage} from "@/app/lib/use-append-message";
import {useEditMessage} from "@/app/lib/use-edit-message";

interface WsContextValue {
  clientRef: React.RefObject<WsClient | null>
	status: WsConnectionStatus
	error: Event | null
	reconnect: () => void
  sendNotify: (user: User, chatId: string, type: WSNotifyType) => boolean
  onLineNotification: PayloadWsIncomingNotify | null
  offlineNotification: PayloadWsIncomingNotify | null
  subscribeToNotify: (callback: (payload: PayloadWsIncomingNotify) => void) => () => void
  onTypingUserId: Map<string, string[]>
  subscribeToMessage: (
    callback: (payload: IncomingChatPayload) => void
  ) => () => void;
  activeChat: Chat | null
  setActiveChat: (chat: Chat | null) => void
}

const WsContext = createContext<WsContextValue | null>(null)

export function WsProvider({ children }: { children: React.ReactNode }) {
  const token = useToken()
  const meQuery = useMeQuery()
  const readMessage = useReadMessage()
  const deliveredMessage = useDeliveredMessage()
  const removeMessage = useRemoveMessage()
  const appendMessage = useAppendMessage()
  const { editMessage} = useEditMessage()

  const clientRef = useRef<WsClient | null>(null)
  const [status, setStatus] = useState<WsConnectionStatus>('idle')
  const [error, setError] = useState<Event | null>(null)
  const [activeChat, setActiveChat] = useState<Chat | null>(null)
  const activeChatRef = useRef<Chat | null>(null)
  const [offlineNotification, setOfflineNotification] = useState<PayloadWsIncomingNotify | null>(null)
  const [onLineNotification, setOnlineNotification] = useState<PayloadWsIncomingNotify | null>(null)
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

  useEffect(() => {
    activeChatRef.current = activeChat
  }, [activeChat])

  const userRef = useRef(meQuery.data)
  useEffect(() => {
    userRef.current = meQuery.data
  }, [meQuery.data])

  const handlersRef = useRef({ appendMessage, readMessage, deliveredMessage, editMessage, removeMessage })
  useEffect(() => {
    handlersRef.current = { appendMessage, readMessage, deliveredMessage, removeMessage, editMessage }
  }, [appendMessage, readMessage, deliveredMessage, removeMessage, editMessage])

  const listenersRef = useRef(new Set<(payload: PayloadWsIncomingNotify) => void>())

  const subscribeToNotify = useCallback((callback: (payload: PayloadWsIncomingNotify) => void) => {
    listenersRef.current.add(callback)
    return () => {
      listenersRef.current.delete(callback)
    }
  }, [])


  const messageListenersRef = useRef(
    new Set<(payload: IncomingChatPayload) => void>()
  );

  const subscribeToMessage = useCallback(
    (callback: (payload: IncomingChatPayload) => void) => {
      messageListenersRef.current.add(callback);

      return () => {
        messageListenersRef.current.delete(callback);
      };
    },
    []
  );
  const sendNotify = useCallback(
    (user: User, chatId: string, type: WSNotifyType) => {
      if (!clientRef.current || !chatId) return false

      return clientRef.current.sendNotify(WSTypeKey.NOTIFY, {
        type,
        from: user.id,
        timestamp: Date.now(),
        to: { id: chatId, type: 'chat' },
      })
    },
    [],
  )


  useEffect(() => {
    if (!token) return

    const ws = new WsClient(token)

    clientRef.current = ws

    const unsubscribeStatus = ws.onStatusChange((newStatus, err) => {
      setStatus(newStatus)
      if (err) setError(err)
    })

    // Подписываемся на уведомления сразу при создании ws
    const unsubscribeMessage = ws.onMessage((message: WsMessageIncoming) => {
      if (message.type === WSTypeKey.MESSAGE) {
        const payload = message.payload as IncomingChatPayload;
        console.log('📩 Новое сообщение: ',  payload, activeChatRef.current)

        if (activeChatRef.current?.id) {
          handlersRef.current.appendMessage(payload, activeChatRef.current.id, sendNotify)
        }

        messageListenersRef.current.forEach((listener) => listener(payload));

      } else if (message.type === WSTypeKey.NOTIFY) {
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

        if (payload.type === WSNotifyTypeKey.NOTIFY_DELIVERY && payload.to?.id && payload.clientId && payload.messageId) {
          handlersRef.current.deliveredMessage(payload.to.id, payload.messageId, payload.clientId)
        }

        if (payload.type === WSNotifyTypeKey.NOTIFY_TYPING && payload.to?.id) {
          handleTyping(payload.to.id, payload.from)
        }

        if (payload.type === WSNotifyTypeKey.NOTIFY_REMOVE_MESSAGE && payload.to?.id && payload.messageId) {
          handlersRef.current.removeMessage(payload.to.id, payload.messageId)
        }

        if (payload.type === WSNotifyTypeKey.NOTIFY_EDIT_MESSAGE && payload.to?.id && payload.content && payload.messageId && payload.timestamp) {
          handlersRef.current.editMessage(payload.to.id, payload.messageId, payload.content, payload.timestamp)
        }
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

      if (clientRef.current === ws) {
        clientRef.current = null
      }
    }
  }, [sendNotify, token])

  const reconnect = useCallback(() => {
    clientRef.current?.connect()
  }, [])

  const value = {
    clientRef,
    status,
    error,
    reconnect,
    sendNotify,
    onLineNotification,
    offlineNotification,
    onTypingUserId,
    subscribeToNotify,
    subscribeToMessage,
    activeChat,
    setActiveChat
  }

  return <WsContext.Provider value={value}>{children}</WsContext.Provider>
}



export function useWs() {
	const ctx = useContext(WsContext)
	if (!ctx) throw new Error('useWs должен использоваться внутри WsProvider')
	return ctx
}

