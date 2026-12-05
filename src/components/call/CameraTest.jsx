import { useEffect, useRef } from "react";

export default function CameraTest() {
    const videoRef = useRef(null);

    useEffect(() => {
        async function start() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                });

                const video = videoRef.current;

                video.srcObject = stream;

                video.onloadedmetadata = async () => {
                    await video.play();
                    console.log(video.videoWidth, video.videoHeight);
                };

            } catch (e) {
                console.error(e);
            }
        }

        start();
    }, []);

    return (
        <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            controls
            style={{
                width: "100%",
                height: "100vh",
                background: "black",
            }}
        />
    );
}