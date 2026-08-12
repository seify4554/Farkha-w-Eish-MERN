import axios from "axios";

export const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("farkha_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getAll = (path) => api.get(path).then((r) => r.data);
export const create = (path, data) => api.post(path, data).then((r) => r.data);
export const update = (path, id, data) => api.put(`${path}/${id}`, data).then((r) => r.data);
export const remove = (path, id) => api.delete(`${path}/${id}`).then((r) => r.data);

export const apiError = (error) => {
  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.code === "ECONNABORTED") return `Backend timed out at ${API_BASE_URL}. Check the server terminal and MongoDB connection.`;
  if (!error?.response) return `Cannot reach backend at ${API_BASE_URL}. Make sure the server is running with \"npm start\" inside the server folder.`;
  return error.message || "Something went wrong.";
};
