'use client'

import {useQueryClient} from "@tanstack/react-query";
import {Chat, ChatMessage} from "@/app/lib/types";
import {queryKeys} from "@/app/lib/query-keys";
import {useCallback} from "react";

export function useRemoveMessage() {
  const queryClient = useQueryClient()

  return useCallback(
    (chatId: Chat['id'], messageId: ChatMessage['id']) => {
      queryClient.setQueryData<ChatMessage[]>(queryKeys.messages(chatId), (messages) => {
        if (!messages) return undefined
        return messages.filter((message) => message.id !== messageId)
      })
    },
    [queryClient],
  )
}