import axios from "axios";

const HOST = typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1"
  ? window.location.hostname
  : "192.168.8.30";

const api = axios.create({
    baseURL: `http://${HOST}:8000/api`
});

api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem("token") || localStorage.getItem("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;