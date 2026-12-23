'use client'

import {useQueryClient} from "@tanstack/react-query";
import {Chat, ChatMessage} from "@/app/lib/types";
import {queryKeys} from "@/app/lib/query-keys";

export function useReadMessage() {
  const queryClient = useQueryClient()

  return (chatId: Chat['id']) => {
    queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (messages) => {
      if (!messages) return undefined
      return messages.map((message) => {
        if (message.chatId !== chatId) return message
        return {...message, isRead: true}
      })
    })
  }
}
