import axios from "axios";
// const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "https://hireflow-backend-bn5c.onrender.com/api" });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("talentflow_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export default api;
