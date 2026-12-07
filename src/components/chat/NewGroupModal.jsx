import { useEffect, useMemo, useState } from "react";
import { CircleCheck, LoaderCircle, Users, X } from "lucide-react";
import toast from "react-hot-toast";

import Avatar from "../common/Avatar";
import SearchInput from "../common/SearchInput";
import { getFriends } from "../../api/friend.api";
import { createGroupChat } from "../../api/chat.api";
import { getErrorMessage } from "../../api/axios";

const MIN_OTHERS = 2; // a group needs you + at least 2 friends

/** Pick friends, name the group, create it */
const NewGroupModal = ({ open, onClose, onCreated }) => {
    const [friends, setFriends] = useState([]);
    const [loading, setLoading] = useState(false);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState([]);
    const [name, setName] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;

        setQuery("");
        setSelected([]);
        setName("");
        setLoading(true);

        getFriends()
            .then((res) => setFriends(res.data.data || []))
            .catch((err) => toast.error(getErrorMessage(err)))
            .finally(() => setLoading(false));
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return friends;
        return friends.filter((f) => f.name?.toLowerCase().includes(q) || f.username?.toLowerCase().includes(q));
    }, [friends, query]);

    const toggle = (id) =>
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const canCreate = name.trim() && selected.length >= MIN_OTHERS && !saving;

    const create = async () => {
        if (!canCreate) return;
        setSaving(true);
        try {
            const res = await createGroupChat({ name: name.trim(), members: selected });
            toast.success("Group created");
            onCreated?.(res.data.data);
            onClose();
        } catch (err) {
            toast.error(getErrorMessage(err, "Couldn't create the group."));
        } finally {
            setSaving(false);
        }
    };

    if (!open) return null;

    const picked = friends.filter((f) => selected.includes(f._id));

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
            <div className="absolute inset-0 bg-zinc-950/50 backdrop-blur-sm animate-fade-in" onClick={onClose} />

            <div className="relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-pop-in sm:max-w-md sm:rounded-3xl dark:bg-zinc-900">
                <div className="flex items-center justify-between px-6 pb-2 pt-5">
                    <div>
                        <h2 className="text-lg font-bold text-zinc-900 dark:text-white">New group</h2>
                        <p className="text-sm text-zinc-500">
                            {selected.length
                                ? `${selected.length} selected`
                                : `Choose at least ${MIN_OTHERS} friends`}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-3 px-6 py-3">
                    <input
                        type="text"
                        value={name}
                        maxLength={50}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Group name"
                        className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    />

                    {picked.length > 0 && (
                        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                            {picked.map((f) => (
                                <button
                                    key={f._id}
                                    type="button"
                                    onClick={() => toggle(f._id)}
                                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-indigo-50 py-1 pl-1 pr-2.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                                    title={`Remove ${f.name}`}
                                >
                                    <Avatar src={f.avatar?.url} name={f.name} size={22} />
                                    {f.name?.split(" ")[0]}
                                    <X size={12} />
                                </button>
                            ))}
                        </div>
                    )}

                    <SearchInput value={query} onChange={setQuery} placeholder="Search friends" />
                </div>

                <div className="min-h-56 flex-1 overflow-y-auto px-3 pb-3">
                    {loading && (
                        <div className="space-y-2 px-3 pt-2">
                            {[0, 1, 2].map((i) => (
                                <div key={i} className="h-14 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
                            ))}
                        </div>
                    )}

                    {!loading && friends.length === 0 && (
                        <div className="flex flex-col items-center px-6 pt-10 text-center text-zinc-500">
                            <Users size={32} className="text-zinc-300 dark:text-zinc-600" />
                            <p className="mt-3 text-sm">Add some friends first, then you can make a group with them.</p>
                        </div>
                    )}

                    {shown.map((f) => {
                        const on = selected.includes(f._id);
                        return (
                            <button
                                key={f._id}
                                type="button"
                                onClick={() => toggle(f._id)}
                                aria-pressed={on}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${on ? "bg-indigo-50 dark:bg-indigo-500/10" : "hover:bg-zinc-50 dark:hover:bg-zinc-800/60"}`}
                            >
                                <Avatar src={f.avatar?.url} name={f.name} size={44} />
                                <div className="min-w-0 flex-1">
                                    <h3 className="truncate font-semibold text-zinc-900 dark:text-white">{f.name}</h3>
                                    <p className="truncate text-sm text-zinc-500">@{f.username}</p>
                                </div>
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 dark:border-zinc-600"}`}>
                                    {on && <CircleCheck size={16} />}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <div className="border-t border-zinc-100 p-4 pb-[calc(env(safe-area-inset-bottom)+16px)] dark:border-zinc-800">
                    <button
                        type="button"
                        disabled={!canCreate}
                        onClick={create}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {saving && <LoaderCircle size={16} className="animate-spin" />}
                        Create group
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NewGroupModal;
