import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { FaPlus, FaEdit, FaTrash } from "react-icons/fa";

export default function Usuarios() {

  const usuarioVacio = {
    nombre: "",
    usuario: "",
    password: "",
    rol: ""
  };

  const [usuarios, setUsuarios] = useState([]);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [editando, setEditando] = useState(false);
  const [idEditar, setIdEditar] = useState(null);
  const [buscar, setBuscar] = useState("");
  const [formulario, setFormulario] = useState(usuarioVacio);

  useEffect(() => {
    obtenerUsuarios();
  }, []);

  const obtenerUsuarios = async () => {
    try {
      const res = await api.get("/usuarios");
      setUsuarios(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const abrirNuevo = () => {
    setFormulario(usuarioVacio);
    setEditando(false);
    setMostrarModal(true);
  };

  const abrirEditar = (usuario) => {
    setFormulario(usuario);
    setIdEditar(usuario.id);
    setEditando(true);
    setMostrarModal(true);
  };

  const guardar = async () => {

    try {

      if (editando) {

        await api.put(`/usuarios/${idEditar}`, formulario);

      } else {

        await api.post("/usuarios", formulario);

      }

      obtenerUsuarios();

      setMostrarModal(false);

      setFormulario(usuarioVacio);

      setEditando(false);

    } catch (error) {

      console.log(error);

    }

  };

  const eliminar = async (id) => {

    if (!window.confirm("¿Eliminar usuario?")) return;

    try {

      await api.delete(`/usuarios/${id}`);

      obtenerUsuarios();

    } catch (error) {

      console.log(error);

    }

  };

  const usuariosFiltrados = usuarios.filter((u) =>
    u.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
    u.usuario.toLowerCase().includes(buscar.toLowerCase()) ||
    u.rol.toLowerCase().includes(buscar.toLowerCase())
  );

  return (
    <>
      <Navbar />

      <div className="container-fluid">

        <div className="row">

          <div className="col-md-2 p-0">
            <Sidebar />
          </div>

          <div className="col-md-10 p-4">

            <div className="d-flex justify-content-between align-items-center mb-4">

              <h2>Usuarios</h2>

              <button
                className="btn btn-success"
                onClick={abrirNuevo}
              >
                <FaPlus className="me-2" />
                Nuevo Usuario
              </button>

            </div>

            <div className="mb-3">

              <input
                className="form-control"
                placeholder="Buscar usuario..."
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
              />

            </div>

            <table className="table table-striped table-bordered table-hover">

              <thead className="table-dark">

                <tr>

                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th width="170">Acciones</th>

                </tr>

              </thead>

              <tbody>

                {
                  usuariosFiltrados.map((u) => (

                    <tr key={u.id}>

                      <td>{u.id}</td>

                      <td>{u.nombre}</td>

                      <td>{u.usuario}</td>

                      <td>{u.rol}</td>

                      <td>

                        <button
                          className="btn btn-warning btn-sm me-2"
                          onClick={() => abrirEditar(u)}
                        >
                          <FaEdit />
                        </button>

                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => eliminar(u.id)}
                        >
                          <FaTrash />
                        </button>

                      </td>

                    </tr>

                  ))
                }

              </tbody>

            </table>

          </div>

        </div>

      </div>

      {
        mostrarModal &&

        <div
          className="modal fade show"
          style={{
            display: "block",
            background: "rgba(0,0,0,.5)"
          }}
        >

          <div className="modal-dialog">

            <div className="modal-content">

              <div className="modal-header">

                <h5>

                  {editando ? "Editar Usuario" : "Nuevo Usuario"}

                </h5>

                <button
                  className="btn-close"
                  onClick={() => setMostrarModal(false)}
                ></button>

              </div>

              <div className="modal-body">

                <input
                  className="form-control mb-3"
                  placeholder="Nombre"
                  value={formulario.nombre}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      nombre: e.target.value
                    })
                  }
                />

                <input
                  className="form-control mb-3"
                  placeholder="Usuario"
                  value={formulario.usuario}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      usuario: e.target.value
                    })
                  }
                />

                <input
                  className="form-control mb-3"
                  placeholder="Contraseña"
                  value={formulario.password}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      password: e.target.value
                    })
                  }
                />

                <select
                  className="form-select"
                  value={formulario.rol}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      rol: e.target.value
                    })
                  }
                >

                  <option value="">Seleccione un rol</option>
                  <option value="admin">Administrador</option>
                  <option value="mesero">Mesero</option>
                  <option value="caja">Caja</option>
                  <option value="cocina">Cocina</option>

                </select>

              </div>

              <div className="modal-footer">

                <button
                  className="btn btn-secondary"
                  onClick={() => setMostrarModal(false)}
                >
                  Cancelar
                </button>

                <button
                  className="btn btn-primary"
                  onClick={guardar}
                >
                  {editando ? "Actualizar" : "Guardar"}
                </button>

              </div>

            </div>

          </div>

        </div>

      }

    </>
  );

}