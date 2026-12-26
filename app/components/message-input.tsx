"use client";

import { useEffect, useRef } from "react";
import {useMeQuery} from "@/app/lib/use-me";
import {User, WSNotifyTypeKey} from "@/app/lib/types";
import {useWs} from "@/app/components/ws-provider";

export function MessageInput({sendMessageAction,  disabled,  focusSignal, chatId, content, setContentAction, editMode, canselEditModeAction}: {
  sendMessageAction: (user: User, content: string) => void;
  disabled?: boolean;
  focusSignal?: string | null;
  chatId: string | null;
  content: string;
  setContentAction: (value: string) => void;
  editMode: boolean;
  canselEditModeAction: () => void
}) {
	const meQuery = useMeQuery()
  const { sendNotify } = useWs();
  const inputRef = useRef<HTMLInputElement>(null);
  const lastTypingSentRef = useRef<number>(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, [focusSignal]);

  // При смене чата сбрасываем таймер, чтобы в новом чате статус ушел сразу
  useEffect(() => {
    lastTypingSentRef.current = 0;
  }, [chatId]);

  useEffect(() => {
    if (editMode) {
      inputRef.current?.focus();
    }
  }, [editMode]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
		const user = meQuery.data

    const trimmed = content.trim();
    if (!trimmed || !user || disabled) return;
		sendMessageAction(user, trimmed);
    setContentAction("");
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function handleInput(value:string):void {
    setContentAction(value)

    const user = meQuery.data;
    if (!user || !chatId || !value.trim()) return;

    const now = Date.now();
    // Отправляем событие не чаще одного раза в 3 секунды
    if (now - lastTypingSentRef.current > 2000) {
      sendNotify(user, chatId, WSNotifyTypeKey.NOTIFY_TYPING);
      lastTypingSentRef.current = now;
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
    >
      <input
        ref={inputRef}
        type="text"
        value={content}
        onChange={(e) => handleInput(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="Введите сообщение..."
        className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900"
      />

      {editMode && <button
        onClick={canselEditModeAction}
	      type="button"
	      className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-200"
      >
        X
      </button>}
      <button
        type="submit"
        disabled={disabled || !content.trim()}
        className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-200"
      >
        Отправить
      </button>
    </form>
  );
}
