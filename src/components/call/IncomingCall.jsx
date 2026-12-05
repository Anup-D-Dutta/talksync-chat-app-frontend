import { Phone, PhoneOff, Video } from "lucide-react";
import Avatar from "../common/Avatar";
import useCall from "../../context/CallContext";

const IncomingCall = () => {
    const { call, acceptCall, rejectCall } = useCall();

    if (!call || call.status !== "incoming") return null;

    const isVideo = call.type === "video";
    const caller = call.peer || {};

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-zinc-950/70 backdrop-blur-md animate-fade-in" />

            <div className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-zinc-900 text-white shadow-2xl ring-1 ring-white/10 animate-pop-in">
                <div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-indigo-600/40 to-transparent" />

                <div className="relative flex flex-col items-center px-8 pb-8 pt-10">
                    <span className="mb-6 rounded-full bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-indigo-200">
                        Incoming {isVideo ? "video" : "voice"} call
                    </span>
                    <div className="relative">
                        <span className="absolute inset-0 rounded-full bg-indigo-500/40 animate-ping-slow" />
                        <span className="absolute -inset-3 rounded-full border border-indigo-400/30 animate-ping-slower" />
                        <Avatar src={caller.avatar} name={caller.name} size={112} ring />
                    </div>
                    <h2 className="mt-6 text-2xl font-semibold">{caller.name}</h2>
                    {caller.username && (
                        <p className="mt-1 text-sm text-zinc-400">@{caller.username}</p>
                    )}

                    <div className="mt-10 flex w-full items-center justify-around">
                        <button onClick={rejectCall} className="group flex flex-col items-center gap-2">
                            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 shadow-lg shadow-red-600/30 transition group-hover:scale-105 group-hover:bg-red-500">
                                <PhoneOff size={26} />
                            </span>
                            <span className="text-sm text-zinc-300">Decline</span>
                        </button>
                        <button onClick={acceptCall} className="group flex flex-col items-center gap-2">
                            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/30 transition group-hover:scale-105 group-hover:bg-emerald-400 animate-wiggle">
                                {isVideo ? <Video size={26} /> : <Phone size={26} />}
                            </span>
                            <span className="text-sm text-zinc-300">Accept</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default IncomingCall;
