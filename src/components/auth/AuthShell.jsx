import { MessageCircle, Phone, Video } from "lucide-react";
import teamWork from "../../assets/team-work.png";

/** Split-screen layout shared by Login and Register */
const AuthShell = ({ title, subtitle, children, footer }) => (
    <div className="flex min-h-dvh bg-zinc-50 dark:bg-zinc-950">
        {/* Brand side */}
        <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-linear-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white lg:flex">
            <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl" />

            <div className="relative flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-lg font-black backdrop-blur">T</div>
                <span className="text-xl font-bold tracking-tight">TalkSync</span>
            </div>
            <div className="relative">
                <img src={teamWork} alt="" className="mx-auto mb-10 w-full max-w-md drop-shadow-2xl" draggable={false} />
                <h2 className="text-4xl font-bold leading-tight">Chat, call and stay close.</h2>
                <p className="mt-3 max-w-md text-indigo-100">
                    Real-time messages, voice calls and HD video calls with the people who matter.
                </p>
                <div className="mt-8 flex gap-3 text-sm">
                    <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur"><MessageCircle size={15} /> Messaging</span>
                    <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur"><Phone size={15} /> Voice</span>
                    <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur"><Video size={15} /> Video</span>
                </div>
            </div>
            <p className="relative text-sm text-indigo-200">© {new Date().getFullYear()} TalkSync</p>
        </div>
        {/* Form side */}
        <div className="flex flex-1 items-center justify-center px-5 py-10">
            <div className="w-full max-w-sm">
                <div className="mb-8 flex items-center gap-3 lg:hidden">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-lg font-black text-white">T</div>
                    <span className="text-xl font-bold text-zinc-900 dark:text-white">TalkSync</span>
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">{title}</h1>
                <p className="mt-2 text-zinc-500">{subtitle}</p>
                <div className="mt-8">{children}</div>
                {footer && <p className="mt-8 text-center text-sm text-zinc-500">{footer}</p>}
            </div>
        </div>
    </div>
);

export const Field = ({ icon: Icon, right, ...props }) => (
    <div className="relative">
        <Icon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
            {...props}
            className="w-full rounded-xl border border-zinc-200 bg-white py-3 pl-11 pr-11 text-zinc-900 outline-none transition placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
        />
        {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
);

export const ErrorBox = ({ children }) =>
    children ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
            {children}
        </div>
    ) : null;

export const SubmitButton = ({ loading, children, loadingText }) => (
    <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
        {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
        {loading ? loadingText : children}
    </button>
);

export default AuthShell;
