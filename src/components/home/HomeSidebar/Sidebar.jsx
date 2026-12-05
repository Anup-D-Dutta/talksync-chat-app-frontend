import { Bell, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { topMenu } from "./menu";
import SidebarItem from "./SidebarItem";
import useAuth from "../../../hooks/useAuth";
import ThemeToggle from "../../common/ThemeToggle";
import Avatar from "../../common/Avatar";

const RailButton = ({ title, onClick, children, badge = 0 }) => (
    <div className="group relative">
        <button
            type="button"
            title={title}
            aria-label={title}
            onClick={onClick}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
            {children}
            {badge > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-zinc-900">
                    {badge > 99 ? "99+" : badge}
                </span>
            )}
        </button>
    </div>
);

/** Desktop: vertical rail. Mobile: bottom tab bar (rendered by HomeLayout). */
const Sidebar = ({
    activeTab,
    setActiveTab,
    onNotification,
    notificationCount = 0,
    unreadCount = 0,
    statusCount = 0,
    variant = "rail",
}) => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const badges = { chats: unreadCount, status: statusCount };

    const isAdmin = user?.role === "ADMIN";
    const menu = topMenu.filter((item) => !item.adminOnly || isAdmin);

    if (variant === "bottom") {
        return (
            <nav className="flex shrink-0 items-center justify-around border-t border-zinc-200 bg-white px-2 pb-[env(safe-area-inset-bottom)] pt-1 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
                {menu.map((item) => (
                    <SidebarItem
                        key={item.id}
                        item={item}
                        vertical={false}
                        activeTab={activeTab}
                        setActiveTab={setActiveTab}
                        badge={badges[item.tab]}
                    />
                ))}
                <SidebarItem
                    item={{ label: "Alerts", icon: Bell, tab: "__alerts" }}
                    vertical={false}
                    activeTab={activeTab}
                    setActiveTab={onNotification}
                    badge={notificationCount}
                />
                <button
                    type="button"
                    onClick={() => setActiveTab("profile")}
                    className={`flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${activeTab === "profile" ? "text-indigo-600 dark:text-indigo-400" : "text-zinc-500 dark:text-zinc-400"}`}
                >
                    <Avatar src={user?.avatar?.url} name={user?.name} size={24} />
                    Me
                </button>
            </nav>
        );
    }

    return (
        <aside className="hidden w-[72px] shrink-0 flex-col items-center justify-between bg-zinc-900 py-4 md:flex dark:bg-black">
            <div className="flex flex-col items-center gap-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-lg font-black text-white shadow-lg shadow-indigo-600/30">
                    T
                </div>
                <nav className="flex flex-col items-center gap-2">
                    {menu.map((item) => (
                        <SidebarItem
                            key={item.id}
                            item={item}
                            activeTab={activeTab}
                            setActiveTab={setActiveTab}
                            badge={badges[item.tab]}
                        />
                    ))}
                </nav>
            </div>
            <div className="flex flex-col items-center gap-2">
                <RailButton title="Friend requests" onClick={onNotification} badge={notificationCount}>
                    <Bell size={20} />
                </RailButton>
                <ThemeToggle />

                <RailButton title="Log out" onClick={handleLogout}>
                    <LogOut size={20} />
                </RailButton>
                <button
                    type="button"
                    title="Profile"
                    onClick={() => setActiveTab("profile")}
                    className={`mt-2 rounded-full transition ${activeTab === "profile" ? "ring-2 ring-indigo-500 ring-offset-2 ring-offset-zinc-900" : "opacity-90 hover:opacity-100"}`}
                >
                    <Avatar src={user?.avatar?.url} name={user?.name} size={38} />
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
