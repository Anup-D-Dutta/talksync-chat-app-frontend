import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

const Sidebar = ({
    onNotification
}) => {

    const { user, logout } = useAuth();

    const navigate = useNavigate();

    function handleLogout() {
        logout();
        navigate("/login");
    }

    return (

        <aside className="sidebar">

            <h2>Chat App</h2>

            <div className="profile">

                <img
                    src={
                        user?.avatar?.url ||
                        "/default-avatar.png"
                    }
                    alt="avatar"
                />

                <h3>{user?.name}</h3>

                <p>@{user?.username}</p>

            </div>

            <nav>

                <Link to="/">Home</Link>

                <Link to="/profile">Profile</Link>

                <Link to="/friends">Friends</Link>

            </nav>

            <button
                className="logout-btn"
                onClick={handleLogout}
            >
                Logout
            </button>

        </aside>

    );

};

export default Sidebar;