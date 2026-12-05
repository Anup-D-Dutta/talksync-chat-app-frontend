import { Users } from "lucide-react";
import FriendCard from "./FriendCard";

const FriendList = ({
    loading,
    friends,
    onlineUsers = [],
    inCall,
    onSelectFriend,
    onCall,
    onFindPeople,
    query,
}) => {
    if (loading) {
        return (
            <div className="space-y-2 px-4 pt-2">
                {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800/60" />
                ))}
            </div>
        );
    }

    if (friends.length === 0) {
        return (
            <div className="flex flex-col items-center px-8 pt-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                    <Users size={28} />
                </div>
                <h2 className="mt-4 font-semibold text-zinc-900 dark:text-white">
                    {query ? "No friends match your search" : "No friends yet"}
                </h2>
                {!query && (
                    <>
                        <p className="mt-1 text-sm text-zinc-500">Search for people and send a friend request.</p>
                        <button
                            onClick={onFindPeople}
                            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500"
                        >
                            Find people
                        </button>
                    </>
                )}
            </div>
        );
    }

    const online = friends.filter((f) => onlineUsers.includes(f._id));
    const offline = friends.filter((f) => !onlineUsers.includes(f._id));

    const section = (title, list) =>
        list.length > 0 && (
            <div className="mb-2">
                <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">
                    {title} — {list.length}
                </p>
                {list.map((friend) => (
                    <FriendCard
                        key={friend._id}
                        friend={friend}
                        online={onlineUsers.includes(friend._id)}
                        inCall={inCall}
                        onClick={onSelectFriend}
                        onCall={onCall}
                    />
                ))}
            </div>
        );

    return (
        <div className="flex-1 overflow-y-auto px-2 pb-4">
            {section("Online", online)}
            {section("Offline", offline)}
        </div>
    );
};

export default FriendList;
