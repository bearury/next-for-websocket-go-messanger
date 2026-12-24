export type SignInRequest = {
    username: string
    password: string
}

export type SignUpRequest = {
    username: string
    password: string
}

export type AuthResponse = {
    [key: string]: unknown
    token?: string
    accessToken?: string
}

export const WSTypeKey = {
	MESSAGE: 'message',
  REMOVE_MESSAGE: 'remove_message',
	NOTIFY: 'notify',
	PING: 'ping'
} as const;

export type WSType = (typeof WSTypeKey)[keyof typeof WSTypeKey]

export const WSNotifyTypeKey = {
	NOTIFY_DELIVERY: 'notify_delivery',
	NOTIFY_READ: 'notify_read',
	NOTIFY_OFFLINE: 'notify_offline',
	NOTIFY_ONLINE: 'notify_online',
  NOTIFY_TYPING: 'notify_typing',
  NOTIFY_REMOVE_MESSAGE: 'notify_remove_message',
}

export type WSNotifyType = (typeof WSNotifyTypeKey)[keyof typeof WSNotifyTypeKey]

export interface PayloadWsMessage {
  clientId: string,
	content: string,
	from: string,
	to: {
		id: string
		type: string
	}
}

export type TypePayloadWsRemoveMessage = "all" | "me"

export interface PayloadWsRemoveMessage {
  messageId: string,
  chatId: string,
  type: "all" | "me",
}

export interface PayloadWsHeartbeat {
	timestamp: number,
}

export interface PayloadWsNotify{
	from: string,
  type: WSNotifyType,
  timestamp: number,
	to: {
		id: string
		type: string
	} | null
  clientId?: string,
  messageId?: string
}

export type WsMessage =
	| { type: typeof WSTypeKey.MESSAGE; payload: PayloadWsMessage }
	| { type: typeof WSTypeKey.NOTIFY; payload: PayloadWsNotify }
	| { type: typeof WSTypeKey.PING; payload: PayloadWsHeartbeat };

export type OutgoingChatPayload = {
    content: string
    to?: string
    chat_id?: string
}

export interface UserAvatar {
	id: string
	key: string
	url: string
}

export type User = {
  id: string
  username: string
	last_seen_at: string
  name: string | null
	avatar: UserAvatar | null
}

export type CreateChatRequest = {
  name: string
  type: 'chat'
  userIds: string[]
}

export type CreateChatBodyRequest = {
  name: string
  type: 'chat'
  users: User[]
}

export type IncomingChatPayload = {
  id?: string
  from?: string
  content?: string
  timestamp?: string
  to?: {
    id: string,
    type: string
  }
}

export type ChatMessageDto = {
  id: string
  userId: string
  userName: string
  chatId: string
  content: string
  createdAt: string
  isDelivered: boolean
  isRead: boolean
}

export interface ChatMessage extends ChatMessageDto {
  isDeletedServer: boolean
}

export type Chat = {
  id: string
  name: string
  type: 'chat' | 'chain' | 'group'
  unreadCount: number
  creatorId: string,
	users: User[]
}

export type ChatCreateResponse = {
  id: string
  name: string
  type: 'chat' | 'chain' | 'group'
  creatorId: string,
}

export type WsConnectionStatus = 'idle' | 'connecting' | 'open' | 'closing' | 'closed' | 'error'
