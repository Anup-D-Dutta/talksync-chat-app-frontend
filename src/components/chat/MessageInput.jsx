import { useEffect, useRef, useState } from "react";
import {
    ImagePlus,
    LoaderCircle,
    Mic,
    Pencil,
    Reply,
    Send,
    Smile,
    Trash2,
    X,
} from "lucide-react";
import toast from "react-hot-toast";

import { editMessage, sendMediaMessage, sendMessage } from "../../api/message.api";
import { getErrorMessage } from "../../api/axios";
import socket from "../../socket/socket";
import { SOCKET_EVENTS } from "../../socket/events";
import useSettings from "../../context/SettingsContext";
import useVoiceRecorder from "../../hooks/useVoiceRecorder";
import { formatBytes, formatDuration } from "../../utils/format";

const EMOJIS = [
    "😀", "😂", "🤣", "😊", "😍", "🥰", "😘", "😎",
    "🤔", "😅", "😢", "😭", "😡", "🥳", "😴", "🤯",
    "👍", "👎", "👏", "🙏", "💪", "🤝", "👋", "✌️",
    "❤️", "🔥", "✨", "🎉", "💯", "✅", "❌", "👀",
];

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const MessageInput = ({
    chat,
    composer,
    onCancelComposer,
    onMessageSent,
    onMessageEdited,
    droppedFile,
    onDroppedFileHandled,
}) => {
    const { settings } = useSettings();
    const recorder = useVoiceRecorder();

    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [attachment, setAttachment] = useState(null); // { file, preview }
    const [progress, setProgress] = useState(null);

    const textareaRef = useRef(null);
    const fileInputRef = useRef(null);
    const typingTimeout = useRef(null);
    const isTypingRef = useRef(false);
    const emojiRef = useRef(null);

    const editing = composer?.mode === "edit";
    const replying = composer?.mode === "reply";

    const stopTyping = () => {
        clearTimeout(typingTimeout.current);
        if (isTypingRef.current && chat) {
            socket.emit(SOCKET_EVENTS.STOP_TYPING, chat._id);
        }
        isTypingRef.current = false;
    };

    const clearAttachment = () => {
        setAttachment((a) => {
            if (a?.preview) URL.revokeObjectURL(a.preview);
            return null;
        });
    };

    const pickImage = (file) => {
        if (!file) return;

        if (!IMAGE_TYPES.includes(file.type)) {
            toast.error("Only JPG, PNG, WEBP or GIF photos.");
            return;
        }

        if (file.size > MAX_IMAGE_BYTES) {
            toast.error("Photo is too large (max 10 MB).");
            return;
        }

        if (editing) onCancelComposer?.();

        clearAttachment();
        setAttachment({ file, preview: URL.createObjectURL(file) });
        setTimeout(() => textareaRef.current?.focus(), 0);
    };

    // Reset when switching chats
    useEffect(() => {
        setMessage("");
        setShowEmoji(false);
        clearAttachment();
        if (recorder.recording) recorder.cancel();
        return stopTyping;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chat?._id]);

    // Photo dropped on the conversation
    useEffect(() => {
        if (droppedFile) {
            pickImage(droppedFile);
            onDroppedFileHandled?.();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [droppedFile]);

    // Prefill when editing, focus when replying
    useEffect(() => {
        if (editing) setMessage(composer.message.content || "");
        if (composer) textareaRef.current?.focus();
    }, [composer, editing]);

    // Auto-grow textarea
    useEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }, [message]);

    // Close emoji picker on outside click
    useEffect(() => {
        if (!showEmoji) return;
        const onDown = (e) => {
            if (emojiRef.current && !emojiRef.current.contains(e.target)) setShowEmoji(false);
        };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [showEmoji]);

    async function handleSend() {
        const text = message.trim();

        if (sending || !chat) return;
        if (!text && !attachment) return;

        try {
            setSending(true);
            stopTyping();

            if (attachment) {
                setProgress(0);

                const res = await sendMediaMessage({
                    chatId: chat._id,
                    file: attachment.file,
                    content: text,
                    replyTo: replying ? composer.message._id : undefined,
                }, setProgress);

                onMessageSent?.(res.data.data);
                clearAttachment();
            } else if (editing) {
                if (text !== composer.message.content) {
                    const res = await editMessage(composer.message._id, text);
                    onMessageEdited?.(res.data.data);
                }
            } else {
                const res = await sendMessage({
                    chatId: chat._id,
                    content: text,
                    replyTo: replying ? composer.message._id : undefined,
                });

                onMessageSent?.(res.data.data);
            }

            setMessage("");
            onCancelComposer?.();
        } catch (err) {
            toast.error(getErrorMessage(err, "Message not sent."));
        } finally {
            setSending(false);
            setProgress(null);
            textareaRef.current?.focus();
        }
    }

    async function startRecording() {
        try {
            stopTyping();
            await recorder.start();
        } catch (err) {
            toast.error(
                err?.name === "NotAllowedError"
                    ? "Allow microphone access to record voice messages."
                    : err?.message || "Couldn't start recording."
            );
        }
    }

    async function sendVoice() {
        const result = await recorder.stop();

        if (!result || result.duration < 0.8 || !result.blob.size) {
            toast("Hold on — that recording was too short.", { icon: "🎤" });
            return;
        }

        const ext = result.mimeType.includes("ogg") ? "ogg" : result.mimeType.includes("mp4") ? "m4a" : "webm";

        try {
            setSending(true);
            setProgress(0);
            const res = await sendMediaMessage({
                chatId: chat._id,
                file: result.blob,
                fileName: `voice-message.${ext}`,
                duration: result.duration,
                replyTo: replying ? composer.message._id : undefined,
            }, setProgress);
            onMessageSent?.(res.data.data);
            onCancelComposer?.();
        } catch (err) {
            toast.error(getErrorMessage(err, "Voice message not sent."));
        } finally {
            setSending(false);
            setProgress(null);
        }
    }

    function handleKeyDown(e) {
        const sendKey = settings.enterToSend
            ? e.key === "Enter" && !e.shiftKey
            : e.key === "Enter" && (e.ctrlKey || e.metaKey);

        if (sendKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            handleSend();
        }

        if (e.key === "Escape") {
            if (attachment) clearAttachment();
            else if (composer) {
                setMessage("");
                onCancelComposer?.();
            }
        }
    }

    function handleChange(e) {
        setMessage(e.target.value);

        if (!chat) return;

        if (!isTypingRef.current) {
            isTypingRef.current = true;
            socket.emit(SOCKET_EVENTS.TYPING, chat._id);
        }

        clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(stopTyping, 1500);
    }

    // Paste a screenshot straight into the chat
    function handlePaste(e) {
        const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
        if (file) {
            e.preventDefault();
            pickImage(file);
        }
    }

    function insertEmoji(emoji) {
        const el = textareaRef.current;

        if (!el) {
            setMessage((m) => m + emoji);
            return;
        }

        const start = el.selectionStart ?? message.length;
        const end = el.selectionEnd ?? message.length;
        const next = message.slice(0, start) + emoji + message.slice(end);

        setMessage(next);

        requestAnimationFrame(() => {
            el.focus();
            el.selectionStart = el.selectionEnd = start + emoji.length;
        });
    }

    const showMic = !message.trim() && !attachment && !editing && recorder.supported;

    /* ---------------- Recording bar ---------------- */
    if (recorder.recording) {
        return (
            <div className="shrink-0 border-t border-zinc-200 bg-white px-3 py-3 sm:px-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={recorder.cancel}
                        className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                        aria-label="Discard recording"
                    >
                        <Trash2 size={20} />
                    </button>
                    <div className="flex h-11 flex-1 items-center gap-3 rounded-2xl bg-zinc-100 px-4 dark:bg-zinc-800">
                        <span className="relative flex h-3 w-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
                        </span>
                        <span className="font-semibold tabular-nums text-zinc-900 dark:text-white">{formatDuration(recorder.seconds)}</span>
                        <div className="flex h-6 flex-1 items-center gap-[3px] overflow-hidden" aria-hidden="true">
                            {Array.from({ length: 28 }, (_, i) => (
                                <span
                                    key={i}
                                    className="w-[3px] flex-1 rounded-full bg-indigo-500/70 transition-all duration-150"
                                    style={{ height: `${Math.max(12, Math.min(100, recorder.level * 100 * (0.5 + Math.abs(Math.sin(i * 1.7 + recorder.seconds)))))}%` }}
                                />
                            ))}
                        </div>
                        <span className="hidden text-xs text-zinc-500 sm:block">max {Math.round(recorder.maxSeconds / 60)} min</span>
                    </div>
                    <button
                        type="button"
                        onClick={sendVoice}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-95"
                        aria-label="Send voice message"
                    >
                        <Send size={18} className="translate-x-px" />
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="shrink-0 border-t border-zinc-200 bg-white/90 px-3 py-3 backdrop-blur sm:px-4 dark:border-zinc-800 dark:bg-zinc-900/90">
            {composer && (
                <div className="mb-2 flex items-center gap-3 rounded-xl bg-zinc-100 px-3 py-2 animate-pop-in dark:bg-zinc-800">
                    <div className="text-indigo-600 dark:text-indigo-400">
                        {editing ? <Pencil size={16} /> : <Reply size={16} />}
                    </div>
                    <div className="min-w-0 flex-1 border-l-2 border-indigo-500 pl-3">
                        <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                            {editing ? "Edit message" : `Replying to ${composer.message.sender?.name || ""}`}
                        </p>
                        <p className="truncate text-sm text-zinc-600 dark:text-zinc-300">
                            {composer.message.type === "image" ? "📷 Photo" : composer.message.type === "audio" ? "🎤 Voice message" : composer.message.content}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            if (editing) setMessage("");
                            onCancelComposer?.();
                        }}
                        className="rounded-full p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-700 dark:hover:text-white"
                        aria-label="Cancel"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {attachment && (
                <div className="mb-2 flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-2 shadow-sm animate-pop-in dark:border-zinc-700 dark:bg-zinc-800">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-700">
                        <img src={attachment.preview} alt="" className="h-full w-full object-cover" />
                        {progress !== null && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-bold text-white">
                                {progress}%
                            </div>
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-white">{attachment.file.name || "Photo"}</p>
                        <p className="text-xs text-zinc-500">{formatBytes(attachment.file.size)} · add a caption below (optional)</p>
                        {progress !== null && (
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-700">
                                <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={clearAttachment}
                        disabled={sending}
                        className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 dark:hover:bg-zinc-700 dark:hover:text-white"
                        aria-label="Remove photo"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="flex items-end gap-1.5 sm:gap-2">
                <div ref={emojiRef} className="relative">
                    <button
                        type="button"
                        onClick={() => setShowEmoji((s) => !s)}
                        className={`flex h-11 w-11 items-center justify-center rounded-full transition ${showEmoji
                            ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
                            : "text-zinc-500 hover:bg-zinc-100 hover:text-indigo-600 dark:text-zinc-400 dark:hover:bg-zinc-800"
                            }`}
                        aria-label="Emoji"
                    >
                        <Smile size={22} />
                    </button>
                    {showEmoji && (
                        <div className="absolute bottom-14 left-0 z-30 grid w-72 grid-cols-8 gap-1 rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl animate-pop-in dark:border-zinc-700 dark:bg-zinc-900">
                            {EMOJIS.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => insertEmoji(emoji)}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-xl transition hover:scale-110 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                {!editing && (
                    <>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept={IMAGE_TYPES.join(",")}
                            hidden
                            onChange={(e) => {
                                pickImage(e.target.files?.[0]);
                                e.target.value = "";
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 transition hover:bg-zinc-100 hover:text-indigo-600 dark:text-zinc-400 dark:hover:bg-zinc-800"
                            aria-label="Send a photo"
                            title="Send a photo (or paste / drag one in)"
                        >
                            <ImagePlus size={21} />
                        </button>
                    </>
                )}

                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={message}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder={attachment ? "Add a caption…" : "Type a message"}
                    maxLength={5000}
                    className="max-h-36 min-h-11 flex-1 resize-none rounded-2xl border border-transparent bg-zinc-100 px-4 py-2.5 text-[15px] leading-6 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:bg-zinc-800 dark:text-white dark:focus:bg-zinc-900"
                />

                {showMic ? (
                    <button
                        type="button"
                        onClick={startRecording}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-95"
                        aria-label="Record voice message"
                        title="Record a voice message"
                    >
                        <Mic size={19} />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleSend}
                        disabled={sending || (!message.trim() && !attachment)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
                        aria-label={editing ? "Save" : "Send"}
                    >
                        {sending
                            ? <LoaderCircle size={18} className="animate-spin" />
                            : editing ? <Pencil size={18} /> : <Send size={18} className="translate-x-px" />}
                    </button>
                )}
            </div>
            {!settings.enterToSend && (
                <p className="mt-1.5 pl-2 text-[11px] text-zinc-400">Press Ctrl + Enter to send</p>
            )}
        </div>
    );
};

export default MessageInput;
