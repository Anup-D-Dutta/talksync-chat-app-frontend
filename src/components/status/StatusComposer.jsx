import { useEffect, useRef, useState } from "react";
import { CaseSensitive, ImagePlus, LoaderCircle, Palette, Send, Smile, X } from "lucide-react";
import toast from "react-hot-toast";

import { postImageStatus, postTextStatus } from "../../api/status.api";
import { getErrorMessage } from "../../api/axios";
import { FONT_ORDER, STATUS_BACKGROUNDS, STATUS_FONTS, textSize } from "./statusStyles";

const QUICK_EMOJIS = ["😀", "😂", "😍", "🥳", "😎", "🔥", "❤️", "✨", "🙏", "💯", "🌸", "☕"];
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/**
 * mode: "text" | "image"
 * file: initial File for image mode
 */
const StatusComposer = ({ mode, file: initialFile, onClose, onPosted }) => {
    const [text, setText] = useState("");
    const [background, setBackground] = useState(() => Math.floor(Math.random() * STATUS_BACKGROUNDS.length));
    const [font, setFont] = useState("sans");
    const [showEmoji, setShowEmoji] = useState(false);

    const [file, setFile] = useState(initialFile || null);
    const [preview, setPreview] = useState(null);
    const [caption, setCaption] = useState("");

    const [posting, setPosting] = useState(false);
    const [progress, setProgress] = useState(null);

    const textRef = useRef(null);
    const fileRef = useRef(null);

    useEffect(() => {
        if (!file) return setPreview(null);
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    useEffect(() => {
        if (mode === "text") textRef.current?.focus();
        const onKey = (e) => e.key === "Escape" && !posting && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [mode, posting, onClose]);

    const pickFile = (f) => {
        if (!f) return;
        if (!IMAGE_TYPES.includes(f.type)) return toast.error("Choose a JPG, PNG, WEBP or GIF photo.");
        if (f.size > 10 * 1024 * 1024) return toast.error("Photo is too large (max 10 MB).");
        setFile(f);
    };

    const post = async () => {
        if (posting) return;

        try {
            setPosting(true);

            let res;

            if (mode === "text") {
                if (!text.trim()) return toast.error("Write something first.");
                res = await postTextStatus({ text: text.trim(), background, font });
            } else {
                if (!file) return toast.error("Choose a photo first.");
                setProgress(0);
                res = await postImageStatus({ file, caption: caption.trim() }, setProgress);
            }

            toast.success("Status posted · visible to friends for 24 hours", { icon: "✨" });
            onPosted?.(res.data.data);
            onClose();
        } catch (err) {
            toast.error(getErrorMessage(err, "Couldn't post your status."));
        } finally {
            setPosting(false);
            setProgress(null);
        }
    };

    const f = STATUS_FONTS[font];

    return (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-zinc-950 text-white animate-fade-in">
            <div
                className="relative flex h-full w-full max-w-md flex-col overflow-hidden md:h-[92vh] md:rounded-3xl md:shadow-2xl"
                style={{ background: mode === "text" ? STATUS_BACKGROUNDS[background] : "#000" }}
            >
                {/* Toolbar */}
                <div className="relative z-10 flex items-center justify-between p-4">
                    <button onClick={onClose} disabled={posting} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 backdrop-blur hover:bg-black/30" aria-label="Close">
                        <X size={22} />
                    </button>
                    {mode === "text" && (
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <button onClick={() => setShowEmoji((s) => !s)} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 backdrop-blur hover:bg-black/30" aria-label="Emoji">
                                    <Smile size={20} />
                                </button>
                                {showEmoji && (
                                    <div className="absolute right-0 top-12 z-20 grid w-56 grid-cols-6 gap-1 rounded-2xl bg-white p-2 shadow-xl animate-pop-in">
                                        {QUICK_EMOJIS.map((emoji) => (
                                            <button
                                                key={emoji}
                                                onClick={() => {
                                                    setText((t) => (t + emoji).slice(0, 700));
                                                    textRef.current?.focus();
                                                }}
                                                className="flex h-8 w-8 items-center justify-center rounded-lg text-xl hover:bg-zinc-100"
                                            >
                                                {emoji}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                onClick={() => setFont(FONT_ORDER[(FONT_ORDER.indexOf(font) + 1) % FONT_ORDER.length])}
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 backdrop-blur hover:bg-black/30"
                                title="Change font"
                                aria-label="Change font"
                            >
                                <CaseSensitive size={21} />
                            </button>
                            <button
                                onClick={() => setBackground((b) => (b + 1) % STATUS_BACKGROUNDS.length)}
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 backdrop-blur hover:bg-black/30"
                                title="Change color"
                                aria-label="Change color"
                            >
                                <Palette size={19} />
                            </button>
                        </div>
                    )}
                </div>
                {/* Body */}
                {mode === "text" ? (
                    <div className="flex flex-1 items-center justify-center px-8">
                        <textarea
                            ref={textRef}
                            value={text}
                            onChange={(e) => setText(e.target.value.slice(0, 700))}
                            placeholder="Type a status"
                            rows={4}
                            className="w-full resize-none bg-transparent text-center leading-snug text-white outline-none placeholder:text-white/60"
                            style={{ fontFamily: f.family, fontWeight: f.weight, fontSize: textSize(text || "Type a status") }}
                        />
                    </div>
                ) : (
                    <div className="relative flex min-h-0 flex-1 items-center justify-center">
                        {preview ? (
                            <img src={preview} alt="" className="max-h-full max-w-full object-contain" />
                        ) : (
                            <button
                                onClick={() => fileRef.current?.click()}
                                className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-white/30 px-10 py-12 text-white/80 hover:border-white/60 hover:text-white"
                            >
                                <ImagePlus size={40} />
                                Choose a photo
                            </button>
                        )}
                        <input ref={fileRef} type="file" hidden accept={IMAGE_TYPES.join(",")} onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ""; }} />
                        {preview && !posting && (
                            <button onClick={() => fileRef.current?.click()} className="absolute right-4 top-2 rounded-full bg-black/40 px-3 py-1.5 text-xs font-semibold backdrop-blur hover:bg-black/60">
                                Change photo
                            </button>
                        )}
                        {progress !== null && (
                            <div className="absolute inset-x-8 bottom-6 h-1.5 overflow-hidden rounded-full bg-white/20">
                                <div className="h-full rounded-full bg-white transition-all" style={{ width: `${progress}%` }} />
                            </div>
                        )}
                    </div>
                )}

                {/* Footer */}
                <div className="relative z-10 flex items-center gap-3 p-4">
                    {mode === "image" ? (
                        <input
                            value={caption}
                            onChange={(e) => setCaption(e.target.value.slice(0, 300))}
                            onKeyDown={(e) => e.key === "Enter" && post()}
                            placeholder="Add a caption…"
                            className="h-12 flex-1 rounded-full border border-white/20 bg-white/10 px-5 text-sm text-white outline-none backdrop-blur placeholder:text-white/60 focus:border-white/50"
                        />
                    ) : (
                        <p className="flex-1 text-xs text-white/70">{text.length}/700 · visible to your friends for 24 hours</p>
                    )}
                    <button
                        onClick={post}
                        disabled={posting || (mode === "text" ? !text.trim() : !file)}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-indigo-600 shadow-xl transition hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                        aria-label="Post status"
                    >
                        {posting ? <LoaderCircle size={20} className="animate-spin" /> : <Send size={20} />}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default StatusComposer;
