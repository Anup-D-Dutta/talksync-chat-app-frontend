import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import toast from "react-hot-toast";

import socket from "../socket/socket";
import { SOCKET_EVENTS } from "../socket/events";
import useAuth from "../hooks/useAuth";
import { showDesktopNotification } from "../utils/notify";

const CallContext = createContext(null);

/**
 * STUN finds the public address. For users on different networks
 * (mobile data, strict NAT, office Wi-Fi) you also need a TURN server:
 * set VITE_TURN_URL, VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL in .env
 */
const buildIceServers = () => {
    const servers = [
        { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] },
    ];

    const turnUrl = import.meta.env.VITE_TURN_URL;

    if (turnUrl) {
        servers.push({
            urls: turnUrl.split(",").map((u) => u.trim()),
            username: import.meta.env.VITE_TURN_USERNAME,
            credential: import.meta.env.VITE_TURN_CREDENTIAL,
        });
    }

    return servers;
};

const ICE_SERVERS = buildIceServers();

/* Simple ringtone using Web Audio (no audio files needed) */

function createTone(kind) {
    let ctx;
    let interval;

    const beep = () => {
        if (!ctx) return;

        const now = ctx.currentTime;
        const freqs = kind === "incoming" ? [523.25, 659.25] : [440, 480];
        const pulses = kind === "incoming" ? [0, 0.35] : [0];

        pulses.forEach((offset) => {
            freqs.forEach((freq) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.frequency.value = freq;
                osc.type = "sine";
                gain.gain.setValueAtTime(0.0001, now + offset);
                gain.gain.exponentialRampToValueAtTime(0.08, now + offset + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + (kind === "incoming" ? 0.3 : 1.2));
                osc.connect(gain).connect(ctx.destination);
                osc.start(now + offset);
                osc.stop(now + offset + 1.3);
            });
        });
    };

    return {
        start() {
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                ctx = new AudioCtx();
                beep();
                interval = setInterval(beep, kind === "incoming" ? 2000 : 3000);
            } catch {
                /* autoplay blocked – ignore */
            }
        },
        stop() {
            clearInterval(interval);
            ctx?.close().catch(() => { });
            ctx = null;
        },
    };
}

async function getMedia(type) {
    if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
            "Camera and microphone need a secure connection. Open the app on https:// or http://localhost."
        );
    }

    const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };

    if (type === "audio") {
        return { stream: await navigator.mediaDevices.getUserMedia({ audio }), videoFallback: false };
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio,
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: "user",
            },
        });

        return { stream, videoFallback: false };
    } catch (err) {
        // Permission denied → don't silently fall back
        if (err.name === "NotAllowedError") throw err;

        // No camera / camera busy → continue with audio only
        const stream = await navigator.mediaDevices.getUserMedia({ audio });

        return { stream, videoFallback: true };
    }
}

const mediaErrorMessage = (err) => {
    if (err?.name === "NotAllowedError") {
        return "Permission denied. Allow camera/microphone access in your browser.";
    }

    if (err?.name === "NotFoundError") {
        return "No microphone or camera found.";
    }

    if (err?.name === "NotReadableError") {
        return "Your camera or microphone is being used by another app.";
    }

    return err?.message || "Could not access camera/microphone.";
};

export function CallProvider({ children }) {
    const { user } = useAuth();

    /**
     * call = {
     *   callId, chatId, type: "video" | "audio",
     *   direction: "outgoing" | "incoming",
     *   status: "starting" | "ringing" | "incoming" | "connecting" | "connected",
     *   peer: { _id, name, avatar }
     * }
     */
    const [call, setCall] = useState(null);
    const [localStream, setLocalStream] = useState(null);
    const [remoteStream, setRemoteStream] = useState(null);
    const [screenStream, setScreenStream] = useState(null);
    const [micOn, setMicOn] = useState(true);
    const [camOn, setCamOn] = useState(true);
    const [remoteMedia, setRemoteMedia] = useState({ audio: true, video: true });
    const [connectedAt, setConnectedAt] = useState(null);
    const [canSwitchCamera, setCanSwitchCamera] = useState(false);

    const callRef = useRef(null);
    const pcRef = useRef(null);
    const localStreamRef = useRef(null);
    const screenTrackRef = useRef(null);
    const pendingIceRef = useRef([]);
    const toneRef = useRef(null);
    const mediaFailTimerRef = useRef(null);

    const updateCall = useCallback((patch) => {
        callRef.current = patch === null ? null : { ...(callRef.current || {}), ...patch };
        setCall(callRef.current);
    }, []);

    const playTone = (kind) => {
        toneRef.current?.stop();
        toneRef.current = createTone(kind);
        toneRef.current.start();
    };

    const stopTone = () => {
        toneRef.current?.stop();
        toneRef.current = null;
    };

    const cleanup = useCallback(() => {
        stopTone();
        clearTimeout(mediaFailTimerRef.current);

        localStreamRef.current?.getTracks().forEach((t) => t.stop());
        screenTrackRef.current?.stop();

        if (pcRef.current) {
            pcRef.current.ontrack = null;
            pcRef.current.onicecandidate = null;
            pcRef.current.onconnectionstatechange = null;
            pcRef.current.close();
        }

        pcRef.current = null;
        localStreamRef.current = null;
        screenTrackRef.current = null;
        pendingIceRef.current = [];

        setLocalStream(null);
        setRemoteStream(null);
        setScreenStream(null);
        setMicOn(true);
        setCamOn(true);
        setRemoteMedia({ audio: true, video: true });
        setConnectedAt(null);
        updateCall(null);
    }, [updateCall]);

    const emitMediaState = (audio, video) => {
        const c = callRef.current;
        if (c?.callId) {
            socket.emit(SOCKET_EVENTS.CALL_MEDIA_STATE, { callId: c.callId, audio, video });
        }
    };

    const attachLocalStream = async (stream) => {
        localStreamRef.current = stream;
        setLocalStream(stream);

        const hasVideo = stream.getVideoTracks().length > 0;
        setCamOn(hasVideo);
        setMicOn(true);

        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            setCanSwitchCamera(devices.filter((d) => d.kind === "videoinput").length > 1);
        } catch {
            setCanSwitchCamera(false);
        }
    };

    const flushPendingIce = async () => {
        const pc = pcRef.current;

        if (!pc) return;

        const queued = pendingIceRef.current;
        pendingIceRef.current = [];

        for (const candidate of queued) {
            try {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
            } catch (err) {
                console.warn("ICE candidate error:", err);
            }
        }
    };

    const createPeerConnection = () => {
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

        pc.onicecandidate = ({ candidate }) => {
            const c = callRef.current;

            if (candidate && c?.callId) {
                socket.emit(SOCKET_EVENTS.ICE_CANDIDATE, { callId: c.callId, candidate });
            }
        };

        pc.ontrack = (event) => {
            const [stream] = event.streams;

            if (stream) {
                setRemoteStream(stream);
            } else {
                setRemoteStream((prev) => {
                    const next = new MediaStream(prev ? prev.getTracks() : []);
                    next.addTrack(event.track);
                    return next;
                });
            }
        };

        pc.onconnectionstatechange = () => {
            const state = pc.connectionState;

            if (state === "connected") {
                clearTimeout(mediaFailTimerRef.current);
                if (callRef.current?.status !== "connected") {
                    updateCall({ status: "connected", mediaReconnecting: false });
                    setConnectedAt(Date.now());
                } else if (callRef.current?.mediaReconnecting) {
                    updateCall({ mediaReconnecting: false });
                }
            }

            // Lost the video/audio link (app minimized, network switched…):
            // try to repair it instead of hanging up straight away
            if (state === "disconnected" || state === "failed") {
                updateCall({ mediaReconnecting: true });
                if (state === "failed") restartIceRef.current();

                clearTimeout(mediaFailTimerRef.current);
                mediaFailTimerRef.current = setTimeout(() => {
                    if (pcRef.current === pc && pc.connectionState !== "connected") {
                        toast.error("Connection lost. If this keeps happening, a TURN server may be needed for this network.");
                        hangUpRef.current();
                    }
                }, 30 * 1000);
            }
        };

        localStreamRef.current?.getTracks().forEach((track) => {
            pc.addTrack(track, localStreamRef.current);
        });

        pcRef.current = pc;

        return pc;
    };

    /* ---------------- Public actions ---------------- */

    const startCall = async ({ peer, chatId, type = "video" }) => {
        if (callRef.current) {
            toast.error("You are already in a call.");
            return;
        }

        if (!peer?._id || !chatId) return;

        if (!socket.connected) {
            toast.error("You are offline. Check your connection.");
            return;
        }

        updateCall({
            callId: null,
            chatId,
            type,
            direction: "outgoing",
            status: "starting",
            peer: {
                _id: peer._id,
                name: peer.name,
                avatar: peer.avatar?.url ?? peer.avatar ?? null,
            },
        });

        let media;

        try {
            media = await getMedia(type);
        } catch (err) {
            toast.error(mediaErrorMessage(err));
            cleanup();
            return;
        }

        // Cancelled while the permission prompt was open
        if (!callRef.current) {
            media.stream.getTracks().forEach((t) => t.stop());
            return;
        }

        if (media.videoFallback) {
            toast("Camera unavailable — calling with audio only.", { icon: "🎙️" });
        }

        await attachLocalStream(media.stream);

        updateCall({ status: "ringing" });
        playTone("outgoing");

        socket.timeout(10000).emit(
            SOCKET_EVENTS.CALL_USER,
            { receiverId: peer._id, chatId, type },
            (err, res) => {
                if (err) {
                    toast.error("Server did not respond. Try again.");
                    cleanup();
                    return;
                }

                if (!res?.ok) {
                    toast(res?.message || "Call could not be placed.", { icon: "📵" });
                    cleanup();
                    return;
                }

                if (!callRef.current) {
                    // User hung up before the server answered
                    socket.emit(SOCKET_EVENTS.CALL_ENDED, { callId: res.callId });
                    return;
                }

                updateCall({ callId: res.callId });
            }
        );
    };

    const acceptCall = async () => {
        const c = callRef.current;

        if (!c || c.status !== "incoming") return;

        stopTone();
        updateCall({ status: "connecting" });

        let media;

        try {
            media = await getMedia(c.type);
        } catch (err) {
            toast.error(mediaErrorMessage(err));
            socket.emit(SOCKET_EVENTS.CALL_REJECTED, { callId: c.callId });
            cleanup();
            return;
        }

        if (!callRef.current) {
            media.stream.getTracks().forEach((t) => t.stop());
            return;
        }

        if (media.videoFallback) {
            toast("Camera unavailable — joining with audio only.", { icon: "🎙️" });
        }

        await attachLocalStream(media.stream);

        // Create the connection BEFORE telling the caller, so the offer
        // can never arrive before we're ready for it.
        createPeerConnection();

        socket.emit(SOCKET_EVENTS.CALL_ACCEPTED, { callId: c.callId });

        if (media.videoFallback) {
            emitMediaState(true, false);
        }
    };

    const rejectCall = () => {
        const c = callRef.current;

        if (c?.callId) {
            socket.emit(SOCKET_EVENTS.CALL_REJECTED, { callId: c.callId });
        }

        cleanup();
    };

    const hangUp = useCallback(() => {
        const c = callRef.current;

        if (c?.callId) {
            socket.emit(SOCKET_EVENTS.CALL_ENDED, { callId: c.callId });
        }

        cleanup();
    }, [cleanup]);

    const hangUpRef = useRef(hangUp);
    hangUpRef.current = hangUp;

    // Re-establish the media link on a new network path (ICE restart).
    // Only the caller sends the new offer, so both sides never offer at once.
    const restartIce = async () => {
        const pc = pcRef.current;
        const c = callRef.current;

        if (!pc || !c?.callId || c.direction !== "outgoing" || pc.signalingState !== "stable") return;

        try {
            const offer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(offer);
            socket.emit(SOCKET_EVENTS.RTC_OFFER, { callId: c.callId, offer });
        } catch (err) {
            console.warn("ICE restart failed:", err);
        }
    };

    const restartIceRef = useRef(restartIce);
    restartIceRef.current = restartIce;

    // Keep the call going when the app is minimized and the connection drops for a while
    useEffect(() => {
        const inCall = () => ["connecting", "connected"].includes(callRef.current?.status);
        const matches = (callId) => callId && callRef.current?.callId === callId;
        const mediaBroken = () => ["disconnected", "failed"].includes(pcRef.current?.connectionState);

        const onDisconnect = () => {
            if (inCall()) updateCall({ selfReconnecting: true });
        };

        const onConnect = () => {
            const c = callRef.current;
            if (!c?.callId || !inCall()) return;

            socket.emit(SOCKET_EVENTS.CALL_RESUME, { callId: c.callId }, (res) => {
                if (callRef.current?.callId !== c.callId) return;

                if (!res?.ok) {
                    toast("Call ended", { icon: "📞" });
                    cleanup();
                    return;
                }

                updateCall({ selfReconnecting: false });
                if (mediaBroken()) restartIceRef.current();
            });
        };

        const onPeerReconnecting = ({ callId }) => {
            if (matches(callId)) updateCall({ peerReconnecting: true });
        };

        const onPeerResumed = ({ callId }) => {
            if (!matches(callId)) return;
            updateCall({ peerReconnecting: false });
            if (mediaBroken()) restartIceRef.current();
        };

        socket.on("connect", onConnect);
        socket.on("disconnect", onDisconnect);
        socket.on(SOCKET_EVENTS.CALL_PEER_RECONNECTING, onPeerReconnecting);
        socket.on(SOCKET_EVENTS.CALL_PEER_RESUMED, onPeerResumed);

        return () => {
            socket.off("connect", onConnect);
            socket.off("disconnect", onDisconnect);
            socket.off(SOCKET_EVENTS.CALL_PEER_RECONNECTING, onPeerReconnecting);
            socket.off(SOCKET_EVENTS.CALL_PEER_RESUMED, onPeerResumed);
        };
    }, [cleanup, updateCall]);

    const toggleMic = () => {
        const tracks = localStreamRef.current?.getAudioTracks() || [];

        if (!tracks.length) return;

        const next = !tracks[0].enabled;
        tracks.forEach((t) => { t.enabled = next; });

        setMicOn(next);
        emitMediaState(next, camOn);
    };

    const toggleCam = () => {
        const tracks = localStreamRef.current?.getVideoTracks() || [];

        if (!tracks.length) {
            toast("No camera in this call.", { icon: "📷" });
            return;
        }

        const next = !tracks[0].enabled;
        tracks.forEach((t) => { t.enabled = next; });

        setCamOn(next);
        emitMediaState(micOn, next);
    };

    const getVideoSender = () =>
        pcRef.current?.getSenders().find((s) => s.track?.kind === "video");

    const stopScreenShare = async () => {
        const sender = getVideoSender();
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0];

        if (sender && cameraTrack) {
            await sender.replaceTrack(cameraTrack);
        }

        screenTrackRef.current?.stop();
        screenTrackRef.current = null;
        setScreenStream(null);
    };

    const toggleScreenShare = async () => {
        if (screenTrackRef.current) {
            await stopScreenShare();
            return;
        }

        if (!navigator.mediaDevices?.getDisplayMedia) {
            toast.error("Screen sharing isn't supported on this device.");
            return;
        }

        const sender = getVideoSender();

        if (!sender) {
            toast("Screen sharing works in video calls with a camera.", { icon: "🖥️" });
            return;
        }

        try {
            const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
            const [track] = display.getVideoTracks();

            await sender.replaceTrack(track);

            screenTrackRef.current = track;
            setScreenStream(display);

            // User pressed the browser's "Stop sharing" button
            track.onended = () => {
                if (screenTrackRef.current === track) stopScreenShare();
            };
        } catch (err) {
            if (err?.name !== "NotAllowedError") {
                toast.error("Could not share screen.");
            }
        }
    };

    const switchCamera = async () => {
        const stream = localStreamRef.current;
        const currentTrack = stream?.getVideoTracks()[0];

        if (!currentTrack) return;

        try {
            const devices = (await navigator.mediaDevices.enumerateDevices())
                .filter((d) => d.kind === "videoinput");

            if (devices.length < 2) return;

            const currentId = currentTrack.getSettings().deviceId;
            const index = devices.findIndex((d) => d.deviceId === currentId);
            const next = devices[(index + 1) % devices.length];

            const newStream = await navigator.mediaDevices.getUserMedia({
                video: { deviceId: { exact: next.deviceId } },
            });

            const [newTrack] = newStream.getVideoTracks();
            newTrack.enabled = currentTrack.enabled;

            if (!screenTrackRef.current) {
                await getVideoSender()?.replaceTrack(newTrack);
            }

            stream.removeTrack(currentTrack);
            currentTrack.stop();
            stream.addTrack(newTrack);

            const updated = new MediaStream(stream.getTracks());
            localStreamRef.current = updated;
            setLocalStream(updated);
        } catch {
            toast.error("Could not switch camera.");
        }
    };

    /* ---------------- Socket listeners ---------------- */

    useEffect(() => {
        const matches = (callId) => callId && callRef.current?.callId === callId;

        const onIncoming = ({ callId, chatId, type, caller }) => {
            if (callRef.current) return; // server handles busy, just in case

            updateCall({
                callId,
                chatId,
                type,
                direction: "incoming",
                status: "incoming",
                peer: caller,
            });

            playTone("incoming");

            if (document.hidden) {
                showDesktopNotification({ title: `Incoming ${type} call`, body: caller?.name || "", silent: false });
            }
        };

        const onAccepted = async ({ callId }) => {
            if (!matches(callId)) return;

            stopTone();
            updateCall({ status: "connecting" });

            try {
                const pc = createPeerConnection();
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                socket.emit(SOCKET_EVENTS.RTC_OFFER, { callId, offer });
            } catch (err) {
                console.error(err);
                toast.error("Could not connect the call.");
                hangUpRef.current();
            }
        };

        const onOffer = async ({ callId, offer }) => {
            if (!matches(callId) || !pcRef.current) return;

            try {
                const pc = pcRef.current;
                await pc.setRemoteDescription(new RTCSessionDescription(offer));
                await flushPendingIce();
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                socket.emit(SOCKET_EVENTS.RTC_ANSWER, { callId, answer });
            } catch (err) {
                console.error(err);
                toast.error("Could not connect the call.");
                hangUpRef.current();
            }
        };

        const onAnswer = async ({ callId, answer }) => {
            if (!matches(callId) || !pcRef.current) return;

            try {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
                await flushPendingIce();
            } catch (err) {
                console.error(err);
            }
        };

        const onIce = async ({ callId, candidate }) => {
            if (!matches(callId) || !candidate) return;

            const pc = pcRef.current;

            if (pc?.remoteDescription) {
                try {
                    await pc.addIceCandidate(new RTCIceCandidate(candidate));
                } catch (err) {
                    console.warn("ICE candidate error:", err);
                }
            } else {
                // Arrived before the offer/answer – keep it for later
                pendingIceRef.current.push(candidate);
            }
        };

        const onEnded = ({ callId, reason }) => {
            if (!matches(callId)) return;

            const c = callRef.current;
            const name = c.peer?.name || "User";
            const outgoing = c.direction === "outgoing";

            const messages = {
                rejected: outgoing ? `${name} declined the call` : null,
                no_answer: outgoing ? `${name} didn't answer` : `Missed call from ${name}`,
                cancelled: outgoing ? null : `Missed call from ${name}`,
                ended: "Call ended",
                disconnected: `${name} disconnected`,
                answered_elsewhere: null,
            };

            const text = messages[reason];

            if (text) toast(text, { icon: reason === "ended" ? "📞" : "📵" });

            cleanup();
        };

        const onMediaState = ({ callId, audio, video }) => {
            if (!matches(callId)) return;
            setRemoteMedia({ audio, video });
        };

        socket.on(SOCKET_EVENTS.INCOMING_CALL, onIncoming);
        socket.on(SOCKET_EVENTS.CALL_ACCEPTED, onAccepted);
        socket.on(SOCKET_EVENTS.RTC_OFFER, onOffer);
        socket.on(SOCKET_EVENTS.RTC_ANSWER, onAnswer);
        socket.on(SOCKET_EVENTS.ICE_CANDIDATE, onIce);
        socket.on(SOCKET_EVENTS.CALL_ENDED, onEnded);
        socket.on(SOCKET_EVENTS.CALL_MEDIA_STATE, onMediaState);

        return () => {
            socket.off(SOCKET_EVENTS.INCOMING_CALL, onIncoming);
            socket.off(SOCKET_EVENTS.CALL_ACCEPTED, onAccepted);
            socket.off(SOCKET_EVENTS.RTC_OFFER, onOffer);
            socket.off(SOCKET_EVENTS.RTC_ANSWER, onAnswer);
            socket.off(SOCKET_EVENTS.ICE_CANDIDATE, onIce);
            socket.off(SOCKET_EVENTS.CALL_ENDED, onEnded);
            socket.off(SOCKET_EVENTS.CALL_MEDIA_STATE, onMediaState);
        };

        // Handlers only use refs and stable setters
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // End any call on logout
    useEffect(() => {
        if (!user && callRef.current) hangUpRef.current();
    }, [user]);

    // Hang up cleanly if the tab is closed mid-call
    useEffect(() => {
        const onUnload = () => {
            if (callRef.current) hangUpRef.current();
        };
        window.addEventListener("beforeunload", onUnload);
        return () => window.removeEventListener("beforeunload", onUnload);
    }, []);

    return (
        <CallContext.Provider
            value={{
                call,
                localStream,
                remoteStream,
                screenStream,
                micOn,
                camOn,
                sharing: !!screenStream,
                remoteMedia,
                connectedAt,
                canSwitchCamera,

                startCall,
                acceptCall,
                rejectCall,
                hangUp,
                toggleMic,
                toggleCam,
                toggleScreenShare,
                switchCamera,
            }}
        >
            {children}
        </CallContext.Provider>
    );
}

export default function useCall() {
    return useContext(CallContext);
}
