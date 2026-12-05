import { Navigate } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import FullScreenLoader from "../components/common/FullScreenLoader";

const PrivateRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <FullScreenLoader />;

    if (!user) return <Navigate to="/login" replace />;

    return children;
};

/** Logged in AND role ADMIN; everyone else is sent back to the app */
export const AdminRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <FullScreenLoader />;

    if (!user) return <Navigate to="/login" replace />;

    if (user.role !== "ADMIN") return <Navigate to="/" replace />;

    return children;
};

export const PublicOnlyRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) return <FullScreenLoader />;

    if (user) return <Navigate to="/" replace />;

    return children;
};

export default PrivateRoute;
