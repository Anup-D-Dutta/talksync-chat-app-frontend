import { Moon, Sun } from "lucide-react";
import useTheme from "../../hooks/useTheme";

const ThemeToggleRow = () => {

    const { dark, setDark } = useTheme();

    return (
        <button
            type="button"
            onClick={() => setDark(!dark)}
            className="flex w-full items-center gap-3 rounded-2xl bg-zinc-50 p-4 text-left dark:bg-zinc-800/60"
        >
            {dark ? <Moon size={18} className="text-zinc-400" /> : <Sun size={18} className="text-zinc-400" />}
            <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Appearance</p>
                <p className="text-zinc-800 dark:text-zinc-200">{dark ? "Dark" : "Light"}</p>
            </div>
            <span className={`relative h-6 w-11 rounded-full transition ${dark ? "bg-indigo-600" : "bg-zinc-300"}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${dark ? "left-5.5" : "left-0.5"}`} />
            </span>
        </button>
    );
};

export default ThemeToggleRow;
