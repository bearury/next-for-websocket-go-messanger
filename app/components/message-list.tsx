"use client";

import {useEffect, useLayoutEffect, useRef, useState} from "react";
import type {Chat, ChatMessage} from "@/app/lib/types";
import {useMeQuery} from "@/app/lib/use-me";
import Image from "next/image";
import {toast} from "sonner";
import {useMessages} from "@/app/lib/use-messages";


export function MessageList({
                              messages,
                              activeChat,
                              setIsEditMessageAction
}: {
  messages: ChatMessage[];
  activeChat: Chat | null;
  setIsEditMessageAction: (message: ChatMessage) => void
}) {
  const bottomRef = useRef<HTMLDivElement>(null);
	const meQuery = useMeQuery()
  const {sendRemoveMessage} = useMessages(activeChat?.id ?? null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    message: ChatMessage;
  } | null>(null);

  const handleContextMenu = (
    e: React.MouseEvent,
    message: ChatMessage
  ) => {
    e.preventDefault();
    e.stopPropagation();

    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      message,
    });
  };


  useLayoutEffect(() => {
    if (!contextMenu || !menuRef.current) return;

    const menu = menuRef.current;
    const rect = menu.getBoundingClientRect();

    const padding = 8; // отступ от границы экрана
    const offset = 12; // сдвиг от курсора

    let x = contextMenu.x + offset;
    let y = contextMenu.y + offset;

    // Выход за правую границу
    if (x + rect.width > window.innerWidth - padding) {
      x = window.innerWidth - rect.width - offset;
    }

    // Выход за нижнюю границу
    if (y + rect.height > window.innerHeight - padding) {
      y = window.innerHeight - rect.height - offset;
    }

    // Защита от выхода за левую и верхнюю границы
    x = Math.max(padding, x);
    y = Math.max(padding, y);

    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
  }, [contextMenu]);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };

    window.addEventListener("click", closeMenu);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("click", closeMenu);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);


  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);


  if (!activeChat) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
        Выберите чат, чтобы начать переписку
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
        Нет сообщений. Напишите первое!
      </div>
    );
  }

  const handleCopyMessage = (messageContent: string) => {
    navigator.clipboard.writeText(messageContent);
    toast.info('Скопировано')
    setContextMenu(null);
  }

  const handleRemoveMessage = (messageId: string) => {
    sendRemoveMessage(messageId, 'all')
    toast.error('Удалено')
    setContextMenu(null);
  }

  const handleEditMessage = (message: ChatMessage) => {
    setIsEditMessageAction(message)
    setContextMenu(null);
  }


  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
      {messages.map((message) => (
        <div
          key={message.id}
          onContextMenu={(e) => handleContextMenu(e, message)}
          className={`flex max-w-[80%] min-w-50 flex-col rounded-2xl px-4 py-2 text-sm ${
            meQuery.data?.id === message.userId
              ? "self-end rounded-br-none bg-foreground text-background"
              : "self-start rounded-bl-none bg-zinc-100 dark:bg-zinc-800"
          }`}
        >
          <span className="text-xs opacity-70">{meQuery.data?.id === message.userId ? '' : message.userName}</span>
          <p className="whitespace-pre-wrap wrap-break-word">{message.content}</p>
          <div className="flex items-center justify-end gap-2">
            {message.updatedAt && <span className="mt-1 self-end text-[10px] opacity-60">Ред</span>}
            <span className="mt-1 self-end text-[10px] opacity-60">
              {message.updatedAt ?
                new Date(message.updatedAt).toLocaleString() :
                new Date(message.createdAt).toLocaleTimeString()
              }
            </span>
            {meQuery.data?.id === message.userId &&
              <div className="w-4 h-4 flex items-center justify-center relative opacity-50">
                <Image src={message.isDeletedServer ? message.isRead ? "two-arrow.svg" : 'one-arrow.svg' : 'time.svg'} fill sizes="12px" alt="arrow-icon" />
              </div>
            }
          </div>

        </div>
      ))}
      <div ref={bottomRef} />

      {contextMenu && (
        <div
          ref={menuRef}
          className="fixed z-50 min-w-48 rounded-lg border bg-white p-1 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
          }}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
        >
          <button
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
            onClick={() => handleCopyMessage(contextMenu.message.content)}
          >
            Копировать
          </button>

          {contextMenu.message.userId === meQuery.data?.id && (
            <>
              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
                onClick={() => handleEditMessage(contextMenu.message)}
              >
                Редактировать
              </button>

              <button
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
                onClick={() => handleRemoveMessage(contextMenu.message.id)}
              >
                Удалить
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
