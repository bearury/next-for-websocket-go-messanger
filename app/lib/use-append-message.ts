'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { queryKeys } from './query-keys'
import {ChatMessage, IncomingChatPayload, User, WSNotifyType, WSNotifyTypeKey} from './types'
import { useChatsQuery } from './use-chats'
import { useIncrementUnreadCountLocalChat } from './use-increment-unread-count-chat'
import { useMeQuery } from './use-me'

export function useAppendMessage() {
  const queryClient = useQueryClient()
  const { data: chats, refetch } = useChatsQuery()
  const incrementUnreadCount = useIncrementUnreadCountLocalChat()
  const meQuery = useMeQuery()

  return useCallback(
    (
      payload: IncomingChatPayload,
      activeChatId: string | null,
      sendNotify: (user: User, chatId: string, type: WSNotifyType) => boolean,
    ) => {
      const chatExists = chats?.some((c) => c.id === payload.to?.id)
      if (!chatExists) {
        refetch()
      }

      if (activeChatId && payload.to?.id === activeChatId) {

        queryClient.setQueryData<ChatMessage[]>(
          queryKeys.messages(activeChatId),
          (prev) => {
            const list = prev ?? []
            if (list.some((item) => item.id === payload.clientId)) return list

            return [
              ...list,
              {
                id: payload.clientId ?? '',
                userId: payload.from ?? 'unknown',
                userName: payload.from ?? 'unknown',
                chatId: activeChatId,
                content: payload.content ?? '',
                createdAt: payload.timestamp ?? new Date().toISOString(),
                isDelivered: false,
                isRead: false,
                isDeletedServer: false,
              },
            ]
          },
        )

        if (meQuery.data) {
          sendNotify(meQuery.data, activeChatId, WSNotifyTypeKey.NOTIFY_READ)
        }
      } else if (payload.to?.id) {
        incrementUnreadCount(payload.to.id)
      }
    },
    [chats, refetch, queryClient, meQuery.data, incrementUnreadCount],
  )
}
