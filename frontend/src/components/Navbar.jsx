import { useNavigate } from "react-router-dom";

export default function Navbar() {
    const navigate = useNavigate();
    const userStr = sessionStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;

    const cerrarSesion = () => {
        sessionStorage.clear();
        localStorage.clear();
        navigate("/login");
    };

    return (
        <nav className="navbar navbar-dark px-4 shadow-sm" style={{ backgroundColor: "#8C5121" }}>
            <div className="container-fluid d-flex justify-content-between align-items-center">
                <span className="navbar-brand mb-0 h1 fw-bold text-light d-flex align-items-center">
                    <img src="/logo.png" alt="Logo" style={{ height: "36px", width: "36px", objectFit: "contain", marginRight: "10px" }} />
                    Aroma Café
                </span>

                <div className="d-flex align-items-center gap-3">
                    <span className="text-white small fw-bold">
                        {user ? user.nombre : "Administrador"}
                    </span>

                    <button
                        className="btn btn-outline-light btn-sm rounded-3 fw-bold"
                        onClick={cerrarSesion}
                    >
                        Cerrar Sesión
                    </button>
                </div>
            </div>
        </nav>
    );
}