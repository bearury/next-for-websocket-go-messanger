import {useState} from "react";
import {HEARTBEAT_INTERVAL_MS} from "@/app/lib/config";

export function OnlineIndicator({ lastSeenAt }: { lastSeenAt?: string }) {
	const [now] = useState(() => Date.now());

	const isOnline = lastSeenAt
		? new Date(lastSeenAt).getTime() + HEARTBEAT_INTERVAL_MS > now
		: false;

	return (
		<span
			className={`w-2 h-2 rounded-full ${
				isOnline ? 'bg-green-400' : 'bg-gray-400'
			}`}
		/>
	);
}
