/**
 * Turns http(s) links in plain text into safe, clickable links.
 * Text is never injected as HTML, so this can't be used for XSS.
 */
const URL_RE = /\b(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+\.[a-z]{2,}[^\s<>"']*)/gi;

const trimPunctuation = (url) => {
    const match = url.match(/[).,!?;:]+$/);
    return match ? [url.slice(0, -match[0].length), match[0]] : [url, ""];
};

const Linkify = ({ text = "", own }) => {
    const parts = [];
    let last = 0;

    for (const match of text.matchAll(URL_RE)) {
        const [raw] = match;
        const [url, trailing] = trimPunctuation(raw);
        const href = url.startsWith("http") ? url : `https://${url}`;

        // Only real web links
        let safe = false;
        try {
            safe = ["http:", "https:"].includes(new URL(href).protocol);
        } catch { /* not a URL */ }

        if (match.index > last) parts.push(text.slice(last, match.index));

        parts.push(
            safe ? (
                <a
                    key={match.index}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    onClick={(e) => e.stopPropagation()}
                    className={`break-all underline decoration-1 underline-offset-2 ${own ? "text-white decoration-white/60 hover:decoration-white" : "text-indigo-600 decoration-indigo-300 hover:decoration-indigo-600 dark:text-indigo-400"}`}
                >
                    {url}
                </a>
            ) : url
        );

        if (trailing) parts.push(trailing);

        last = match.index + raw.length;
    }

    if (last < text.length) parts.push(text.slice(last));

    return <>{parts}</>;
};

export default Linkify;
