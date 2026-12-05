import { useState } from "react";
import { mediaUrl } from "../../utils/media";

const COLORS = [
    "from-indigo-500 to-violet-500",
    "from-sky-500 to-indigo-500",
    "from-emerald-500 to-teal-500",
    "from-rose-500 to-pink-500",
    "from-amber-500 to-orange-500",
    "from-fuchsia-500 to-purple-500",
    "from-cyan-500 to-blue-500",
];

const colorFor = (name = "") => {
    let hash = 0;
    for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
    return COLORS[Math.abs(hash) % COLORS.length];
};

const initials = (name = "") =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("") || "?";

const Avatar = ({
    src: rawSrc,
    name,
    size = 48,
    online = false,
    ring = false,
    className = "",
}) => {
    const [failedSrc, setFailedSrc] = useState(null);
    const src = mediaUrl(rawSrc);

    const showImage = src && failedSrc !== src;
    const dot = Math.max(10, Math.round(size * 0.26));

    return (
        <div
            className={`relative shrink-0 ${className}`}
            style={{ width: size, height: size }}
        >
            {showImage ? (
                <img
                    src={src}
                    alt={name}
                    onError={() => setFailedSrc(src)}
                    className={`h-full w-full rounded-full object-cover ${ring ? "ring-4 ring-white/20" : ""}`}
                    draggable={false}
                />
            ) : (
                <div
                    className={`
                        flex h-full w-full select-none items-center justify-center
                        rounded-full bg-linear-to-br font-semibold text-white
                        ${colorFor(name)} ${ring ? "ring-4 ring-white/20" : ""}
                    `}
                    style={{ fontSize: size / 2.6 }}
                >
                    {initials(name)}
                </div>
            )}

            {online && (
                <span
                    className="absolute bottom-0 right-0 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900"
                    style={{ width: dot, height: dot }}
                />
            )}
        </div>
    );
};

export default Avatar;
