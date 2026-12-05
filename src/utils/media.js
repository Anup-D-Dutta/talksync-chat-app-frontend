const API = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

/**
 * Files stored on our own server come back as "/uploads/…".
 * Turn them into full URLs; Cloudinary URLs are returned unchanged.
 */
export const mediaUrl = (url) =>
    typeof url === "string" && url.startsWith("/uploads/") ? `${API}${url}` : url;
