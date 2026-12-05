import Sidebar from "./HomeSidebar/Sidebar";
import useSettings from "../../context/SettingsContext";

/**
 * App shell: navigation rail (desktop) / bottom tabs (mobile) + content.
 */
const HomeLayout = ({
    children,
    activeTab,
    setActiveTab,
    notificationCount,
    unreadCount,
    statusCount,
    handleNotification,
    hideMobileNav = false,
}) => {
    const { settings } = useSettings();

    const navProps = {
        activeTab,
        setActiveTab,
        onNotification: handleNotification,
        notificationCount,
        unreadCount,
        statusCount,
    };

    return (
        <div
            className="accent-scope flex h-dvh flex-col overflow-hidden bg-white md:flex-row dark:bg-zinc-950"
            data-accent={settings.accent}
            data-wallpaper={settings.wallpaper}
        >
            <Sidebar {...navProps} variant="rail" />

            <div className="flex min-h-0 min-w-0 flex-1">
                {children}
            </div>
            {!hideMobileNav && <Sidebar {...navProps} variant="bottom" />}
        </div>
    );
};

export default HomeLayout;
