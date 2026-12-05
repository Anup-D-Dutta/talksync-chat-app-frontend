import { MessageCircle, Phone, Video } from "lucide-react";
import Avatar from "../common/Avatar";

const ActionButton = ({ title, onClick, children, disabled }) => (
    <button
        type="button"
        title={title}
        aria-label={title}
        disabled={disabled}
        onClick={(e) => {
            e.stopPropagation();
            onClick?.();
        }}
        className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-400"
    >
        {children}
    </button>
);

const FriendCard = ({
    friend,
    online,
    inCall,
    onClick,
    onCall,
}) => (
    <div
        role="button"
        tabIndex={0}
        onClick={() => onClick?.(friend)}
        onKeyDown={(e) => e.key === "Enter" && onClick?.(friend)}
        className="group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
    >
        <Avatar src={friend.avatar?.url} name={friend.name} size={46} online={online} />

        <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold text-zinc-900 dark:text-white">{friend.name}</h3>
            <p className="truncate text-sm text-zinc-500">
                {online ? <span className="text-emerald-600 dark:text-emerald-400">Online</span> : `@${friend.username}`}
            </p>
        </div>
        <div className="flex opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <ActionButton title="Message" onClick={() => onClick?.(friend)}>
                <MessageCircle size={18} />
            </ActionButton>
            <ActionButton title="Voice call" disabled={inCall} onClick={() => onCall?.(friend, "audio")}>
                <Phone size={17} />
            </ActionButton>
            <ActionButton title="Video call" disabled={inCall} onClick={() => onCall?.(friend, "video")}>
                <Video size={18} />
            </ActionButton>
        </div>
    </div>
);

export default FriendCard;
