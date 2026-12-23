'use client'

import type { Chat } from '../lib/types'
import { useChatsQuery } from '../lib/use-chats'
import {HEARTBEAT_INTERVAL_MS} from "@/app/lib/config";
import {useEffect} from "react";
import {OnlineIndicator} from "@/app/components/onliine-indicator";
import {useNotifications} from "@/app/lib/use-notifications";
import {useQueryClient} from "@tanstack/react-query";
import {queryKeys} from "@/app/lib/query-keys";
import Image from "next/image";

type ChatListProps = {
    activeChatId: string | null
    onSelect: (chat: Chat) => void
}

export default function ChatList({ activeChatId, onSelect }: ChatListProps) {
  const queryClient = useQueryClient()
  const { data: chats, error, isError, isPending, refetch } = useChatsQuery()

  const { onLineNotification, offlineNotification } = useNotifications()



  useEffect(() => {
    if (!onLineNotification) return

    queryClient.setQueryData<Chat[]>(queryKeys.chats, (oldChats) => {
      if (!oldChats) return oldChats

      return oldChats.map((chat) => {
        if (!chat.users.some((u) => u.id === onLineNotification.from)) {
          return chat
        }

        return {
          ...chat,
          users: chat.users.map((u) =>
            u.id === onLineNotification.from
              ? {
                ...u,
                last_seen_at: new Date(onLineNotification.timestamp).toISOString(),
              }
              : u
          ),
        }
      })
    })
  }, [onLineNotification, queryClient])

  useEffect(() => {
    if (!offlineNotification) return

    queryClient.setQueryData<Chat[]>(queryKeys.chats, (oldChats) => {
      if (!oldChats) return oldChats

      return oldChats.map((chat) => {
        if (!chat.users.some((u) => u.id === offlineNotification.from)) {
          return chat
        }

        return {
          ...chat,
          users: chat.users.map((u) =>
            u.id === offlineNotification.from
              ? {
                ...u,
                // Вычитаем таймаут (или берем offlineNotification.timestamp - HEARTBEAT_INTERVAL_MS)
                last_seen_at: new Date(Date.now() - (HEARTBEAT_INTERVAL_MS + 1000)).toISOString(),
              }
              : u
          ),
        }
      })
    })
  }, [offlineNotification, queryClient])



  if (isPending) {
        return <div className='px-2 py-4 text-sm text-zinc-400'>Загрузка чатов...</div>
    }

    if (isError) {
        return (
            <div className='flex flex-col gap-2 px-2 py-4 text-sm text-red-500'>
                <span>{error instanceof Error ? error.message : 'Не удалось загрузить чаты'}</span>
                <button
                    type='button'
                    onClick={() => void refetch()}
                    className='self-start font-medium text-blue-600 hover:underline dark:text-blue-400'
                >
                    Повторить
                </button>
            </div>
        )
    }

    if (chats.length === 0) {
        return (
            <div className='px-2 py-4 text-sm text-zinc-400'>
                Чатов пока нет. Создайте новый.
            </div>
        )
    }


	const getNameChat = (chat: Chat) => {
		if (chat.type === 'chat') {
			return chat.users[0].username
		}
		return chat.name
	}


    return (
      <ul className='flex flex-col gap-1'>
        {chats.map((chat) => {
          const isActive = chat.id === activeChatId
          return (
            <li key={chat.id}>
              <button
                type='button'
                onClick={() => onSelect(chat)}
                aria-current={isActive ? 'true' : undefined}
                className={`flex w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm transition-colors relative ${
                  isActive
                    ? 'bg-foreground text-background'
                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {chat.type === 'chat' ?
                  chat.users[0].avatar ?
                    <div className="min-w-8 min-h-8 w-8 h-8 rounded-full overflow-hidden flex justify-center items-center relative">
                      <Image src={chat.users[0].avatar.url} className="object-cover" fill alt={chat.users[0].avatar.key} />
                    </div> :
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-medium uppercase ${
                      isActive
                        ? 'bg-background/20 text-background'
                        : 'bg-zinc-200 dark:bg-zinc-700'
                    }`}
                  >
                    {chat.name[0] ?? '?'}
                  </span>
                  : <span>Пока не релизовано</span>
                }
                <div className='w-full flex items-center justify-between'>
                  <div className='flex gap-1.5'>
                    <span className='min-w-0 flex-1 truncate'>{getNameChat(chat)}</span>
                    {
                      chat.type === 'chat' && <OnlineIndicator lastSeenAt={chat.users[0].last_seen_at} />
                    }
                  </div>
                  <div className='w-4 h-4 flex items-center justify-center relative'>
                    {chat.type === 'chat' ?
                      <Image src={isActive ? "people-dark.svg" : 'people-light.svg'} alt="icon-people" fill sizes="12px" /> :
                      <Image src={isActive ? "people-dark.svg" : 'people-light.svg'} alt="icon-peoples" fill sizes="12px" />
                    }
                  </div>
                </div>

                {chat.unreadCount > 0 &&
                  <div className="absolute w-4 h-4 right-0.5 top-0.5 flex items-center justify-center  bg-zinc-700 rounded-full">
                    <div className="text-[10px]/[10px] text-center">{chat.unreadCount}</div>
                  </div>
                }
              </button>
            </li>
          )
        })}
      </ul>
    )
}
