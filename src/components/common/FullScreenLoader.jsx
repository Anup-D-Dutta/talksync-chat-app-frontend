const FullScreenLoader = () => (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-white dark:bg-zinc-950">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 to-violet-600 text-2xl font-black text-white shadow-lg shadow-indigo-600/30">
            T
        </div>
        <div className="h-1 w-24 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div className="h-full w-1/2 animate-loader rounded-full bg-indigo-600" />
        </div>
    </div>
);

export default FullScreenLoader;
