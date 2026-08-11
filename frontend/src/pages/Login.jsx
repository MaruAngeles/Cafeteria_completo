import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Login() {
    const [usuario, setUsuario] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [cargando, setCargando] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!usuario.trim() || !password.trim()) {
            setError("Por favor ingresa usuario y contraseña.");
            return;
        }

        setCargando(true);

        try {
            const res = await api.post("/auth/login", {
                username: usuario.trim(),
                password: password.trim()
            });

            const { token, user } = res.data;
            const rolClean = (user.rol || "").toLowerCase();

            // Solo el rol Admin / Administrador tiene acceso a la plataforma Web
            if (rolClean !== "admin" && rolClean !== "administrador") {
                setError("Acceso restringido: Solo el usuario Administrador puede ingresar al sistema web.");
                setCargando(false);
                return;
            }

            sessionStorage.setItem("token", token);
            sessionStorage.setItem("user", JSON.stringify(user));
            localStorage.clear();

            navigate("/");
        } catch (err) {
            console.error(err);
            if (err.response && err.response.data && err.response.data.detail) {
                setError(err.response.data.detail);
            } else {
                setError("Credenciales incorrectas o error de conexión con el servidor.");
            }
        } finally {
            setCargando(false);
        }
    };

    return (
        <div
            className="d-flex align-items-center justify-content-center min-vh-100"
            style={{
                backgroundColor: "#F6ECE3",
                fontFamily: "system-ui, -apple-system, sans-serif"
            }}
        >
            <div
                className="card border-0 shadow-lg rounded-4 p-4"
                style={{
                    maxWidth: "420px",
                    width: "90%",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E6D7C8"
                }}
            >
                <div className="text-center mb-4">
                    <img
                        src="/logo.png"
                        alt="Logo Aroma Café"
                        style={{ width: "110px", height: "110px", objectFit: "contain", marginBottom: "10px" }}
                    />
                    <h2 className="fw-bold mb-1" style={{ color: "#8C5121" }}>Aroma Café</h2>
                    <p className="small mb-0" style={{ color: "#50301A" }}>Panel de Control Web</p>
                </div>

                {error && (
                    <div className="alert alert-danger py-2 small text-center rounded-3 mb-3" style={{ backgroundColor: "#FADBD8", color: "#D84343", borderColor: "#F5C6CB" }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                        <label className="form-label fw-bold small" style={{ color: "#50301A" }}>Usuario</label>
                        <input
                            type="text"
                            className="form-control form-control-lg fs-6 rounded-3"
                            style={{ backgroundColor: "#FFFFFF", borderColor: "#E6D7C8", color: "#50301A" }}
                            placeholder="Usuario"
                            value={usuario}
                            onChange={(e) => setUsuario(e.target.value)}
                            disabled={cargando}
                            autoFocus
                        />
                    </div>

                    <div className="mb-4">
                        <label className="form-label fw-bold small" style={{ color: "#50301A" }}>Contraseña</label>
                        <input
                            type="password"
                            className="form-control form-control-lg fs-6 rounded-3"
                            style={{ backgroundColor: "#FFFFFF", borderColor: "#E6D7C8", color: "#50301A" }}
                            placeholder="Contraseña"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={cargando}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn btn-lg w-100 rounded-3 fw-bold fs-6 shadow-sm text-white"
                        style={{ backgroundColor: "#8C5121", borderColor: "#8C5121" }}
                        disabled={cargando}
                    >
                        {cargando ? "Validando..." : "Iniciar sesión"}
                    </button>
                </form>
            </div>
        </div>
    );
}