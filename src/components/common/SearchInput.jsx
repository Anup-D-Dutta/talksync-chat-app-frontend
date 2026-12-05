import { Search, X } from "lucide-react";

const SearchInput = ({ value, onChange, placeholder = "Search…", autoFocus = false }) => (
    <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
            type="text"
            value={value}
            autoFocus={autoFocus}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-xl border border-transparent bg-zinc-100 py-2.5 pl-10 pr-9 text-sm text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 dark:bg-zinc-800/80 dark:text-white dark:focus:bg-zinc-900"
        />
        {value && (
            <button
                type="button"
                onClick={() => onChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-white"
                aria-label="Clear search"
            >
                <X size={14} />
            </button>
        )}
    </div>
);

export default SearchInput;
