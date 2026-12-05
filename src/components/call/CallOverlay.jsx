import IncomingCall from "./IncomingCall";
import CallingScreen from "./CallingScreen";
import VideoPlayer from "./VideoPlayer";
import useCall from "../../context/CallContext";

/** Renders the right call screen for the current call state. Mount once. */
const CallOverlay = () => {
    const { call } = useCall();

    if (!call) return null;

    if (call.status === "incoming") return <IncomingCall />;

    if (call.direction === "outgoing" && (call.status === "starting" || call.status === "ringing")) {
        return <CallingScreen />;
    }

    return <VideoPlayer />;
};

export default CallOverlay;
