import { useEffect, useMemo, useState } from "react";
import { UserPlus } from "lucide-react";
import toast from "react-hot-toast";

import FriendSearch from "./FriendSearch";
import FriendList from "./FriendList";
import PanelHeader, { IconButton } from "../common/PanelHeader";
import { getFriends } from "../../api/friend.api";
import { createPrivateChat } from "../../api/chat.api";
import { getErrorMessage } from "../../api/axios";
import socket from "../../socket/socket";
import { SOCKET_EVENTS } from "../../socket/events";
import useCall from "../../context/CallContext";

const Friends = ({
    onSelectChat,
    refreshChats,
    onNewChat,
    onlineUsers = [],
}) => {
    const { call, startCall } = useCall();

    const [friends, setFriends] = useState([]);
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await getFriends();
                setFriends(res.data.data || []);
            } catch (err) {
                toast.error(getErrorMessage(err, "Couldn't load friends."));
            } finally {
                setLoading(false);
            }
        };

        load();

        // New friend accepted → reload
        socket.on(SOCKET_EVENTS.REQUEST_ACCEPTED, load);

        return () => socket.off(SOCKET_EVENTS.REQUEST_ACCEPTED, load);
    }, []);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return friends;
        return friends.filter(
            (f) => f.name?.toLowerCase().includes(q) || f.username?.toLowerCase().includes(q)
        );
    }, [friends, query]);

    async function openChat(friend) {
        const res = await createPrivateChat(friend._id);
        await refreshChats?.();
        return res.data.data;
    }

    async function handleSelectFriend(friend) {
        try {
            const chat = await openChat(friend);
            onSelectChat?.(chat);
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }

    async function handleCall(friend, type) {
        try {
            const chat = await openChat(friend);
            startCall({ peer: friend, chatId: chat._id, type });
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    }

    return (
        <div className="flex h-full flex-col">
            <PanelHeader title="Friends">
                <IconButton title="Add friend" onClick={onNewChat}>
                    <UserPlus size={20} />
                </IconButton>
            </PanelHeader>
            <FriendSearch value={query} onSearch={setQuery} />

            <FriendList
                loading={loading}
                friends={filtered}
                query={query}
                onlineUsers={onlineUsers}
                inCall={!!call}
                onSelectFriend={handleSelectFriend}
                onCall={handleCall}
                onFindPeople={onNewChat}
            />
        </div>
    );
};

export default Friends;
