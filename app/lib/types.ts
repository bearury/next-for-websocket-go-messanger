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
  EDIT_MESSAGE: 'edit_message',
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
  NOTIFY_EDIT_MESSAGE: 'notify_edit_message',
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

export interface PayloadWsEditMessage {
  messageId: string,
  content: string,
  chatId: string,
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

export interface PayloadWsIncomingNotify{
	from: string,
  type: WSNotifyType,
  timestamp: string,
	to: {
		id: string
		type: string
	} | null
  clientId?: string,
  messageId?: string,
  content?: string,
}

export interface PayloadWsSendNotify{
  from: string,
  type: WSNotifyType,
  timestamp: number,
  to: {
    id: string
    type: string
  } | null
}

export type WsMessageIncoming =
	| { type: typeof WSTypeKey.MESSAGE; payload: PayloadWsMessage }
	| { type: typeof WSTypeKey.NOTIFY; payload: PayloadWsIncomingNotify }
	| { type: typeof WSTypeKey.PING; payload: PayloadWsHeartbeat };

export type WsMessageSend =
  | { type: typeof WSTypeKey.MESSAGE; payload: PayloadWsMessage }
  | { type: typeof WSTypeKey.NOTIFY; payload: PayloadWsSendNotify }
  | { type: typeof WSTypeKey.PING; payload: PayloadWsHeartbeat };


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


export type IncomingChatPayload = {
  id?: string
  from?: string
  content?: string
  clientId?: string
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
  updatedAt: string | null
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


export type WsConnectionStatus = 'idle' | 'connecting' | 'open' | 'closing' | 'closed' | 'error'
