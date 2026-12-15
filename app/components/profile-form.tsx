"use client";

import { useState } from "react";

export type ProfileFormProps = {
  onSubmit: ( credentials: { username: string; name: string; avatar: File | null }, options?: { onSuccess?: () => void }) => void;
  isLoading: boolean;
  error: Error | null;
};

export function ProfileForm({ onSubmit, isLoading, error }: ProfileFormProps) {
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);



  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    onSubmit({ username: username.trim(), name: name.trim(), avatar }, {
      onSuccess: () => {
        setUsername("");
        setName("");
        setAvatar(null)
      }
    });
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    setAvatar(file)
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      <h1 className="mb-6 text-center text-2xl font-semibold">Редактирование профиля</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="username" className="text-sm font-medium">
            Имя пользователя
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
            placeholder="username"
          />
        </div>

		<div className="flex flex-col gap-1.5">
		  <label htmlFor="name" className="text-sm font-medium">
			Имя
		  </label>
		  <input
			id="name"
			name="name"
			type="text"
			autoComplete={name}
			minLength={4}
			value={name}
			onChange={(e) => setName(e.target.value)}
			className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
			placeholder="name"
		  />
		</div>

		<div className="flex flex-col gap-1.5">
			<label htmlFor="avatar" className="text-sm font-medium">
				Аватар
			</label>
      <input
        id="avatar"
        name="avatar"
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900"
      />
		</div>

        {(error && error?.message) &&  (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 rounded-lg bg-foreground px-4 py-2.5 text-sm font-medium text-background transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-200"
        >
          {isLoading ? "Загрузка..." : "Сохранить"}
        </button>
      </form>
    </div>
  );
}
