import { API_BASE_URL } from "./config";
import type {User} from "./types";

export class UserError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly responseBody?: unknown
  ) {
    super(message);
    this.name = "UserError";
  }
}

export type UserUpdateRequest = {
	name: string
	username: string
	avatar: File | null
}


async function requestUser<T>(
	token: string,
  endpoint: string,
  body: UserUpdateRequest,
  init?: RequestInit,
): Promise<T> {
  const formData = new FormData();

  (Object.keys(body) as Array<keyof UserUpdateRequest>).forEach((key) => {
    const value = body[key];
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, value instanceof Blob ? value : String(value));
    }
  });


  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "PATCH",
    headers: {
      Accept: "application/json",
		  Authorization: `Bearer ${token}`,
    },
    body: formData,
    ...init?.headers,
  });

  let data: T | null = null;

  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    data = (await response.json()) as T;
  }

  if (!data) {
    throw new UserError("Пустой ответ от сервера");
  }


  return data;
}

export function userUpdate(token: string, credentials: UserUpdateRequest): Promise<User> {
  return requestUser<User>(token, "/api/me", credentials);
}

