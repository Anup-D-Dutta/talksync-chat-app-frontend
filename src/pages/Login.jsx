import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";

import { loginUser } from "../api/auth.api";
import { getErrorMessage } from "../api/axios";
import useAuth from "../hooks/useAuth";
import AuthShell, { ErrorBox, Field, SubmitButton } from "../components/auth/AuthShell";

const Login = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [form, setForm] = useState({ email: "", password: "" });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(() =>
        new URLSearchParams(window.location.search).get("suspended")
            ? "Your account has been suspended by an administrator."
            : ""
    );

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!form.email || !form.password) {
            return setError("Please enter your email and password.");
        }

        try {
            setLoading(true);
            const res = await loginUser({ ...form, email: form.email.trim() });
            login(res.data.data.user, res.data.data.token);
            navigate("/", { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, "Login failed."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthShell
            title="Welcome back"
            subtitle="Log in to continue your conversations."
            footer={<>Don't have an account? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">Create one</Link></>}
        >
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <ErrorBox>{error}</ErrorBox>
                <Field
                    icon={Mail}
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="Email address"
                    value={form.email}
                    onChange={handleChange}
                    autoFocus
                />

                <Field
                    icon={Lock}
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    placeholder="Password"
                    value={form.password}
                    onChange={handleChange}
                    right={
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    }
                />

                <SubmitButton loading={loading} loadingText="Logging in…">Log in</SubmitButton>
            </form>
        </AuthShell>
    );
};

export default Login;
