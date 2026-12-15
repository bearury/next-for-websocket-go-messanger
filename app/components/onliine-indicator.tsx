import {useEffect, useState} from "react";
import {HEARTBEAT_INTERVAL_MS} from "@/app/lib/config";

export function OnlineIndicator({ lastSeenAt }: { lastSeenAt?: string }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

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
