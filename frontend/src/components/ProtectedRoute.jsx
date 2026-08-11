import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute() {
    const token = sessionStorage.getItem("token");
    const userStr = sessionStorage.getItem("user");

    if (!token || !userStr) {
        return <Navigate to="/login" replace />;
    }

    try {
        const user = JSON.parse(userStr);
        const rol = (user.rol || "").toLowerCase();
        if (rol !== "admin" && rol !== "administrador") {
            sessionStorage.clear();
            localStorage.clear();
            return <Navigate to="/login" replace />;
        }
    } catch (e) {
        sessionStorage.clear();
        localStorage.clear();
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}
