import { Moon, Sun } from "lucide-react";
import useTheme from "../../hooks/useTheme";

const ThemeToggle = () => {
    const { dark, setDark } = useTheme();

    return (
        <button
            onClick={() => setDark(!dark)}
            title={dark ? "Light mode" : "Dark mode"}
            aria-label="Toggle theme"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
    );
};

export default ThemeToggle;
