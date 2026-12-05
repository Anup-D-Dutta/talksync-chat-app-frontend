import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "../pages/Login";
import Register from "../pages/Register";
import Home from "../pages/Home";
import Chat from "../pages/Chat";
import Profile from "../pages/Profile";
import NotFound from "../pages/NotFound";

import PrivateRoute, { AdminRoute, PublicOnlyRoute } from "./PrivateRoute";

const AppRoutes = () => {
    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/login"
                    element={<PublicOnlyRoute><Login /></PublicOnlyRoute>}
                />

                <Route
                    path="/register"
                    element={<PublicOnlyRoute><Register /></PublicOnlyRoute>}
                />

                <Route
                    path="/"
                    element={
                        <PrivateRoute>
                            <Home />
                        </PrivateRoute>
                    }
                />

                {/* Admin dashboard: http://localhost:5173/admin (admins only) */}
                <Route
                    path="/admin"
                    element={
                        <AdminRoute>
                            <Home />
                        </AdminRoute>
                    }
                />

                <Route
                    path="/chat/:id"
                    element={
                        <PrivateRoute>
                            <Chat />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="/profile"
                    element={
                        <PrivateRoute>
                            <Profile />
                        </PrivateRoute>
                    }
                />

                <Route
                    path="*"
                    element={<NotFound />}
                />
            </Routes>
        </BrowserRouter>
    );
};

export default AppRoutes;
