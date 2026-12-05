import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from "lucide-react";
import Avatar from "../common/Avatar";
import { formatDay, formatTime } from "../../utils/format";

/**
 * Full-screen photo viewer. images: [{ url, caption, sender, createdAt, id }]
 */
const ImageLightbox = ({ images = [], startIndex = 0, onClose }) => {
    const [index, setIndex] = useState(startIndex);
    const [zoom, setZoom] = useState(false);

    const image = images[index];

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
            if (e.key === "ArrowRight") setIndex((i) => Math.min(images.length - 1, i + 1));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [images.length, onClose]);

    useEffect(() => setZoom(false), [index]);

    if (!image) return null;

    // Cloudinary: force a download with the original file
    const downloadUrl = image.url.includes("/upload/")
        ? image.url.replace("/upload/", "/upload/fl_attachment/")
        : image.url;

    return (
        <div className="fixed inset-0 z-[80] flex flex-col bg-zinc-950/95 text-white backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div className="flex items-center justify-between gap-3 p-4" onClick={(e) => e.stopPropagation()}>
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar src={image.sender?.avatar?.url} name={image.sender?.name} size={40} />
                    <div className="min-w-0">
                        <p className="truncate font-semibold">{image.sender?.name}</p>
                        <p className="text-xs text-zinc-400">{formatDay(image.createdAt)} at {formatTime(image.createdAt)}</p>
                    </div>
                </div>
                <div className="flex items-center gap-1">
                    <button onClick={() => setZoom((z) => !z)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Zoom">
                        {zoom ? <ZoomOut size={20} /> : <ZoomIn size={20} />}
                    </button>
                    <a href={downloadUrl} target="_blank" rel="noopener noreferrer" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Download">
                        <Download size={20} />
                    </a>
                    <button onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close">
                        <X size={22} />
                    </button>
                </div>
            </div>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4" onClick={(e) => e.stopPropagation()}>
                {index > 0 && (
                    <button onClick={() => setIndex(index - 1)} className="absolute left-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Previous">
                        <ChevronLeft size={26} />
                    </button>
                )}

                <div className={`max-h-full max-w-full ${zoom ? "overflow-auto" : ""}`}>
                    <img
                        key={image.url}
                        src={image.url}
                        alt={image.caption || "Photo"}
                        onClick={() => setZoom((z) => !z)}
                        className={`select-none rounded-lg shadow-2xl animate-pop-in ${zoom ? "max-w-none cursor-zoom-out" : "max-h-[78vh] max-w-full cursor-zoom-in object-contain"}`}
                        draggable={false}
                    />
                </div>
                {index < images.length - 1 && (
                    <button onClick={() => setIndex(index + 1)} className="absolute right-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Next">
                        <ChevronRight size={26} />
                    </button>
                )}
            </div>
            <div className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                {image.caption && <p className="mx-auto max-w-2xl whitespace-pre-wrap text-sm text-zinc-200">{image.caption}</p>}
                {images.length > 1 && <p className="mt-1 text-xs text-zinc-500">{index + 1} / {images.length}</p>}
            </div>
        </div>
    );
};

export default ImageLightbox;
