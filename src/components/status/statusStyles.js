// Must match Backend/src/modules/status/status.model.js
export const STATUS_BACKGROUNDS = [
    "linear-gradient(135deg,#6366f1,#a855f7)",
    "linear-gradient(135deg,#0ea5e9,#22d3ee)",
    "linear-gradient(135deg,#10b981,#84cc16)",
    "linear-gradient(135deg,#f43f5e,#fb923c)",
    "linear-gradient(135deg,#f59e0b,#ef4444)",
    "linear-gradient(135deg,#0f172a,#334155)",
    "linear-gradient(135deg,#db2777,#7c3aed)",
    "linear-gradient(135deg,#14b8a6,#3b82f6)",
];

export const STATUS_FONTS = {
    sans: { label: "Aa", family: "Inter, ui-sans-serif, system-ui, sans-serif", weight: 700 },
    serif: { label: "Aa", family: "Georgia, 'Times New Roman', serif", weight: 600 },
    mono: { label: "Aa", family: "ui-monospace, 'Cascadia Code', Consolas, monospace", weight: 600 },
    script: { label: "Aa", family: "'Segoe Script', 'Brush Script MT', 'Comic Sans MS', cursive", weight: 600 },
};

export const FONT_ORDER = ["sans", "serif", "mono", "script"];

/** Smaller text for longer statuses */
export const textSize = (text = "") => {
    const n = text.length;
    if (n < 40) return "clamp(1.9rem, 5vw, 3rem)";
    if (n < 120) return "clamp(1.5rem, 3.8vw, 2.25rem)";
    if (n < 300) return "clamp(1.2rem, 2.8vw, 1.7rem)";
    return "clamp(1rem, 2.2vw, 1.3rem)";
};

export const timeAgo = (date) => {
    const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    const h = Math.floor(mins / 60);
    if (h < 24) return `${h} h ago`;
    return "Yesterday";
};
