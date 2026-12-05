import Avatar from "../common/Avatar";
import StreamVideo from "./StreamVideo";
import CallControls from "./CallControls";
import useCall from "../../context/CallContext";

/** Outgoing call: shows your camera preview while it rings */
const CallingScreen = () => {
    const { call, localStream, camOn } = useCall();

    if (!call || call.direction !== "outgoing") return null;

    const showPreview = call.type === "video" && camOn && localStream?.getVideoTracks().length > 0;
    const statusText = call.status === "starting" ? "Starting…" : "Ringing…";

    return (
        <div className="fixed inset-0 z-[60] flex flex-col bg-zinc-950 text-white animate-fade-in">
            {showPreview && (
                <>
                    <StreamVideo
                        stream={localStream}
                        muted
                        mirror
                        className="absolute inset-0 h-full w-full object-cover opacity-60"
                    />
                    <div className="absolute inset-0 bg-linear-to-b from-zinc-950/80 via-zinc-950/30 to-zinc-950/90" />
                </>
            )}

            {!showPreview && (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(99,102,241,0.35),transparent_60%)]" />
            )}

            <div className="relative flex flex-1 flex-col items-center justify-center px-6">
                <div className="relative">
                    <span className="absolute inset-0 rounded-full bg-indigo-500/30 animate-ping-slow" />
                    <Avatar src={call.peer?.avatar} name={call.peer?.name} size={120} ring />
                </div>
                <h1 className="mt-6 text-3xl font-semibold">{call.peer?.name}</h1>
                <p className="mt-2 flex items-center gap-2 text-zinc-300">
                    <span className="inline-flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-300 [animation-delay:-0.3s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-300 [animation-delay:-0.15s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-zinc-300" />
                    </span>
                    {statusText}
                </p>
                <p className="mt-1 text-sm text-zinc-400">
                    {call.type === "video" ? "Video call" : "Voice call"}
                </p>
            </div>
            <div className="relative pb-12 pt-6">
                <CallControls />
            </div>
        </div>
    );
};

export default CallingScreen;
