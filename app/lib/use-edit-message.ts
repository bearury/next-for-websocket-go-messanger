'use client'

import {useQueryClient} from "@tanstack/react-query";
import {Chat, ChatMessage} from "@/app/lib/types";
import {queryKeys} from "@/app/lib/query-keys";
import {useCallback} from "react";

export function useEditMessage() {
  const queryClient = useQueryClient()

  const editMessage =  useCallback(
    (chatId: Chat['id'], messageId: ChatMessage['id'], content: string, timestamp: string) => {
      queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (messages) => {
        if (!messages) return []
        return messages.map((message) => {
          if (message.id !== messageId) return message

          return {...message, content, updatedAt: timestamp}
        })
      })
    },
    [queryClient],
  )

  return {editMessage}
}