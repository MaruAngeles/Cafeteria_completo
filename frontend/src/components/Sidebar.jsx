import { Link } from "react-router-dom";

export default function Sidebar() {
  return (
    <div
      className="text-white p-3 shadow-sm"
      style={{ minHeight: "100vh", backgroundColor: "#8C5121" }}
    >
      <h4 className="mb-4 text-center fw-bold text-white">Menú</h4>

      <ul className="nav flex-column">

        <li className="nav-item mb-3">
          <Link to="/" className="nav-link text-white fw-medium">
            Dashboard
          </Link>
        </li>

        <li className="nav-item mb-3">
          <Link to="/usuarios" className="nav-link text-white fw-medium">
            Usuarios
          </Link>
        </li>

        <li className="nav-item mb-3">
          <Link to="/productos" className="nav-link text-white fw-medium">
            Productos
          </Link>
        </li>

        <li className="nav-item mb-3">
          <Link to="/pedidos" className="nav-link text-white fw-medium">
            Pedidos
          </Link>
        </li>

        <li className="nav-item mb-3">
          <Link to="/gastos" className="nav-link text-white fw-medium">
            Gastos
          </Link>
        </li>

        <li className="nav-item">
          <Link to="/reportes" className="nav-link text-white fw-medium">
            Reportes
          </Link>
        </li>

      </ul>
    </div>
  );
}