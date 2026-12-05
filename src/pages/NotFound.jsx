import { Link } from "react-router-dom";

const NotFound = () => (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-50 p-6 text-center dark:bg-zinc-950">
        <p className="text-7xl font-black text-indigo-600">404</p>
        <h1 className="mt-4 text-2xl font-bold text-zinc-900 dark:text-white">Page not found</h1>
        <p className="mt-2 text-zinc-500">The page you're looking for doesn't exist.</p>
        <Link to="/" className="mt-8 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-500">
            Back to chats
        </Link>
    </div>
);

export default NotFound;
