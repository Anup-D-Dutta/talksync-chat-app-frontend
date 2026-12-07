import { useRef, useState } from "react";
import { Camera, LoaderCircle, LogOut, Mail, Pencil, AtSign } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import Avatar from "../common/Avatar";
import PanelHeader from "../common/PanelHeader";
import SettingsSection from "./SettingsSection";
import { updateAvatar, updateProfile } from "../../api/user.api";
import { getErrorMessage } from "../../api/axios";

const ProfilePanel = ({ onBack }) => {
    const { user, logout, setUser } = useAuth();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [uploading, setUploading] = useState(false);
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({ name: user?.name || "", bio: user?.bio || "" });

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    async function handleAvatarChange(e) {
        const file = e.target.files?.[0];
        e.target.value = "";

        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image must be smaller than 5 MB.");
            return;
        }

        try {
            setUploading(true);
            const formData = new FormData();
            formData.append("avatar", file);
            const res = await updateAvatar(formData);
            setUser(res.data.data);
            toast.success("Profile photo updated");
        } catch (err) {
            toast.error(getErrorMessage(err, "Upload failed."));
        } finally {
            setUploading(false);
        }
    }

    async function saveProfile(e) {
        e.preventDefault();

        try {
            setSaving(true);
            const res = await updateProfile(form);
            setUser(res.data.data);
            setEditing(false);
            toast.success("Profile updated");
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="flex h-full flex-col">
            <PanelHeader title="Profile & settings" onBack={onBack} />

            <div className="flex-1 overflow-y-auto">
                <div className="flex flex-col items-center px-6 pb-6 pt-4">
                    <input
                        type="file"
                        hidden
                        accept="image/png,image/jpeg,image/webp"
                        ref={fileInputRef}
                        onChange={handleAvatarChange}
                    />

                    <div className="relative">
                        <Avatar src={user?.avatar?.url} name={user?.name} size={120} />

                        {uploading && (
                            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white">
                                <LoaderCircle size={28} className="animate-spin" />
                            </div>
                        )}

                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            title="Change photo"
                            className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg ring-4 ring-white transition hover:bg-indigo-500 disabled:opacity-60 dark:ring-zinc-900"
                        >
                            <Camera size={18} />
                        </button>
                    </div>
                    {!editing && (
                        <>
                            <h2 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-white">{user?.name}</h2>
                            <p className="mt-0.5 flex items-center gap-1 text-zinc-500"><AtSign size={14} />{user?.username}</p>
                        </>
                    )}
                </div>
                {editing ? (
                    <form onSubmit={saveProfile} className="space-y-4 px-6">
                        <label className="block">
                            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Name</span>
                            <input
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                maxLength={50}
                                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                            />
                        </label>
                        <label className="block">
                            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">About</span>
                            <textarea
                                value={form.bio}
                                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                                maxLength={140}
                                rows={3}
                                placeholder="Hey there! I am using TalkSync."
                                className="mt-1.5 w-full resize-none rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-zinc-900 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                            />
                            <span className="text-xs text-zinc-400">{form.bio.length}/140</span>
                        </label>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setEditing(false);
                                    setForm({ name: user?.name || "", bio: user?.bio || "" });
                                }}
                                className="flex-1 rounded-xl bg-zinc-100 py-2.5 font-semibold text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="flex-1 rounded-xl bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                            >
                                {saving ? "Saving…" : "Save"}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-3 px-4">
                        <div className="rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-800/60">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">About</h3>
                                <button
                                    onClick={() => {
                                        setForm({ name: user?.name || "", bio: user?.bio || "" });
                                        setEditing(true);
                                    }}
                                    className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                                >
                                    <Pencil size={14} /> Edit
                                </button>
                            </div>
                            <p className="mt-1.5 text-zinc-800 dark:text-zinc-200">
                                {user?.bio || "Hey there! I am using TalkSync."}
                            </p>
                        </div>
                        <div className="flex items-center gap-3 rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-800/60">
                            <Mail size={18} className="text-zinc-400" />
                            <div className="min-w-0">
                                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Email</p>
                                <p className="truncate text-zinc-800 dark:text-zinc-200">{user?.email}</p>
                            </div>
                        </div>
                        <div className="pt-3">
                            <SettingsSection />
                        </div>
                    </div>
                )}
            </div>
            <div className="p-4">
                <button
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 py-2.5 font-semibold text-red-600 transition hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/10"
                >
                    <LogOut size={18} /> Log out
                </button>
            </div>
        </div>
    );
};

export default ProfilePanel;
