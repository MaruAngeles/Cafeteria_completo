# CAFETERIA_PROYECTO (Sistema Unificado Móvil + Web)

Sistema integral para cafetería unificado con:
- **API Backend Única**: Python + FastAPI (`api/`) con ORM SQLAlchemy.
- **Base de Datos Única**: PostgreSQL ejecutándose en Docker.
- **Aplicación Móvil**: React Native + Expo (`cafeteriaApp/`).
- **Aplicación Web**: React + Vite + Bootstrap (`frontend/`).

---

## 1. Ejecutar PostgreSQL y la API Backend Única

```bash
cd api
# En caso de no tener archivo .env, copiar el ejemplo:
cp .env.example .env

# Levantar la base de datos PostgreSQL en Docker:
docker compose up -d

# Instalar dependencias e iniciar la API en el puerto 8000:
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Documentación interactiva Swagger UI: `http://localhost:8000/docs`.

---

## 2. Ejecutar la Aplicación Web

```bash
cd frontend
npm install
npm run dev
```

La aplicación web se ejecutará en `http://localhost:5173` y se conectará automáticamente a la API en `http://localhost:8000/api`.

---

## 3. Ejecutar la Aplicación Móvil

Actualiza la dirección IP de tu máquina en `cafeteriaApp/config/api.js` y ejecuta:

```bash
cd cafeteriaApp
npm install
npx expo start
```

---

## 4. Usuarios Iniciales de la Base de Datos

| Usuario | Contraseña | Rol | Acceso |
|---|---|---|---|
| admin | 123 | Administrador | Dashboard, Usuarios, Productos, Pedidos, Finanzas |
| cocina | 123 | Cocina | Menú e inventario |
| caja | 123 | Caja | Ventas, gastos y ganancias |
| mesero | 123 | Mesero | Gestión de pedidos |

---

## Estructura del Proyecto

- `api/`: API REST en FastAPI + PostgreSQL (única API del sistema).
- `frontend/`: Panel de administración web (React + Vite).
- `cafeteriaApp/`: Aplicación móvil para meseros, cocina y caja (React Native / Expo).
