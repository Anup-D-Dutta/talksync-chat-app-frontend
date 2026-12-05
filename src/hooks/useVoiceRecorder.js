import { useEffect, useRef, useState } from "react";

const MAX_SECONDS = 5 * 60;

const pickMimeType = () => {
    if (typeof MediaRecorder === "undefined") return null;
    const types = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    return types.find((t) => MediaRecorder.isTypeSupported?.(t)) || "";
};

/**
 * Record a voice message with the microphone.
 * start() → stop() gives { blob, duration, mimeType }; cancel() discards.
 */
export default function useVoiceRecorder() {
    const [recording, setRecording] = useState(false);
    const [seconds, setSeconds] = useState(0);
    const [level, setLevel] = useState(0);

    const recorderRef = useRef(null);
    const chunksRef = useRef([]);
    const streamRef = useRef(null);
    const startedAtRef = useRef(0);
    const timerRef = useRef(null);
    const resolveRef = useRef(null);
    const analyserRef = useRef(null);
    const rafRef = useRef(null);
    const audioCtxRef = useRef(null);

    const supported = typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && pickMimeType() !== null;

    const cleanup = () => {
        clearInterval(timerRef.current);
        cancelAnimationFrame(rafRef.current);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        audioCtxRef.current?.close().catch(() => { });
        streamRef.current = null;
        recorderRef.current = null;
        audioCtxRef.current = null;
        setRecording(false);
        setSeconds(0);
        setLevel(0);
    };

    useEffect(() => cleanup, []);

    const start = async () => {
        if (!supported) throw new Error("Voice messages aren't supported in this browser.");

        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        const mimeType = pickMimeType();
        const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

        chunksRef.current = [];
        recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
        recorder.onstop = () => {
            const duration = (Date.now() - startedAtRef.current) / 1000;
            const type = (recorder.mimeType || mimeType || "audio/webm").split(";")[0];
            const blob = new Blob(chunksRef.current, { type });
            resolveRef.current?.({ blob, duration, mimeType: type });
            resolveRef.current = null;
            cleanup();
        };

        // Live mic level for the recording animation
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioCtx();
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            audioCtxRef.current = ctx;
            analyserRef.current = analyser;
            const data = new Uint8Array(analyser.frequencyBinCount);
            const tick = () => {
                analyser.getByteFrequencyData(data);
                const avg = data.reduce((a, b) => a + b, 0) / data.length;
                setLevel(Math.min(1, avg / 90));
                rafRef.current = requestAnimationFrame(tick);
            };
            tick();
        } catch { /* level meter is optional */ }

        streamRef.current = stream;
        recorderRef.current = recorder;
        startedAtRef.current = Date.now();
        recorder.start(250);
        setRecording(true);
        setSeconds(0);

        timerRef.current = setInterval(() => {
            const s = Math.floor((Date.now() - startedAtRef.current) / 1000);
            setSeconds(s);
            if (s >= MAX_SECONDS) recorderRef.current?.state === "recording" && recorderRef.current.stop();
        }, 250);
    };

    const stop = () =>
        new Promise((resolve) => {
            const recorder = recorderRef.current;
            if (!recorder || recorder.state !== "recording") return resolve(null);
            resolveRef.current = resolve;
            recorder.stop();
        });

    const cancel = () => {
        const recorder = recorderRef.current;
        resolveRef.current = null;
        if (recorder && recorder.state === "recording") {
            recorder.onstop = () => cleanup();
            recorder.stop();
        } else {
            cleanup();
        }
    };

    return { supported, recording, seconds, level, start, stop, cancel, maxSeconds: MAX_SECONDS };
}
