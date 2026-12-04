import { useCallback, useEffect } from 'react'
import { User, WsMessage, WSNotifyType, WSTypeKey } from './types'
import {useWs} from "@/app/components/ws-provider";

export function useNotifications(onNotify?: (payload: unknown) => void) {
	const { client } = useWs()

	useEffect(() => {
		if (!client) return

		return client.onMessage((message: WsMessage) => {
			if (message.type === WSTypeKey.NOTIFY) {
				console.log('Новое оповещение:', message.payload)
				onNotify?.(message.payload)
			}
		})
	}, [client, onNotify])

	const sendNotify = useCallback(
		(user: User, chatId: string, notify: WSNotifyType) => {
			if (!client || !chatId) return false

			return client.sendNotify(WSTypeKey.NOTIFY, {
				notify,
				from: user.username,
				to: { id: chatId, type: 'chat' },
			})
		},
		[client],
	)

	return { sendNotify }
}
