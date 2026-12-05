import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { formatDuration } from "../../utils/format";

// Fixed pseudo-waveform (stable per message id)
const bars = (seed = "", count = 32) => {
    let h = 0;
    for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return Array.from({ length: count }, (_, i) => {
        h = (h * 1103515245 + 12345) | 0;
        const r = ((h >>> 0) % 1000) / 1000;
        return 0.25 + 0.75 * Math.abs(Math.sin(i * 0.55 + r * 3));
    });
};

const SPEEDS = [1, 1.5, 2];

const AudioPlayer = ({ src, duration = 0, seed, own }) => {
    const audioRef = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [total, setTotal] = useState(duration || 0);
    const [speed, setSpeed] = useState(1);

    const wave = useState(() => bars(seed))[0];
    const progress = total ? Math.min(1, time / total) : 0;

    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;
        const onTime = () => setTime(audio.currentTime);
        const onMeta = () => Number.isFinite(audio.duration) && setTotal(audio.duration);
        const onEnd = () => { setPlaying(false); setTime(0); };
        audio.addEventListener("timeupdate", onTime);
        audio.addEventListener("loadedmetadata", onMeta);
        audio.addEventListener("ended", onEnd);
        return () => {
            audio.removeEventListener("timeupdate", onTime);
            audio.removeEventListener("loadedmetadata", onMeta);
            audio.removeEventListener("ended", onEnd);
        };
    }, []);

    const toggle = async () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (playing) {
            audio.pause();
            setPlaying(false);
        } else {
            // Pause any other voice message that is playing
            document.querySelectorAll("audio[data-voice]").forEach((a) => a !== audio && a.pause());
            try {
                await audio.play();
                setPlaying(true);
            } catch {
                setPlaying(false);
            }
        }
    };

    const seek = (e) => {
        const audio = audioRef.current;
        if (!audio || !total) return;
        const rect = e.currentTarget.getBoundingClientRect();
        audio.currentTime = ((e.clientX - rect.left) / rect.width) * total;
        setTime(audio.currentTime);
    };

    const cycleSpeed = () => {
        const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
        setSpeed(next);
        if (audioRef.current) audioRef.current.playbackRate = next;
    };

    return (
        <div className="flex w-64 max-w-full items-center gap-3 py-1">
            <audio ref={audioRef} src={src} preload="metadata" data-voice onPause={() => setPlaying(false)} />

            <button
                type="button"
                onClick={toggle}
                aria-label={playing ? "Pause" : "Play voice message"}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${own ? "bg-white text-indigo-600 hover:bg-indigo-50" : "bg-indigo-600 text-white hover:bg-indigo-500"}`}
            >
                {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="translate-x-px" />}
            </button>
            <div className="min-w-0 flex-1">
                <div
                    role="slider"
                    tabIndex={0}
                    aria-label="Seek"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(total)}
                    aria-valuenow={Math.round(time)}
                    onClick={seek}
                    className="flex h-8 cursor-pointer items-center gap-[2px]"
                >
                    {wave.map((h, i) => {
                        const active = i / wave.length < progress;
                        return (
                            <span
                                key={i}
                                className={`w-[3px] flex-1 rounded-full transition-colors ${active
                                    ? own ? "bg-white" : "bg-indigo-600 dark:bg-indigo-400"
                                    : own ? "bg-white/40" : "bg-zinc-300 dark:bg-zinc-600"}`}
                                style={{ height: `${h * 100}%` }}
                            />
                        );
                    })}
                </div>
                <div className={`mt-0.5 flex items-center justify-between text-[11px] tabular-nums ${own ? "text-indigo-100" : "text-zinc-500"}`}>
                    <span>{formatDuration(playing || time ? time : total)}</span>
                    <button type="button" onClick={cycleSpeed} className={`rounded-full px-1.5 font-semibold ${own ? "bg-white/20" : "bg-zinc-100 dark:bg-zinc-700"}`}>
                        {speed}×
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AudioPlayer;
