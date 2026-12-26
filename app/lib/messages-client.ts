import { API_BASE_URL } from "./config";
import type {ChatMessage, ChatMessageDto} from "./types";

export class ApiError extends Error {
    constructor(
        message: string,
        public readonly status?: number,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

async function authorizedRequest(
    token: string,
    endpoint: string,
    init?: RequestInit,
): Promise<ChatMessageDto[]> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
            ...init?.headers,
        },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        const message =
            typeof data?.message === "string"
                ? data.message
                : typeof data?.error === "string"
                    ? data.error
                    : `HTTP ${response.status}`;
        throw new ApiError(message, response.status);
    }

    return data;
}

function mapMessageDtoToChatMessage(dto: ChatMessageDto): ChatMessage {
  return {
    id: dto.id,
    chatId: dto.chatId,
    userId: dto.userId,
    userName: dto.userName ?? 'Unknown',
    content: dto.content,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    isDelivered: Boolean(dto.isDelivered),
    isRead: Boolean(dto.isRead),
    isDeletedServer: true
  };
}

export async function fetchMessages(token: string, chatId: string | null): Promise<ChatMessage[]> {
  const responseMessages = await authorizedRequest(token, `/api/chats/${chatId}/messages`)


  if (!Array.isArray(responseMessages)) {
    return [];
  }

  return responseMessages.map(mapMessageDtoToChatMessage)
}
