import Sidebar from "./Sidebar";
import Header from "./Header";

const DashboardLayout = ({ children }) => {

    return (
        <div className="dashboard">

            <Sidebar />

            <div className="main-content">

                <Header />

                {children}

            </div>

        </div>
    );

};

export default DashboardLayout;