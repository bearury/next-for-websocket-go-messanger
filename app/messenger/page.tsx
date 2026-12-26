'use client'

import {useCallback, useMemo, useState} from 'react'
import { ConnectionStatus } from '@/app/components/connection-status'
import { MessageInput } from '@/app/components/message-input'
import { MessageList } from '@/app/components/message-list'
import { ProtectedRoute } from '@/app/components/protected-route'
import { useAuth } from '@/app/lib/use-auth'
import { useMessages } from '@/app/lib/use-messages'
import {Chat, ChatMessage, User} from '@/app/lib/types'
import Sidebar from '../components/sidebar'
import {useMeQuery} from "@/app/lib/use-me";
import Image from "next/image";
import Link from "next/link";
import {useNotifications} from "@/app/lib/use-notifications";
import {useWs} from "@/app/components/ws-provider";

function MessengerContent() {
  const { logout } = useAuth()
	const meQuery = useMeQuery()
  const {activeChat, setActiveChat} = useWs()
  const [content, setContent] = useState("");
  const [editMessage, setEditMessage] = useState<ChatMessage | null>(null);
  const { messages, status, sendMessage, sendEditMessage, reconnect } = useMessages(activeChat?.id ?? null)
  const { onTypingUserId } = useNotifications()

  const isConnected = status === 'open'

  function handleChangeActiveChat(chat: Chat): void {
    setActiveChat(chat)
  }

  const typingUserName = useMemo(() => {
    if (!activeChat) return [];

    const typingIds = onTypingUserId.get(activeChat.id);
    if (!typingIds?.length) return [];

    return activeChat.users
      .filter((user) => typingIds.includes(user.id))
      .map((user) => user.username);
  }, [activeChat, onTypingUserId]);

  const handleSetIsEditMessage = useCallback((message:ChatMessage) => {
    setEditMessage(message)
    setContent(message.content)
  }, [])

  const handleSendMessage = useCallback((user: User, content: string) => {
    if (editMessage) {
      sendEditMessage(editMessage.id, content)
    } else {
      sendMessage(user, content)
    }
    setEditMessage(null)
  }, [editMessage, sendEditMessage, sendMessage])

  const handleCanselEditMode = useCallback(() => {
    setEditMessage(null)
    setContent('')
  }, [])

  return (
      <div className='flex h-screen flex-col bg-background'>
        <header className='flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800'>
          <h1 className='text-lg font-semibold flex gap-4'>
            Мессенджер{activeChat ? ` — ${activeChat.name}` : ''}

            <div className="flex items-center gap-4">
              {!!typingUserName.length && <span className="text-xs text-zinc-500">Печатает...</span>}
              {typingUserName.map(userName => (
                <span key={userName} className="text-xs text-zinc-500">{userName}</span>
              ))}
            </div>
          </h1>

          <ConnectionStatus status={status} onReconnect={reconnect} />

          <div className="flex gap-4 items-center justify-between">
            <Link href="/profile" className="flex items-center gap-4 justify-between">
              <span className="text-xs">{meQuery.data?.name}</span>
              {meQuery.data?.avatar?.url &&
                <div className="w-6 h-6 rounded-full overflow-hidden">
                <Image src={meQuery.data.avatar.url} alt={meQuery.data.avatar.key} width="100" height="100" />
                </div>
              }
            </Link>

            <button
              type='button'
              onClick={logout}
              className='text-sm font-medium text-red-600 hover:underline dark:text-red-400'
            >
              Выйти
            </button>
          </div>
        </header>

        <div className='flex flex-1 overflow-hidden'>
          <Sidebar activeChatId={activeChat?.id ?? null} onSelectChat={handleChangeActiveChat} />

          <div className='flex min-w-0 flex-1 flex-col'>
            <MessageList setIsEditMessageAction={handleSetIsEditMessage} messages={messages} activeChat={activeChat} />
            <MessageInput
              editMode={!!editMessage}
              canselEditModeAction={handleCanselEditMode}
              content={content}
              setContentAction={setContent}
              chatId={activeChat?.id ?? null}
              sendMessageAction={handleSendMessage}
              disabled={!isConnected || activeChat === null}
              focusSignal={activeChat?.id ?? null}
            />
          </div>
        </div>
      </div>
  )
}

export default function MessengerPage() {
    return (
        <ProtectedRoute>
            <MessengerContent />
        </ProtectedRoute>
    )
}
