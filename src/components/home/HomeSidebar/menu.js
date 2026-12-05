import { CircleDashed, MessageCircle, Phone, ShieldCheck, Users } from "lucide-react";

export const topMenu = [
    { id: 1, label: "Chats", icon: MessageCircle, tab: "chats" },
    { id: 5, label: "Status", icon: CircleDashed, tab: "status" },
    { id: 2, label: "Friends", icon: Users, tab: "friends" },
    { id: 3, label: "Calls", icon: Phone, tab: "calls" },
    // Only shown to users with role ADMIN (the server also enforces this)
    { id: 4, label: "Admin dashboard", short: "Admin", icon: ShieldCheck, tab: "dashboard", adminOnly: true },
];
