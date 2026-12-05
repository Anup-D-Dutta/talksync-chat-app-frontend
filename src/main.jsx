import ReactDOM from "react-dom/client";
import { Toaster } from "react-hot-toast";

import AppRoutes from "./routes/AppRoutes";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { CallProvider } from "./context/CallContext";
import { SettingsProvider } from "./context/SettingsContext";
import "./index.css";
import InstallBanner from "./pwa/InstallBanner";
import { registerServiceWorker } from "./pwa/install";

// Makes TalkSync installable on phones (Add to Home Screen)
registerServiceWorker();

ReactDOM.createRoot(
    document.getElementById("root")
).render(
    <ThemeProvider>
        <SettingsProvider>
        <AuthProvider>
            <CallProvider>
                <AppRoutes />

                <InstallBanner />

                <Toaster
                    position="top-center"
                    toastOptions={{
                        duration: 3500,
                        style: {
                            borderRadius: "12px",
                            background: "#18181b",
                            color: "#fff",
                            fontSize: "14px",
                        },
                    }}
                />
            </CallProvider>
        </AuthProvider>
        </SettingsProvider>
    </ThemeProvider>
);
