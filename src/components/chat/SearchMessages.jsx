import { useMemo, useState } from "react";
import { X } from "lucide-react";

import SearchInput from "../common/SearchInput";
import { formatDay, formatTime, isCallMessage } from "../../utils/format";

const Highlight = ({ text, query }) => {
    if (!query) return text;

    const index = text.toLowerCase().indexOf(query.toLowerCase());

    if (index === -1) return text;

    return (
        <>
            {text.slice(0, index)}
            <mark className="rounded bg-amber-200 px-0.5 text-zinc-900 dark:bg-amber-400/80">
                {text.slice(index, index + query.length)}
            </mark>
            {text.slice(index + query.length)}
        </>
    );
};

const SearchMessages = ({
    messages = [],
    onClose,
    onSelectMessage,
}) => {
    const [query, setQuery] = useState("");

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();

        if (!q) return [];

        return messages
            .filter((m) => !m.isDeleted && !isCallMessage(m) && (m.content || "").toLowerCase().includes(q))
            .reverse();
    }, [messages, query]);

    return (
        <div className="flex h-full flex-col bg-white animate-slide-in dark:bg-zinc-900">
            <div className="flex h-16 shrink-0 items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
                <button
                    onClick={onClose}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                    aria-label="Close"
                >
                    <X size={20} />
                </button>
                <h2 className="font-semibold text-zinc-900 dark:text-white">Search messages</h2>
            </div>
            <div className="p-4">
                <SearchInput value={query} onChange={setQuery} placeholder="Search in this chat" autoFocus />
            </div>
            <div className="flex-1 overflow-y-auto px-2 pb-4">
                {!query && (
                    <p className="px-4 pt-6 text-center text-sm text-zinc-500">
                        Type to search messages in this chat.
                    </p>
                )}

                {query && results.length === 0 && (
                    <p className="px-4 pt-6 text-center text-sm text-zinc-500">No messages found.</p>
                )}

                {query && results.length > 0 && (
                    <p className="px-3 pb-2 text-xs text-zinc-400">
                        {results.length} result{results.length > 1 ? "s" : ""}
                    </p>
                )}

                {results.map((message) => (
                    <button
                        key={message._id}
                        type="button"
                        onClick={() => onSelectMessage?.(message._id)}
                        className="w-full rounded-xl px-3 py-2.5 text-left transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                            <span className="truncate font-medium text-zinc-600 dark:text-zinc-300">
                                {message.sender?.name}
                            </span>
                            <span className="shrink-0">
                                {formatDay(message.createdAt)} · {formatTime(message.createdAt)}
                            </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-sm text-zinc-800 dark:text-zinc-200">
                            <Highlight text={message.content || ""} query={query.trim()} />
                        </p>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default SearchMessages;
