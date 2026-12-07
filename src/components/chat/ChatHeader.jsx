import { useState } from "react";
import { ArrowLeft, EllipsisVertical, Phone, Search, Video } from "lucide-react";

import useAuth from "../../hooks/useAuth";
import Avatar from "../common/Avatar";
import ChatMenu from "./ChatMenu";
import { getChatAvatar, getChatTitle, lastSeenText } from "../../utils/format";

const HeaderButton = ({ title, onClick, children, disabled, trigger }) => (
    <button
        type="button"
        data-menu-trigger={trigger ? "" : undefined}
        title={title}
        aria-label={title}
        disabled={disabled}
        onClick={(e) => {
            e.stopPropagation();
            onClick?.();
        }}
        className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-indigo-400"
    >
        {children}
    </button>
);

const ChatHeader = ({
    chat,
    typing,
    online,
    lastSeen,
    inCall,
    onBack,
    onVideoCall,
    onVoiceCall,
    onShowProfile,
    onSearch,
    onCloseChat,
    onClearChat,
    onDeleteChat,
}) => {
    const { user } = useAuth();
    const [showMenu, setShowMenu] = useState(false);

    if (!chat) return null;

    const name = getChatTitle(chat, user?._id);
    const avatar = getChatAvatar(chat, user?._id);
    const canCall = !chat.isGroupChat;

    const status = typing
        ? <span className="font-medium text-indigo-600 dark:text-indigo-400">typing…</span>
        : chat.isGroupChat
            ? <span>{chat.members?.length} members</span>
            : online
                ? <span className="text-emerald-600 dark:text-emerald-400">Online</span>
                : <span>{lastSeenText(lastSeen)}</span>;

    const runAndClose = (fn) => () => {
        setShowMenu(false);
        fn?.();
    };

    return (
        <header className="relative z-20 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-zinc-200 bg-white/80 px-2 backdrop-blur sm:px-4 dark:border-zinc-800 dark:bg-zinc-900/80">
            <div className="flex min-w-0 items-center gap-1">
                <button
                    type="button"
                    onClick={onBack}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100 md:hidden dark:text-zinc-300 dark:hover:bg-zinc-800"
                    aria-label="Back"
                >
                    <ArrowLeft size={20} />
                </button>
                <button
                    type="button"
                    onClick={onShowProfile}
                    className="flex min-w-0 items-center gap-3 rounded-xl px-2 py-1.5 text-left transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                    <Avatar src={avatar} name={name} size={40} online={online} />
                    <div className="min-w-0">
                        <h2 className="truncate font-semibold leading-tight text-zinc-900 dark:text-white">
                            {name}
                        </h2>
                        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{status}</p>
                    </div>
                </button>
            </div>
            <div className="flex shrink-0 items-center">
                {canCall && (
                    <>
                        <HeaderButton title={inCall ? "You're already in a call" : "Voice call"} onClick={onVoiceCall} disabled={inCall}>
                            <Phone size={19} />
                        </HeaderButton>
                        <HeaderButton title={inCall ? "You're already in a call" : "Video call"} onClick={onVideoCall} disabled={inCall}>
                            <Video size={21} />
                        </HeaderButton>
                    </>
                )}

                {/* On phones, search lives in the ⋮ menu to save space */}
                <span className="hidden md:flex">
                    <HeaderButton title="Search messages" onClick={onSearch}>
                        <Search size={19} />
                    </HeaderButton>
                </span>
                <HeaderButton title="More" trigger onClick={() => setShowMenu((s) => !s)}>
                    <EllipsisVertical size={19} />
                </HeaderButton>
            </div>
            {showMenu && (
                <ChatMenu
                    onDismiss={() => setShowMenu(false)}
                    onInfo={runAndClose(onShowProfile)}
                    onSearch={runAndClose(onSearch)}
                    onClose={runAndClose(onCloseChat)}
                    onClear={runAndClose(onClearChat)}
                    onDelete={runAndClose(onDeleteChat)}
                />
            )}
        </header>
    );
};

export default ChatHeader;
