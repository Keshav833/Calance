import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

export const getAccessToken = () => localStorage.getItem(ACCESS_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);

export const setTokens = ({ access, refresh }) => {
  localStorage.setItem(ACCESS_KEY, access);
  const storedRefresh = refresh ?? getRefreshToken();
  if (storedRefresh) localStorage.setItem(REFRESH_KEY, storedRefresh);
};

export const clearTokens = () => {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
};

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise = null;

const refreshAccessToken = () => {
  if (!refreshPromise) {
    const refresh = getRefreshToken();
    refreshPromise = axios
      .post(`${API_URL}/auth/token/refresh`, { refresh })
      .then(({ data }) => {
        setTokens({ access: data.access, refresh: data.refresh ?? refresh });
        return data.access;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config ?? {};
    const url = original.url ?? "";
    const isAuthRequest =
      url.includes("/auth/login") || url.includes("/auth/token/refresh");

    if (
      error.response?.status === 401 &&
      !original._retry &&
      !isAuthRequest &&
      getRefreshToken()
    ) {
      original._retry = true;
      try {
        await refreshAccessToken();
        return api(original);
      } catch {
        clearTokens();
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
