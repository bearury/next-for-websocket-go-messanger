'use client'

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { WsClient } from '../lib/ws-client'
import { useToken } from '../lib/use-token'
import { useMeQuery } from '@/app/lib/use-me'
import { WsConnectionStatus, WSNotifyTypeKey, WSTypeKey } from '../lib/types'

interface WsContextValue {
	client: WsClient | null
	status: WsConnectionStatus
	error: Event | null
	reconnect: () => void
}

const WsContext = createContext<WsContextValue | null>(null)

export function WsProvider({ children }: { children: React.ReactNode }) {
	const token = useToken()
	const meQuery = useMeQuery()
	const [client, setClient] = useState<WsClient | null>(null)
	const [status, setStatus] = useState<WsConnectionStatus>('idle')
	const [error, setError] = useState<Event | null>(null)

	// Храним актуального юзера в ref, чтобы не пересоздавать сокет при обновлении профиля
	const userRef = useRef(meQuery.data)
	useEffect(() => {
		userRef.current = meQuery.data
	}, [meQuery.data])

	useEffect(() => {
		if (!token) return

		const ws = new WsClient(token)
		setClient(ws)

		const unsubscribeStatus = ws.onStatusChange((newStatus, err) => {
			setStatus(newStatus)
			if (err) setError(err)
		})

		ws.connect()

		return () => {
			if (userRef.current) {
				ws.sendNotify(WSTypeKey.NOTIFY, {
					notify: WSNotifyTypeKey.NOTIFY_OFFLINE,
					from: userRef.current.id,
					to: { id: '', type: 'offline' },
				})
			}
			unsubscribeStatus()
			ws.dispose()
			setClient(null)
		}
	}, [token])

	const reconnect = () => client?.connect()

	return (
		<WsContext.Provider value={{ client, status, error, reconnect }}>
			{children}
		</WsContext.Provider>
)
}

export function useWs() {
	const ctx = useContext(WsContext)
	if (!ctx) throw new Error('useWs должен использоваться внутри WsProvider')
	return ctx
}
