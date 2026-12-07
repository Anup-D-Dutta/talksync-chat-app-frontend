import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, MicOff, VideoOff } from "lucide-react";

import Avatar from "../common/Avatar";
import StreamVideo from "./StreamVideo";
import CallControls from "./CallControls";
import useCall from "../../context/CallContext";
import useCallTimer from "../../hooks/useCallTimer";

/** Active (connecting / connected) call screen, with a minimized mode */
const VideoPlayer = () => {
    const {
        call,
        localStream,
        remoteStream,
        screenStream,
        camOn,
        remoteMedia,
        connectedAt,
    } = useCall();

    const [minimized, setMinimized] = useState(false);
    const [swapped, setSwapped] = useState(false);

    const timer = useCallTimer(connectedAt);

    /* Minimized window: drag it anywhere on the screen */
    const [pos, setPos] = useState(null); // { x, y } from the top-left; null = default corner
    const boxRef = useRef(null);
    const dragRef = useRef(null);

    const clampToScreen = (x, y) => {
        const el = boxRef.current;
        const w = el?.offsetWidth || 288;
        const h = el?.offsetHeight || 220;
        const m = 8;
        return {
            x: Math.min(Math.max(m, x), window.innerWidth - w - m),
            y: Math.min(Math.max(m, y), window.innerHeight - h - m),
        };
    };

    // Keep it on screen when the phone rotates or the window is resized
    useEffect(() => {
        const onResize = () => setPos((p) => (p ? clampToScreen(p.x, p.y) : p));
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    const dragHandlers = {
        onPointerDown: (e) => {
            if (e.button !== 0 || e.target.closest("button")) return; // buttons still work
            const r = boxRef.current.getBoundingClientRect();
            dragRef.current = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY, moved: false };
            e.currentTarget.setPointerCapture?.(e.pointerId);
        },
        onPointerMove: (e) => {
            const d = dragRef.current;
            if (!d) return;
            if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return; // a tap, not a drag
            d.moved = true;
            setPos(clampToScreen(e.clientX - d.dx, e.clientY - d.dy));
        },
        onPointerUp: () => { dragRef.current = null; },
        onPointerCancel: () => { dragRef.current = null; },
    };

    if (!call) return null;

    const peer = call.peer || {};
    const isVideo = call.type === "video";
    const connected = call.status === "connected";

    const remoteHasVideo =
        isVideo && remoteMedia.video && remoteStream?.getVideoTracks().length > 0;

    const localPreview = screenStream || localStream;
    const localHasVideo = !!screenStream || (camOn && localStream?.getVideoTracks().length > 0);

    // App minimized / network switching: the call is kept alive for up to a minute
    const reconnecting = call.peerReconnecting || call.selfReconnecting || call.mediaReconnecting;
    const status = reconnecting
        ? (call.peerReconnecting ? `Waiting for ${peer.name?.split(" ")[0] || "them"}…` : "Reconnecting…")
        : connected ? timer : "Connecting…";

    /* ------------ Minimized floating window ------------ */
    if (minimized) {
        return (
            <div
                ref={boxRef}
                {...dragHandlers}
                style={pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined}
                title="Drag to move"
                className="fixed bottom-20 right-4 z-[60] w-72 cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-zinc-900 text-white shadow-2xl ring-1 ring-white/10 animate-pop-in active:cursor-grabbing md:bottom-4"
            >
                <div className="relative aspect-video bg-zinc-950">
                    {remoteHasVideo ? (
                        <StreamVideo stream={remoteStream} className="h-full w-full object-cover" />
                    ) : (
                        <>
                            {/* keep remote audio playing */}
                            <StreamVideo stream={remoteStream} className="hidden" />
                            <div className="flex h-full items-center justify-center">
                                <Avatar src={peer.avatar} name={peer.name} size={64} />
                            </div>
                        </>
                    )}

                    <button
                        onClick={() => setMinimized(false)}
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 hover:bg-black/70"
                        title="Expand"
                    >
                        <Maximize2 size={16} />
                    </button>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{peer.name}</p>
                        <p className="text-xs tabular-nums text-emerald-400">{status}</p>
                    </div>
                    <CallControls size="sm" />
                </div>
            </div>
        );
    }

    /* ------------ Full screen ------------ */
    const mainIsRemote = !swapped;

    const renderRemote = (className) =>
        remoteHasVideo ? (
            <StreamVideo stream={remoteStream} className={`${className} object-cover`} />
        ) : (
            <div className={`${className} flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,rgba(99,102,241,0.3),transparent_65%)]`}>
                <StreamVideo stream={remoteStream} className="hidden" />
                <Avatar src={peer.avatar} name={peer.name} size={mainIsRemote ? 132 : 56} ring />
                {mainIsRemote && !isVideo && (
                    <p className="mt-4 text-zinc-400">Voice call</p>
                )}
                {mainIsRemote && isVideo && !remoteMedia.video && (
                    <p className="mt-4 flex items-center gap-2 text-zinc-400">
                        <VideoOff size={16} /> Camera is off
                    </p>
                )}
            </div>
        );

    const renderLocal = (className) =>
        localHasVideo ? (
            <StreamVideo
                stream={localPreview}
                muted
                mirror={!screenStream}
                className={`${className} ${screenStream ? "object-contain bg-black" : "object-cover"}`}
            />
        ) : (
            <div className={`${className} flex items-center justify-center bg-zinc-800`}>
                <VideoOff size={22} className="text-zinc-400" />
            </div>
        );

    return (
        <div className="fixed inset-0 z-[60] bg-zinc-950 text-white animate-fade-in">
            {/* Main view */}
            {mainIsRemote
                ? renderRemote("absolute inset-0 h-full w-full")
                : renderLocal("absolute inset-0 h-full w-full")}

            {/* Top bar */}
            <div className="absolute inset-x-0 top-0 flex items-start justify-between bg-linear-to-b from-black/70 to-transparent p-4 sm:p-6">
                <div className="flex items-center gap-3">
                    <Avatar src={peer.avatar} name={peer.name} size={44} />
                    <div>
                        <h2 className="text-lg font-semibold leading-tight">{peer.name}</h2>
                        <p className={`text-sm tabular-nums ${connected ? "text-emerald-400" : "text-zinc-300"}`}>
                            {status}
                        </p>
                    </div>
                    {!remoteMedia.audio && (
                        <span className="ml-1 flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-xs text-zinc-200">
                            <MicOff size={12} /> Muted
                        </span>
                    )}
                </div>
                <button
                    onClick={() => setMinimized(true)}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 backdrop-blur transition hover:bg-white/25"
                    title="Minimize — keep chatting"
                >
                    <Minimize2 size={20} />
                </button>
            </div>
            {/* Picture-in-picture (click to swap) */}
            {isVideo && (
                <button
                    onClick={() => setSwapped((s) => !s)}
                    title="Swap views"
                    className="absolute bottom-28 right-4 h-44 w-32 overflow-hidden rounded-2xl shadow-2xl ring-2 ring-white/20 transition hover:ring-white/50 sm:bottom-32 sm:right-6 sm:h-48 sm:w-72 sm:aspect-video"
                >
                    {mainIsRemote
                        ? renderLocal("h-full w-full")
                        : renderRemote("h-full w-full")}
                    {screenStream && mainIsRemote && (
                        <span className="absolute left-2 top-2 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold">
                            Sharing screen
                        </span>
                    )}
                </button>
            )}

            {/* Controls */}
            <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent pb-8 pt-16">
                <CallControls />
            </div>
        </div>
    );
};

export default VideoPlayer;
