import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AtSign, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import toast from "react-hot-toast";

import { registerUser } from "../api/auth.api";
import { getErrorMessage } from "../api/axios";
import useAuth from "../hooks/useAuth";
import AuthShell, { ErrorBox, Field, SubmitButton } from "../components/auth/AuthShell";

const Register = () => {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [form, setForm] = useState({
        name: "",
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        const { name, username, email, password, confirmPassword } = form;

        if (!name.trim() || !username.trim() || !email.trim() || !password || !confirmPassword) {
            return setError("All fields are required.");
        }

        if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username.trim())) {
            return setError("Username must be 3–20 characters: letters, numbers, _ or .");
        }

        if (password.length < 6) {
            return setError("Password must be at least 6 characters.");
        }

        if (password !== confirmPassword) {
            return setError("Passwords do not match.");
        }

        try {
            setLoading(true);

            const res = await registerUser({
                name: name.trim(),
                username: username.trim(),
                email: email.trim(),
                password,
            });

            // The API returns a token, so sign the user straight in
            login(res.data.data.user, res.data.data.token);
            toast.success("Welcome to TalkSync!");
            navigate("/", { replace: true });
        } catch (err) {
            setError(getErrorMessage(err, "Registration failed."));
        } finally {
            setLoading(false);
        }
    };

    const eye = (
        <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
            aria-label={showPassword ? "Hide password" : "Show password"}
        >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
    );

    return (
        <AuthShell
            title="Create your account"
            subtitle="It only takes a minute."
            footer={<>Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">Log in</Link></>}
        >
            <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <ErrorBox>{error}</ErrorBox>
                <Field icon={User} name="name" placeholder="Full name" autoComplete="name" value={form.name} onChange={handleChange} autoFocus />
                <Field icon={AtSign} name="username" placeholder="Username" autoComplete="username" value={form.username} onChange={handleChange} />
                <Field icon={Mail} type="email" name="email" placeholder="Email address" autoComplete="email" value={form.email} onChange={handleChange} />
                <Field icon={Lock} type={showPassword ? "text" : "password"} name="password" placeholder="Password (min 6 characters)" autoComplete="new-password" value={form.password} onChange={handleChange} right={eye} />
                <Field icon={Lock} type={showPassword ? "text" : "password"} name="confirmPassword" placeholder="Confirm password" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} />

                <div className="pt-1">
                    <SubmitButton loading={loading} loadingText="Creating account…">Create account</SubmitButton>
                </div>
            </form>
        </AuthShell>
    );
};

export default Register;
