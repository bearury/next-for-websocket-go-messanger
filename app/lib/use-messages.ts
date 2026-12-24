'use client'

import {type QueryClient, useQuery, useQueryClient} from '@tanstack/react-query'
import {useCallback, useEffect, useRef} from 'react'
import {queryKeys} from './query-keys'
import {
  ChatMessage,
  IncomingChatPayload,
  PayloadWsMessage, PayloadWsRemoveMessage, TypePayloadWsRemoveMessage,
  User,
  WSNotifyTypeKey,
  WSTypeKey,
} from './types'
import {useToken} from './use-token'
import {fetchMessages} from "@/app/lib/messages-client";
import {useChatsQuery} from "@/app/lib/use-chats";
import {useWs} from "@/app/components/ws-provider";
import {useIncrementUnreadCountLocalChat} from "@/app/lib/use-increment-unread-count-chat";
import {useNotifications} from "@/app/lib/use-notifications";
import {useMeQuery} from "@/app/lib/use-me";

function appendMessage(
    queryClient: QueryClient,
    chatId: string,
    message: ChatMessage,
): void {
    queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (prev) => [
        ...(prev ?? []),
        message,
    ])
}

function removeMessage(
  queryClient: QueryClient,
  chatId: string,
  messageId: string,
): void {
  queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (prev) => {
    if (prev) {
      return prev.filter(message => message.id !== messageId)
    }
    return []
  })
}

/**
 * Сообщения живут в кеше TanStack Query по ключу чата.
 * У бэкенда нет ручки истории, поэтому queryFn отдаёт пустой список,
 * а данные приходят из WebSocket.
 */
export function useMessagesQuery(chatId: string | null) {
	const token = useToken()

	return useQuery({
		queryKey: queryKeys.messages(chatId ?? 'none'),
		queryFn: () => {
			if (!token) throw new Error('Требуется авторизация')
			return fetchMessages(token, chatId)
		},
		enabled: chatId !== null,
    staleTime: 0,
    refetchOnMount: 'always', // принудительно перезапрашивает даже при возврате на закэшированный ключ
    gcTime: 60 * 60 * 1000,
	})
}

export function useMessages(activeChatId: string | null) {
	const { client, status, error, subscribeToMessage } = useWs()
	const meQuery= useMeQuery()
	const queryClient = useQueryClient()
	const { data: chats, refetch } = useChatsQuery()
	const activeChatIdRef = useRef(activeChatId)
  const incrementUnreadCount = useIncrementUnreadCountLocalChat()
  const { sendNotify } = useNotifications()

  const { data: messages = [] } = useMessagesQuery(activeChatId)


	useEffect(() => {
		activeChatIdRef.current = activeChatId
	}, [activeChatId])

	useEffect(() => {
		if (!client) return

		return subscribeToMessage((payload: IncomingChatPayload) => {
			const chatExists = chats?.some((c) => c.id === payload.to?.id)
			if (!chatExists) {
				refetch()
			}


			const chatId = activeChatIdRef.current
			if (chatId && payload.to?.id === chatId) {
        appendMessage(queryClient, chatId, {
          id: payload.id ?? crypto.randomUUID(),
          userId: payload.from ?? 'unknown',
          userName: payload.from ?? 'unknown',
          chatId,
          content: payload.content ?? '',
          createdAt: payload.timestamp ?? new Date().toISOString(),
          isDelivered: false,
          isRead: false,
          isDeletedServer: false,
        })
        // ОТправляем уведомление о прочтении сообщения
        const currentUser = meQuery.data
        if (currentUser) {
          sendNotify(currentUser,chatId, WSNotifyTypeKey.NOTIFY_READ)
        }
      } else {
        if (payload.to) {
          incrementUnreadCount(payload.to.id)
        }
      }
		})
	}, [client, queryClient, chats, refetch, incrementUnreadCount, meQuery.data, sendNotify, subscribeToMessage])

	const sendMessage = useCallback(
		(user: User, content: string) => {
			const chatId = activeChatIdRef.current
			if (!client || !chatId) return false

      const uuid = crypto.randomUUID()

			const payload: PayloadWsMessage = {
        clientId: uuid,
				content,
				from: user.username,
				to: { id: chatId, type: 'chat' },
			}
			const sent = client.send(WSTypeKey.MESSAGE, payload)

			if (sent) {
				appendMessage(queryClient, chatId, {
					id: uuid,
					userId: user.id,
					userName: user.name ?? '',
					chatId,
					content,
					createdAt: new Date().toISOString(),
          isDelivered: false, // для собеседника поля не важны
          isRead: false, // для собеседника поля не важны
          isDeletedServer: false, // для собеседника поля не важны
				})
			}

			return sent
		},
		[client, queryClient],
	)

  const sendRemoveMessage = useCallback(
    (messageId: string, type: TypePayloadWsRemoveMessage) => {
      const chatId = activeChatIdRef.current
      if (!client || !chatId) return false

      const payload: PayloadWsRemoveMessage = {
        messageId,
        chatId,
        type
      }


      const sent = client.send(WSTypeKey.REMOVE_MESSAGE, payload)

      console.log('[154] 🐬: ', sent)

      if (sent) {
        removeMessage(queryClient, chatId, messageId)
      }

      return sent
    },
    [client, queryClient],
  )

	return { messages, status, error, sendMessage, sendRemoveMessage }
}
