import axios from "axios";

const tokenKey = "careslot-token";
export const sessionToken = () => localStorage.getItem(tokenKey);

export function saveToken(token) {
  if (token) localStorage.setItem(tokenKey, token);
  else localStorage.removeItem(tokenKey);
}

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

api.interceptors.request.use((request) => {
  const token = sessionToken();
  if (token) request.headers.set("Authorization", `Bearer ${token}`);
  return request;
});

api.interceptors.response.use((response) => response, (error) => {
  const sent = error.config?.headers?.get("Authorization");
  if (error.response?.status === 401 && sent && sent === `Bearer ${sessionToken()}`) {
    saveToken(null);
    const { pathname, search, hash } = window.location;
    if (pathname !== "/login" && pathname !== "/register") {
      window.location.replace(`/login?next=${encodeURIComponent(pathname + search + hash)}`);
    }
  }
  return Promise.reject(error);
});

export function errorMessage(error) {
  return error?.response?.data?.message || "Something went wrong. Please try again.";
}

export default api;
