'use client'

import {useQueryClient} from "@tanstack/react-query";
import {Chat, ChatMessage} from "@/app/lib/types";
import {queryKeys} from "@/app/lib/query-keys";

export function useDeliveredMessage() {
  const queryClient = useQueryClient()

  return (chatId: Chat['id'], messageId: ChatMessage['id']) => {
    queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (messages) => {
      if (!messages) return undefined
      return messages.map((message) => {
        if (message.chatId !== chatId) return message
        if (message.id !== messageId) return message
        return {...message, isDeletedServer: true}
      })
    })
  }
}
