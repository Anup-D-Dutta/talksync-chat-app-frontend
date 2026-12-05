import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    PhoneOff,
    ScreenShare,
    ScreenShareOff,
    SwitchCamera,
} from "lucide-react";

import useCall from "../../context/CallContext";

export const ControlButton = ({ active = true, danger = false, label, onClick, children, size = "md" }) => (
    <button
        type="button"
        onClick={onClick}
        title={label}
        aria-label={label}
        className={`
            ${size === "sm" ? "h-10 w-10" : "h-14 w-14"}
            flex items-center justify-center rounded-full transition
            focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40
            ${danger
                ? "bg-red-600 text-white hover:bg-red-500"
                : active
                    ? "bg-white/15 text-white backdrop-blur hover:bg-white/25"
                    : "bg-white text-zinc-900 hover:bg-zinc-200"}
        `}
    >
        {children}
    </button>
);

const CallControls = ({ size = "md" }) => {
    const {
        call,
        micOn,
        camOn,
        sharing,
        canSwitchCamera,
        localStream,
        toggleMic,
        toggleCam,
        toggleScreenShare,
        switchCamera,
        hangUp,
    } = useCall();

    const icon = size === "sm" ? 18 : 22;
    const isVideo = call?.type === "video";
    const hasCamera = !!localStream?.getVideoTracks().length;
    const connected = call?.status === "connected" || call?.status === "connecting";

    return (
        <div className="flex items-center justify-center gap-3 sm:gap-4">
            <ControlButton size={size} active={micOn} label={micOn ? "Mute" : "Unmute"} onClick={toggleMic}>
                {micOn ? <Mic size={icon} /> : <MicOff size={icon} />}
            </ControlButton>
            {isVideo && hasCamera && (
                <ControlButton size={size} active={camOn} label={camOn ? "Turn camera off" : "Turn camera on"} onClick={toggleCam}>
                    {camOn ? <Video size={icon} /> : <VideoOff size={icon} />}
                </ControlButton>
            )}

            {isVideo && hasCamera && canSwitchCamera && size !== "sm" && (
                <ControlButton size={size} label="Switch camera" onClick={switchCamera}>
                    <SwitchCamera size={icon} />
                </ControlButton>
            )}

            {isVideo && hasCamera && connected && size !== "sm" && (
                <ControlButton
                    size={size}
                    active={!sharing}
                    label={sharing ? "Stop sharing" : "Share screen"}
                    onClick={toggleScreenShare}
                >
                    {sharing ? <ScreenShareOff size={icon} /> : <ScreenShare size={icon} />}
                </ControlButton>
            )}

            <ControlButton size={size} danger label="End call" onClick={hangUp}>
                <PhoneOff size={icon} />
            </ControlButton>
        </div>
    );
};

export default CallControls;
