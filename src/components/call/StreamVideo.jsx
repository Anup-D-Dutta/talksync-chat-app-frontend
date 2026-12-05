import { useEffect, useRef } from "react";

/** <video> bound to a MediaStream */
const StreamVideo = ({ stream, muted = false, mirror = false, className = "" }) => {
    const ref = useRef(null);

    useEffect(() => {
        const video = ref.current;

        if (!video) return;

        if (video.srcObject !== stream) {
            video.srcObject = stream || null;
        }

        if (stream) {
            video.play().catch(() => { });
        }
    }, [stream]);

    return (
        <video
            ref={ref}
            autoPlay
            playsInline
            muted={muted}
            className={`${mirror ? "-scale-x-100" : ""} ${className}`}
        />
    );
};

export default StreamVideo;
