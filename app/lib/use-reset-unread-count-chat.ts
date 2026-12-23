'use client'

import {useQueryClient} from "@tanstack/react-query";
import {Chat} from "@/app/lib/types";
import {queryKeys} from "@/app/lib/query-keys";

export function useResetUnreadCountLocalChat() {
  const queryClient = useQueryClient()

  return (chatId: Chat['id']) => {
    queryClient.setQueryData<Chat[]>(queryKeys.chats, (chats) => {
      if (!chats) return undefined

      return chats.map((chat) => {
        if (chat.id !== chatId) return chat
        return {...chat, unreadCount: 0}
      })
    })
  }
}
