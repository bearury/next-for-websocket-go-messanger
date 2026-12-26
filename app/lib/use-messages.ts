'use client'

import {type QueryClient, useQuery, useQueryClient} from '@tanstack/react-query'
import {useCallback, useEffect, useRef} from 'react'
import {queryKeys} from './query-keys'
import {
  ChatMessage, PayloadWsEditMessage,
  PayloadWsMessage, PayloadWsRemoveMessage, TypePayloadWsRemoveMessage,
  User,
  WSTypeKey,
} from './types'
import {useToken} from './use-token'
import {fetchMessages} from "@/app/lib/messages-client";
import {useWs} from "@/app/components/ws-provider";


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

function editMessage(
  queryClient: QueryClient,
  chatId: string,
  messageId: string,
  content: string,
): void {
  queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (prev) => {
    if (prev) {
      return prev.map(message => {
        if (message.id === messageId) {
          return {...message, content}
        }
        return message
      })
    }
    return []
  })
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
	const { clientRef, status, error, reconnect } = useWs()
	const queryClient = useQueryClient()

	const activeChatIdRef = useRef(activeChatId)


  const { data: messages = [] } = useMessagesQuery(activeChatId)


	useEffect(() => {
		activeChatIdRef.current = activeChatId
	}, [activeChatId])


	const sendMessage = useCallback(
		(user: User, content: string) => {
			const chatId = activeChatIdRef.current
			if (!clientRef.current || !chatId) return false

      const uuid = crypto.randomUUID()

			const payload: PayloadWsMessage = {
        clientId: uuid,
				content,
				from: user.username,
				to: { id: chatId, type: 'chat' },
			}
			const sent = clientRef.current.send(WSTypeKey.MESSAGE, payload)

			if (sent) {
				appendMessage(queryClient, chatId, {
					id: uuid,
					userId: user.id,
					userName: user.name ?? '',
					chatId,
					content,
					createdAt: new Date().toISOString(),
          updatedAt: null,
          isDelivered: false, // для собеседника поля не важны
          isRead: false, // для собеседника поля не важны
          isDeletedServer: false, // для собеседника поля не важны
				})
			}

			return sent
		},
		[clientRef, queryClient],
	)

  const sendEditMessage = useCallback(
    (messageId: string, content: string) => {
      const chatId = activeChatIdRef.current
      if (!clientRef.current || !chatId) return false

      const payload: PayloadWsEditMessage = {
        messageId,
        content,
        chatId
      }

      const sent = clientRef.current.send(WSTypeKey.EDIT_MESSAGE, payload)

      if (sent) {
        editMessage(queryClient, chatId, messageId, content)
      }

      return sent
    },
    [clientRef, queryClient],
  )

  const sendRemoveMessage = useCallback(
    (messageId: string, type: TypePayloadWsRemoveMessage) => {
      const chatId = activeChatIdRef.current
      if (!clientRef.current || !chatId) return false

      const payload: PayloadWsRemoveMessage = {
        messageId,
        chatId,
        type
      }

      const sent = clientRef.current.send(WSTypeKey.REMOVE_MESSAGE, payload)

      if (sent) {
        removeMessage(queryClient, chatId, messageId)
      }

      return sent
    },
    [clientRef, queryClient],
  )

	return { messages, status, error, sendMessage, sendRemoveMessage, sendEditMessage, reconnect }
}
