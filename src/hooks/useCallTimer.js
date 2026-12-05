import { useEffect, useState } from "react";
import { formatDuration } from "../utils/format";

/** Live "mm:ss" since `startedAt` (ms timestamp) */
export default function useCallTimer(startedAt) {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!startedAt) return;

        const id = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(id);
    }, [startedAt]);

    return startedAt ? formatDuration((now - startedAt) / 1000) : "00:00";
}
